import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium } from '../../client/node_modules/@playwright/test/index.mjs'
import { createServer } from '../../client/node_modules/vite/dist/node/index.js'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'

test('browser: redesigned sign-in, signup, password visibility, recovery and Google launch', async () => {
  const origin='http://127.0.0.1:5178'
  const apiServer=createApp(origin).listen(0,'127.0.0.1')
  await once(apiServer,'listening')
  const vite=await createServer({root:resolve('../client'),configFile:resolve('../client/vite.config.ts'),server:{host:'127.0.0.1',port:5178,strictPort:true,proxy:{'/api':`http://127.0.0.1:${apiServer.address().port}`}}})
  const email=`auth-browser-${randomUUID()}@example.com`
  let browser
  const errors=[]
  try {
    await vite.listen()
    browser=await chromium.launch({headless:true})
    const context=await browser.newContext({viewport:{width:1440,height:1100}})
    // Mock only Google availability/start so no external identity or real user account is used.
    await context.route('**/api/accounts/google/config',route=>route.fulfill({json:{enabled:true}}))
    await context.route('**/api/accounts/google/start',route=>route.fulfill({json:{url:`${origin}/account?google=error&reason=cancelled`}}))
    const page=await context.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    await page.goto(`${origin}/account`)
    await page.getByRole('heading',{name:'Welcome back.',exact:true}).waitFor()
    const google=page.getByRole('button',{name:'Continue with Google',exact:true})
    await google.click()
    await page.getByRole('alert').filter({hasText:'Google sign-in was cancelled'}).waitFor()
    await page.goto(`${origin}/account`)
    await page.getByRole('heading',{name:'Welcome back.',exact:true}).waitFor()
    await mkdir(resolve('../artifacts'),{recursive:true})
    await page.screenshot({path:resolve('../artifacts/signin-desktop.png'),fullPage:true,animations:'disabled'})
    await page.getByRole('button',{name:'Create account',exact:true}).click()
    await page.getByRole('heading',{name:'Make yourself at home.',exact:true}).waitFor()
    await page.screenshot({path:resolve('../artifacts/signup-desktop.png'),fullPage:true,animations:'disabled'})
    const form=page.locator('form').filter({has:page.getByRole('button',{name:'Create my account',exact:true})})
    await form.getByLabel('Full name',{exact:true}).fill('Alex Morgan')
    await form.getByLabel('Email address',{exact:true}).fill(email)
    await form.getByLabel('Password',{exact:true}).fill('browser-password-123')
    await page.getByRole('button',{name:'Show password',exact:true}).click()
    assert.equal(await form.getByLabel('Password',{exact:true}).getAttribute('type'),'text')
    await page.getByRole('button',{name:'Hide password',exact:true}).click()
    assert.equal(await form.getByLabel('Password',{exact:true}).getAttribute('type'),'password')
    await form.getByLabel('Confirm password',{exact:true}).fill('different-password-123')
    await form.getByRole('checkbox').check()
    await form.getByRole('button',{name:'Create my account',exact:true}).click()
    await form.getByRole('alert').filter({hasText:'Your passwords don’t match'}).waitFor()
    await form.getByLabel('Confirm password',{exact:true}).fill('browser-password-123')
    await form.getByRole('button',{name:'Create my account',exact:true}).click()
    await page.getByRole('heading',{name:'Your Account',exact:true}).waitFor()
    assert.ok(await prisma.customer.findUnique({where:{email}}))
    await page.getByLabel('Full name',{exact:true}).fill('Alex Morgan')
    await page.getByRole('button',{name:'Save changes',exact:true}).click()
    await page.getByRole('status').filter({hasText:'Your personal details have been updated.'}).waitFor()
    await page.screenshot({path:resolve('../artifacts/account-profile-desktop.png'),fullPage:true,animations:'disabled'})
    await page.getByRole('button',{name:'Addresses',exact:true}).click()
    await page.getByRole('button',{name:'Add your first address',exact:true}).click()
    await page.getByLabel('Recipient name',{exact:true}).fill('Alex Morgan')
    await page.getByLabel('Phone number',{exact:true}).fill('09171234567')
    await page.getByLabel('Street address',{exact:true}).fill('123 Sample Street')
    await page.getByLabel('City / municipality',{exact:true}).fill('Makati')
    await page.getByLabel('Province',{exact:true}).fill('Metro Manila')
    await page.getByLabel('Postal code',{exact:true}).fill('1200')
    await page.getByRole('button',{name:'Save address',exact:true}).click()
    await page.getByRole('status').filter({hasText:'Your address has been saved.'}).waitFor()
    assert.equal(await prisma.address.count({where:{customer:{email}}}),1)
    await page.getByRole('button',{name:'Edit address',exact:true}).click()
    await page.getByLabel('Street address',{exact:true}).fill('456 Sample Avenue')
    await page.getByRole('button',{name:'Update address',exact:true}).click()
    await page.getByText('456 Sample Avenue',{exact:false}).waitFor()
    await page.screenshot({path:resolve('../artifacts/account-addresses-desktop.png'),fullPage:true,animations:'disabled'})
    await prisma.customer.update({where:{email},data:{passwordEnabled:false,supabaseUserId:randomUUID(),emailVerified:true}})
    await page.reload()
    await page.getByRole('button',{name:'Sign-in & security',exact:true}).click()
    await page.getByRole('heading',{name:'Password',exact:true}).waitFor()
    await page.getByText('Connected',{exact:true}).waitFor()
    await page.screenshot({path:resolve('../artifacts/account-security-desktop.png'),fullPage:true,animations:'disabled'})
    await page.setViewportSize({width:390,height:844})
    for(const [name,button] of [['profile','Personal details'],['addresses','Addresses'],['security','Sign-in & security']]) {
      await page.getByRole('button',{name:button,exact:true}).click()
      await page.mouse.move(0,0)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`Account ${name} must fit mobile`)
      await page.screenshot({path:resolve(`../artifacts/account-${name}-mobile.png`),fullPage:true,animations:'disabled'})
    }
    await page.getByRole('button',{name:'Addresses',exact:true}).click()
    await page.getByRole('button',{name:'Remove',exact:true}).click()
    await page.getByRole('button',{name:'Add your first address',exact:true}).waitFor()
    assert.equal(await prisma.address.count({where:{customer:{email}}}),0)
    await prisma.customer.update({where:{email},data:{passwordEnabled:true,supabaseUserId:null}})
    await page.setViewportSize({width:1440,height:1100})

    await page.getByRole('button',{name:'Log out',exact:true}).click()
    await page.getByRole('heading',{name:'Make yourself at home.',exact:true}).waitFor()
    await page.goto(`${origin}/account`)
    const signin=page.locator('form').filter({has:page.getByRole('button',{name:'Sign in',exact:true})})
    await signin.getByLabel('Email address',{exact:true}).fill(email)
    await signin.getByLabel('Password',{exact:true}).fill('browser-password-123')
    await signin.getByRole('button',{name:'Sign in',exact:true}).click()
    await page.getByRole('heading',{name:'Your Account',exact:true}).waitFor()
    await page.getByRole('button',{name:'Log out',exact:true}).click()
    await page.getByRole('button',{name:'Forgot password?',exact:true}).click()
    await page.getByRole('heading',{name:'Let’s get you back in.',exact:true}).waitFor()
    await page.getByRole('button',{name:'Send reset link',exact:true}).waitFor()
    await page.setViewportSize({width:390,height:844})
    for(const url of ['/account','/account?mode=signup','/account?mode=forgot','/account?reset=invalid-link']) {
      await page.goto(`${origin}${url}`)
      await page.locator('h1').waitFor()
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),`No mobile overflow on ${url}`)
      if(url==='/account?mode=signup')await page.screenshot({path:resolve('../artifacts/signup-mobile.png'),fullPage:true,animations:'disabled'})
      if(url==='/account')await page.screenshot({path:resolve('../artifacts/signin-mobile.png'),fullPage:true,animations:'disabled'})
    }
    assert.deepEqual(errors,[])
  } finally {
    if(browser)await browser.close()
    await vite.close()
    await new Promise(resolve=>apiServer.close(resolve))
    await prisma.emailJob.deleteMany({where:{to:email}})
    await prisma.customer.deleteMany({where:{email}})
    await prisma.$disconnect()
  }
})
