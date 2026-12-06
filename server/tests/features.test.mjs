import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { randomUUID, createHmac } from 'node:crypto'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'
import { hash } from '../dist/security.js'
import { reconcileRefunds, applyPayment } from '../dist/payments.js'

test('guest checkout, vouchers, COD, tracking, returns, reviews, content, support, campaigns and account security', async () => {
  const originalFetch = globalThis.fetch
  const keys = ['ENABLE_COD','RESEND_API_KEY','EMAIL_FROM','PAYMONGO_SECRET_KEY','PAYMONGO_WEBHOOK_SECRET','STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','PAYMENT_MODE']
  const env = Object.fromEntries(keys.map((key) => [key, process.env[key]]))
  Object.assign(process.env, { ENABLE_COD: 'true', RESEND_API_KEY: 'fixture', EMAIL_FROM: 'test@example.com', PAYMONGO_SECRET_KEY: 'sk_test_fixture', PAYMONGO_WEBHOOK_SECRET: 'wallet_fixture', STRIPE_SECRET_KEY: 'sk_test_fixture', STRIPE_WEBHOOK_SECRET: 'stripe_fixture', PAYMENT_MODE: 'test' })
  const suffix = randomUUID()
  const emails = [`features-${suffix}@example.com`, `admin-${suffix}@example.com`, `guest-${suffix}@example.com`, `changed-${suffix}@example.com`]
  const customerIds = []
  const orderIds = []
  const events = []
  const walletSessions = new Map()
  const stripeSessions = new Map()
  let stripeRefunds = 0
  let walletCreates = 0
  let refundCreates = 0
  let refundStatus = 'pending'
  globalThis.fetch = async (url, options) => {
    const path = String(url)
    if (path.startsWith('https://api.stripe.com/')) {
      if (path.endsWith('/refunds')) {
        stripeRefunds++
        assert.ok(options.body.get('payment_intent').startsWith('pi_'))
        return Response.json({ id: `re_${suffix}`, status: 'succeeded' })
      }
      if (options?.method === 'POST') {
        const id=options.body.get('metadata[orderId]')
        const order=await prisma.order.findUniqueOrThrow({where:{id}})
        let amount=0
        for(let i=0;options.body.has(`line_items[${i}][quantity]`);i++) amount+=Number(options.body.get(`line_items[${i}][quantity]`))*Number(options.body.get(`line_items[${i}][price_data][unit_amount]`))
        assert.equal(amount,order.total,'Stripe amount must include voucher discount')
        const session={id:`cs_stripe_${id}`,url:'https://example.com/pay',status:'open',payment_status:'unpaid',amount_total:order.total,currency:'php',livemode:false,metadata:{orderId:id},payment_intent:`pi_${id}`}
        stripeSessions.set(session.id,session)
        return Response.json(session)
      }
      return Response.json(stripeSessions.get(path.split('/').at(-1)))
    }
    if (!path.startsWith('https://api.paymongo.com/')) return originalFetch(url, options)
    if (path.endsWith('/v1/refunds') && options?.method === 'POST') {
      refundCreates++
      return Response.json({ data: { id: `ref_${suffix}`, attributes: { status: refundStatus, livemode: false } } })
    }
    if (path.includes('/v1/refunds/')) return Response.json({ data: { id: `ref_${suffix}`, attributes: { status: refundStatus, livemode: false } } })
    if (path.endsWith('/v2/checkout_sessions') && options.method === 'POST') {
      walletCreates++
      const attributes = JSON.parse(options.body).data.attributes
      assert.ok(['gcash','paymaya'].includes(attributes.payment_method_types[0]))
      const resource = { id: `cs_${attributes.reference_number}`, attributes: { ...attributes, checkout_url: 'https://checkout.paymongo.com/fixture', status: 'active', livemode: false, payments: [] } }
      walletSessions.set(resource.id, resource)
      return Response.json({ data: resource })
    }
    const id = path.split('/').at(path.endsWith('/expire') ? -2 : -1)
    const resource = walletSessions.get(id)
    if (path.endsWith('/expire')) resource.attributes.status = 'expired'
    return Response.json({ data: resource })
  }
  const server = createApp('http://127.0.0.1:5173').listen(0, '127.0.0.1')
  await once(server, 'listening')
  const base = `http://127.0.0.1:${server.address().port}/api`
  async function req(path, method = 'GET', body, cookie = '') {
    const response = await originalFetch(`${base}${path}`, { method, headers: { 'Content-Type': 'application/json', 'X-Atelier-Request': '1', cookie }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) })
    return { status: response.status, data: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
  }
  async function signedWallet(resource, invalid = false) {
    const id = `evt_${randomUUID()}`
    events.push(`paymongo:${id}`)
    const body = JSON.stringify({ data: { id, attributes: { type: 'checkout_session.payment.paid', livemode: false, data: resource } } })
    const t = Math.floor(Date.now() / 1000)
    const signature = createHmac('sha256', 'wallet_fixture').update(`${t}.${body}`).digest('hex')
    return originalFetch(`${base}/payments/paymongo/webhook`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Paymongo-Signature': `t=${t},te=${invalid ? '0'.repeat(64) : signature},li=` }, body })
  }
  let product
  const code = `TEST_${suffix.slice(0,8).toUpperCase()}`
  const slug = `features-${suffix}`
  try {
    const password = 'feature-test-password-123'
    const register = await req('/accounts/register','POST',{ name: 'Feature Customer', email: emails[0], password })
    assert.equal(register.status, 201); customerIds.push(register.data.user.id)
    let cookie = register.cookie
    const administrator = await req('/accounts/register','POST',{ name: 'Feature Admin', email: emails[1], password })
    customerIds.push(administrator.data.user.id)
    await prisma.customer.update({ where: { id: administrator.data.user.id }, data: { role: 'admin' } })
    const adminCookie = administrator.cookie
    product = await prisma.product.create({ data: { slug, name: 'Feature fixture', description: 'Feature integration fixture', category: 'Shirts', departments: ['women'], priceInCentavos: 10000, variants: { create: { size: 'M', colorName: 'Ivory', colorHex: '#FFFFFF', stock: 30 } } }, include: { variants: true } })
    const items = [{ productId: product.id, size: 'M', color: 'Ivory', quantity: 2 }]
    const delivery = { name: 'Test Recipient', phone: '09171234567', line1: '123 Test Street', line2: '', city: 'Manila', province: 'NCR', postalCode: '1000', country: 'PH' }
    const coupon = { kind: 'percent', value: 10, minimum: 10000, expiresAt: new Date(Date.now()+86400000).toISOString(), isActive: true }
    assert.equal((await req(`/admin/coupons/${code}`,'PUT',coupon,cookie)).status,403)
    assert.equal((await req(`/admin/coupons/${code}`,'PUT',coupon,adminCookie)).status,200)
    assert.equal((await req('/checkout/quote','POST',{items,delivery,couponCode:'INVALID'})).status,400)
    const quote = await req('/checkout/quote','POST',{items,delivery,couponCode:code})
    assert.equal(quote.data.discount,2000)
    assert.equal(quote.data.total,quote.data.subtotal+quote.data.shipping-2000)
    const payload = {items,delivery,couponCode:code,paymentMethod:'cod',expectedTotal:quote.data.total,idempotencyKey:randomUUID()}
    const created = await req('/checkout','POST',payload,cookie)
    assert.equal(created.status,200); orderIds.push(created.data.orderId)
    assert.equal((await req('/checkout','POST',payload,cookie)).data.orderId,created.data.orderId)
    assert.equal((await req(`/orders/${created.data.orderId}`,'GET',undefined,cookie)).data.paymentStatus,'cod_due')
    assert.equal((await req(`/orders/${created.data.orderId}/returns`,'POST',{reason:'Please return this purchase'},cookie)).status,409)
    assert.equal((await req(`/products/${product.id}/reviews`,'PUT',{rating:5,comment:'This fixture is very good.'},cookie)).status,403)
    const tracking = { carrier:'Manual Courier',trackingNumber:'TRACK123',trackingUrl:'javascript:alert(1)' }
    assert.equal((await req(`/admin/orders/${created.data.orderId}/tracking`,'PATCH',tracking,adminCookie)).status,400)
    tracking.trackingUrl='https://example.com/track/TRACK123'
    assert.equal((await req(`/admin/orders/${created.data.orderId}/tracking`,'PATCH',tracking,adminCookie)).status,200)
    for (const status of ['processing','shipped','delivered']) assert.equal((await req(`/admin/orders/${created.data.orderId}`,'PATCH',{status},adminCookie)).status,200)
    assert.equal((await req(`/orders/${created.data.orderId}`,'GET',undefined,cookie)).data.trackingNumber,'TRACK123')
    assert.equal((await req(`/products/${product.id}/reviews`,'PUT',{rating:6,comment:'This fixture is very good.'},cookie)).status,400)
    assert.equal((await req(`/products/${product.id}/reviews`,'PUT',{rating:5,comment:'This fixture is very good.'},cookie)).status,200)
    assert.equal((await req(`/products/${product.id}/reviews`)).data[0].author,'Feature Customer')
    assert.equal((await req(`/products/${product.id}/reviews`)).data[0].customerId,undefined)
    const returnRequest = await req(`/orders/${created.data.orderId}/returns`,'POST',{reason:'Please return this purchase'},cookie)
    assert.equal(returnRequest.status,201)
    assert.equal((await req(`/admin/orders/${created.data.orderId}/cod-refund`,'POST',{},adminCookie)).status,409)
    for (const status of ['approved','received']) assert.equal((await req(`/admin/returns/${returnRequest.data.id}`,'PATCH',{status},adminCookie)).status,200)
    for (let i=0;i<2;i++) assert.equal((await req(`/admin/orders/${created.data.orderId}/cod-refund`,'POST',{},adminCookie)).status,200)
    assert.equal((await prisma.productVariant.findUnique({where:{id:product.variants[0].id}})).stock,30)
    const guest = await req('/accounts/guest','POST',{name:'Guest Customer',email:emails[2]})
    customerIds.push(guest.data.user.id); assert.equal(guest.data.user.isGuest,true)
    const guestCookie = guest.cookie
    assert.equal((await req(`/orders/${created.data.orderId}`,'GET',undefined,guestCookie)).status,404)
    const guestOrder = await req('/checkout','POST',{...payload,idempotencyKey:randomUUID()},guestCookie)
    orderIds.push(guestOrder.data.orderId)
    assert.equal((await req(`/orders/${guestOrder.data.orderId}/cancel`,'POST',{},guestCookie)).status,200)
    assert.equal((await req('/accounts/guest-access','POST',{email:emails[2],orderId:guestOrder.data.orderId})).status,200)
    const guestJob = await prisma.emailJob.findFirst({where:{to:emails[2],subject:'Access your ATELIER guest order'}})
    const guestToken = guestJob.body.match(/guest=([a-f0-9]{64})/)[1]
    const restored = await req('/accounts/guest-session','POST',{token:guestToken})
    assert.equal(restored.status,200)
    assert.equal((await req('/accounts/guest-session','POST',{token:guestToken})).status,400)
    assert.equal((await req(`/orders/${guestOrder.data.orderId}`,'GET',undefined,restored.cookie)).status,200)

    const walletPayload = {...payload,paymentMethod:'gcash',idempotencyKey:randomUUID()}
    const wallets = await Promise.all([req('/checkout','POST',walletPayload,cookie),req('/checkout','POST',walletPayload,cookie)])
    assert.equal(wallets[0].status,200);assert.equal(wallets[1].status,200)
    assert.equal(walletCreates,1);orderIds.push(wallets[0].data.orderId)
    const resource = walletSessions.get(`cs_${wallets[0].data.orderId}`)
    resource.attributes.payments=[{id:`pay_${suffix}`,attributes:{status:'paid',amount:quote.data.total,currency:'PHP'}}]
    assert.equal((await signedWallet(resource,true)).status,400)
    const validAmount=resource.attributes.payments[0].attributes.amount
    resource.attributes.payments[0].attributes.amount=1
    assert.equal((await signedWallet(resource)).status,400)
    resource.attributes.payments[0].attributes.amount=validAmount
    assert.equal((await signedWallet(resource)).status,200)
    const wr=await req(`/orders/${wallets[0].data.orderId}/returns`,'POST',{reason:'Please cancel before dispatch'},cookie)
    assert.equal(wr.status,201)
    assert.equal((await req(`/admin/returns/${wr.data.id}`,'PATCH',{status:'approved'},adminCookie)).status,200)
    assert.equal((await req(`/admin/orders/${wallets[0].data.orderId}/refund`,'POST',{},adminCookie)).status,200)
    assert.equal((await req(`/orders/${wallets[0].data.orderId}`,'GET',undefined,cookie)).data.paymentStatus,'refund_pending')
    refundStatus='succeeded';await reconcileRefunds();await reconcileRefunds()
    assert.equal(refundCreates,1)
    assert.equal((await req(`/orders/${wallets[0].data.orderId}`,'GET',undefined,cookie)).data.paymentStatus,'refunded')
    assert.equal((await prisma.productVariant.findUnique({where:{id:product.variants[0].id}})).stock,30)
    assert.ok(await prisma.emailJob.count({where:{dedupeKey:`order:${wallets[0].data.orderId}:confirmed`}}))

    const card=await req('/checkout','POST',{...payload,paymentMethod:'card',idempotencyKey:randomUUID()},cookie)
    assert.equal(card.status,200);orderIds.push(card.data.orderId)
    const cardSession=stripeSessions.get(`cs_stripe_${card.data.orderId}`)
    await applyPayment({...cardSession,status:'complete',payment_status:'paid'})
    const cardReturn=await req(`/orders/${card.data.orderId}/returns`,'POST',{reason:'Please cancel this card order'},cookie)
    await req(`/admin/returns/${cardReturn.data.id}`,'PATCH',{status:'approved'},adminCookie)
    for(let i=0;i<2;i++)assert.equal((await req(`/admin/orders/${card.data.orderId}/refund`,'POST',{},adminCookie)).status,200)
    assert.equal(stripeRefunds,1)
    assert.equal((await prisma.productVariant.findUnique({where:{id:product.variants[0].id}})).stock,30)

    await req('/newsletter','POST' ,{email:emails[0],consent:true})
    const subscription=await prisma.newsletterSubscription.findUnique({where:{email:emails[0]}})
    const campaign={subject:`Fixture ${suffix}`,body:'This is an integration test campaign.',idempotencyKey:randomUUID(),emails:[emails[0]]}
    assert.equal((await req('/admin/campaigns','POST',campaign,cookie)).status,403)
    for(let i=0;i<2;i++)assert.equal((await req('/admin/campaigns','POST',campaign,adminCookie)).status,200)
    assert.equal(await prisma.emailJob.count({where:{dedupeKey:`campaign:${campaign.idempotencyKey}:${emails[0]}`}}),1)
    assert.equal((await prisma.newsletterSubscription.findUnique({where:{email:emails[0]}})).unsubscribeToken,subscription.unsubscribeToken)
    assert.equal((await req('/newsletter/unsubscribe','POST',{token:'bad'})).status,400)
    assert.equal((await req('/newsletter/unsubscribe','POST',{token:subscription.unsubscribeToken})).status,200)
    assert.equal(await prisma.newsletterSubscription.findUnique({where:{email:emails[0]}}),null)
    await req('/contact','POST',{name:'Feature Customer',email:emails[0],message:'Please help with this fixture order.'})
    const support=await prisma.contactMessage.findFirst({where:{email:emails[0]}})
    assert.equal((await req(`/admin/messages/${support.id}`,'PATCH',{status:'resolved',reply:'This test request is resolved.'},adminCookie)).status,200)
    assert.ok(await prisma.emailJob.findFirst({where:{to:emails[0],subject:'Your ATELIER support request'}}))
    const article={title:'Feature article',category:'Tests',image:'/images/product-linen-shirt.jpg',imageAlt:'A test shirt',excerpt:'An article created by the integration suite.',paragraphs:['Published paragraph.'],isPublished:false}
    assert.equal((await req(`/admin/journal/${slug}`,'PUT',article,adminCookie)).status,200)
    assert.ok(!(await req('/journal')).data.some((a)=>a.slug===slug))
    await req(`/admin/journal/${slug}`,'PUT',{...article,isPublished:true},adminCookie)
    assert.ok((await req('/journal')).data.some((a)=>a.slug===slug))
    const collection={name:'Fixture collection',eyebrow:'TEST',description:'Collection from integration test.',image:article.image,imageAlt:'Test',position:50,isActive:true,productIds:[product.id]}
    assert.equal((await req(`/admin/collections/${slug}`,'PUT',collection,adminCookie)).status,200)
    assert.ok((await req('/storefront')).data.collections.some((c)=>c.slug===slug&&c.productIds[0]===product.id))
    assert.equal((await req('/admin/reports','GET',undefined,adminCookie)).status,200)
    assert.equal((await req('/admin/reports','GET',undefined,cookie)).status,403)
    assert.equal((await req('/accounts/password','POST',{currentPassword:'wrong',password:'new-feature-password-456'},cookie)).status,400)
    const changed=await req('/accounts/password','POST',{currentPassword:password,password:'new-feature-password-456'},cookie)
    assert.equal(changed.status,200)
    assert.equal((await req('/accounts/session','GET',undefined,cookie)).data.user,null)
    cookie=changed.cookie
    assert.equal((await req('/accounts/verification','POST',{email:emails[3],password:'new-feature-password-456'},cookie)).status,200)
    const verifyJob=await prisma.emailJob.findFirst({where:{to:emails[3],subject:'Verify your ATELIER email'}})
    const verifyToken=verifyJob.body.match(/verify=([a-f0-9]{64})/)[1]
    assert.equal((await req('/accounts/verify','POST',{token:verifyToken})).status,200)
    assert.equal((await req('/accounts/verify','POST',{token:verifyToken})).status,400)
    assert.equal((await req('/accounts/session','GET',undefined,cookie)).data.user,null)
    const login=await req('/accounts/login','POST',{email:emails[3],password:'new-feature-password-456'})
    assert.equal(login.data.user.emailVerified,true)
    assert.equal((await req('/accounts/profile','DELETE',{password:'new-feature-password-456'},login.cookie)).status,200)
    const deleted=await prisma.customer.findUnique({where:{id:customerIds[0]}})
    assert.equal(deleted.name,'Deleted customer')
    assert.deepEqual((await prisma.order.findUnique({where:{id:orderIds[0]}})).delivery,{})
  } finally {
    globalThis.fetch=originalFetch
    for(const key of keys) if(env[key]===undefined) delete process.env[key];else process.env[key]=env[key]
    await prisma.emailJob.deleteMany({where:{OR:[{to:{in:emails}},{dedupeKey:{contains:suffix}}]}})
    await prisma.contactMessage.deleteMany({where:{email:{in:emails}}})
    await prisma.newsletterSubscription.deleteMany({where:{email:{in:emails}}})
    await prisma.returnRequest.deleteMany({where:{orderId:{in:orderIds}}})
    await prisma.order.deleteMany({where:{customerId:{in:customerIds}}})
    await prisma.customer.deleteMany({where:{id:{in:customerIds}}})
    await prisma.collection.deleteMany({where:{slug}})
    await prisma.journalArticle.deleteMany({where:{slug}})
    if(product)await prisma.product.delete({where:{id:product.id}})
    await prisma.coupon.deleteMany({where:{code}})
    await prisma.paymentEvent.deleteMany({where:{id:{in:events}}})
    await new Promise((resolve)=>server.close(resolve))
    await prisma.$disconnect()
  }
})
