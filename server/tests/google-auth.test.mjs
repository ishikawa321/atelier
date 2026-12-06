import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { createHash, randomUUID } from 'node:crypto'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'
import { hash } from '../dist/security.js'

test('Google PKCE sign-up, returning sign-in, explicit linking, replay protection and account security', async () => {
  const originalFetch = globalThis.fetch
  const keys = ['SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_ANON_KEY','GOOGLE_AUTH_CALLBACK_URL','CLIENT_ORIGIN']
  const previous = Object.fromEntries(keys.map((key) => [key,process.env[key]]))
  const origin='http://127.0.0.1:5173'
  const project='https://google-auth-fixture.supabase.co'
  Object.assign(process.env,{SUPABASE_URL:project,SUPABASE_PUBLISHABLE_KEY:'sb_publishable_fixture',CLIENT_ORIGIN:origin,GOOGLE_AUTH_CALLBACK_URL:`${origin}/api/accounts/google/callback`})
  const suffix=randomUUID()
  const identityId=randomUUID()
  const emails=[`google-${suffix}@example.com`,`existing-${suffix}@example.com`]
  const customerIds=[]
  const flowHashes=[]
  let exchangeCount=0
  let userFetches=0
  let expectedVerifier
  let failToken=false
  let identity={id:identityId,email:emails[0],email_confirmed_at:new Date().toISOString(),identities:[{provider:'google'}],user_metadata:{full_name:'Google Customer'},app_metadata:{provider:'google',providers:['google']}}
  globalThis.fetch=async (url,options)=>{
    const target=String(url)
    if(!target.startsWith(project))return originalFetch(url,options)
    assert.equal(options.headers.apikey,'sb_publishable_fixture')
    if(target.endsWith('/settings'))return Response.json({external:{google:true}})
    if(target.includes('/token?grant_type=pkce')) {
      exchangeCount++
      const body=JSON.parse(options.body)
      assert.equal(body.code_verifier,expectedVerifier)
      assert.ok(body.auth_code)
      return failToken ? Response.json({error:'invalid_grant'},{status:400}) : Response.json({access_token:'verified-supabase-access',refresh_token:'must-not-be-stored'})
    }
    assert.ok(target.endsWith('/user'))
    assert.equal(options.headers.Authorization,'Bearer verified-supabase-access')
    userFetches++
    return Response.json(identity)
  }
  const server=createApp(origin).listen(0,'127.0.0.1')
  await once(server,'listening')
  const base=`http://127.0.0.1:${server.address().port}/api`
  async function request(path,method='GET',body,cookie='',extra={}) {
    const response=await originalFetch(`${base}${path}`,{method,redirect:'manual',headers:{origin,'X-Atelier-Request':'1','Content-Type':'application/json',cookie,...extra},...(body!==undefined?{body:JSON.stringify(body)}:{})})
    const cookies=response.headers.getSetCookie().map((c)=>c.split(';')[0])
    return {status:response.status,data:response.status===303?null:await response.json(),location:response.headers.get('location'),cookies}
  }
  const sessionCookie=(response)=>response.cookies.find((c)=>c.startsWith('atelier_session='))
  async function start(intent='signin',cookie='') {
    const response=await request('/accounts/google/start','POST',{intent},cookie)
    assert.equal(response.status,200)
    const flowCookie=response.cookies.find((c)=>c.startsWith('atelier_google_flow='))
    const secret=flowCookie.split('=')[1]
    flowHashes.push(hash(secret))
    const attempt=await prisma.oAuthAttempt.findUniqueOrThrow({where:{tokenHash:hash(secret)}})
    expectedVerifier=attempt.verifier
    const url=new URL(response.data.url)
    assert.equal(url.origin,project)
    assert.equal(url.searchParams.get('provider'),'google')
    assert.equal(url.searchParams.get('code_challenge_method'),'s256')
    assert.equal(url.searchParams.get('code_challenge'),createHash('sha256').update(expectedVerifier).digest('base64url'))
    assert.equal(url.searchParams.get('redirect_to'),`${origin}/api/accounts/google/callback`)
    assert.ok(!response.data.url.includes(secret))
    return {cookie:[cookie,flowCookie].filter(Boolean).join('; '),attempt}
  }
  try {
    delete process.env.SUPABASE_PUBLISHABLE_KEY
    delete process.env.SUPABASE_ANON_KEY
    assert.equal((await request('/accounts/google/config')).data.enabled,false)
    assert.equal((await request('/accounts/google/start','POST',{})).status,503)
    process.env.SUPABASE_PUBLISHABLE_KEY='sb_publishable_fixture'
    assert.equal((await request('/accounts/google/config')).data.enabled,true)
    assert.equal((await request('/accounts/google/start','POST',{},'',{origin:'https://attacker.invalid'})).status,403)
    assert.equal((await request('/accounts/google/start','POST',{intent:'link'})).status,401)
    const absent=await request('/accounts/google/callback?code=forged')
    assert.match(absent.location,/reason=expired/)
    assert.equal(exchangeCount,0)
    const first=await start()
    const signup=await request('/accounts/google/callback?code=signup-code','GET',undefined,first.cookie)
    assert.equal(signup.status,303);assert.equal(signup.location,`${origin}/account?google=success`)
    assert.ok(!signup.location.includes('access'))
    const cookie=sessionCookie(signup)
    assert.ok(cookie)
    const session=await request('/accounts/session','GET',undefined,cookie)
    assert.equal(session.data.user.name,'Google Customer')
    assert.equal(session.data.user.emailVerified,true)
    assert.equal(session.data.user.googleConnected,true)
    assert.equal(session.data.user.hasPassword,false)
    const id=session.data.user.id
    customerIds.push(id)
    const customer=await prisma.customer.findUniqueOrThrow({where:{id}})
    assert.equal(customer.role,'customer')
    assert.equal(customer.supabaseUserId,identityId)
    assert.equal(session.data.user.supabaseUserId,undefined)
    const stored=await prisma.session.findUniqueOrThrow({where:{tokenHash:hash(cookie.split('=')[1])}})
    assert.equal(stored.authProvider,'google')
    assert.equal((await request('/accounts/google/callback?code=signup-code','GET',undefined,first.cookie)).location,`${origin}/account?google=error&reason=expired`)
    assert.equal(exchangeCount,1)
    const returning=await start()
    const login=await request('/accounts/google/callback?code=returning','GET',undefined,returning.cookie)
    const latestCookie=sessionCookie(login)
    assert.equal((await request('/accounts/session','GET',undefined,latestCookie)).data.user.id,id)
    assert.equal(await prisma.customer.count({where:{supabaseUserId:identityId}}),1)
    assert.equal((await request('/accounts/profile','DELETE',{confirmation:'wrong'},latestCookie)).status,400)
    await prisma.session.update({where:{tokenHash:hash(latestCookie.split('=')[1])},data:{authenticatedAt:new Date(Date.now()-11*60000)}})
    assert.equal((await request('/accounts/password','POST',{password:'new-google-password-123'},latestCookie)).status,403)
    const reauth=await start('reauth',latestCookie)
    const fresh=await request('/accounts/google/callback?code=reauth','GET',undefined,reauth.cookie)
    const freshCookie=sessionCookie(fresh)
    const added=await request('/accounts/password','POST',{password:'new-google-password-123'},freshCookie)
    assert.equal(added.status,200)
    assert.equal((await request('/accounts/login','POST',{email:emails[0],password:'new-google-password-123'})).status,200)

    const existing=await request('/accounts/register','POST',{name:'Existing Customer',email:emails[1],password:'existing-password-123'})
    customerIds.push(existing.data.user.id)
    const existingCookie=sessionCookie(existing)
    identity={...identity,id:randomUUID(),email:emails[1]}
    const conflict=await start()
    assert.match((await request('/accounts/google/callback?code=conflict','GET',undefined,conflict.cookie)).location,/reason=existing_account/)
    assert.equal((await prisma.customer.findUnique({where:{id:existing.data.user.id}})).supabaseUserId,null)
    const linking=await start('link',existingCookie)
    const linked=await request('/accounts/google/callback?code=link','GET',undefined,linking.cookie)
    assert.equal(linked.location,`${origin}/account?google=linked`)
    assert.equal((await prisma.customer.findUnique({where:{id:existing.data.user.id}})).supabaseUserId,identity.id)
    assert.equal((await request('/accounts/login','POST',{email:emails[1],password:'existing-password-123'})).status,200)

    const invalid=await start()
    identity={...identity,email_confirmed_at:null}
    assert.match((await request('/accounts/google/callback?code=unverified','GET',undefined,invalid.cookie)).location,/reason=failed/)
    const cancelled=await start()
    const beforeCancel=exchangeCount
    assert.match((await request('/accounts/google/callback?error=access_denied','GET',undefined,cancelled.cookie)).location,/reason=cancelled/)
    assert.equal(exchangeCount,beforeCancel)
    const expired=await start()
    await prisma.oAuthAttempt.update({where:{tokenHash:expired.attempt.tokenHash},data:{expiresAt:new Date(Date.now()-1000)}})
    assert.match((await request('/accounts/google/callback?code=expired','GET',undefined,expired.cookie)).location,/reason=expired/)
    const providerFailure=await start()
    failToken=true
    assert.match((await request('/accounts/google/callback?code=rejected','GET',undefined,providerFailure.cookie)).location,/reason=failed/)
    assert.ok(userFetches>=4)
  } finally {
    globalThis.fetch=originalFetch
    for(const key of keys)if(previous[key]===undefined)delete process.env[key];else process.env[key]=previous[key]
    await prisma.oAuthAttempt.deleteMany({where:{tokenHash:{in:flowHashes}}})
    await prisma.customer.deleteMany({where:{id:{in:customerIds}}})
    await new Promise((resolve)=>server.close(resolve))
    await prisma.$disconnect()
  }
})
