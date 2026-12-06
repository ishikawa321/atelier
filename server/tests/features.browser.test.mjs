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

test('browser: guest buys with COD, admin adds tracking, and mobile account forms fit', async () => {
  const previousCod = process.env.ENABLE_COD
  process.env.ENABLE_COD = 'true'
  const suffix = randomUUID()
  const email = `browser-${suffix}@example.com`
  const origin = 'http://127.0.0.1:5178'
  const apiServer = createApp(origin).listen(0,'127.0.0.1')
  await once(apiServer,'listening')
  const vite = await createServer({ root: resolve('../client'), configFile: resolve('../client/vite.config.ts'), server: { host:'127.0.0.1',port:5178,strictPort:true,proxy:{'/api':`http://127.0.0.1:${apiServer.address().port}`} } })
  let browser
  let product
  const customerIds=[]
  const errors=[]
  try {
    await vite.listen()
    product=await prisma.product.create({data:{slug:`browser-${suffix}`,name:'Browser fixture shirt',description:'A shirt used for browser flow verification.',category:'Shirts',departments:['women'],priceInCentavos:10000,images:{create:{url:'/images/product-linen-shirt.jpg',alt:'Shirt',position:0}},variants:{create:{size:'M',colorName:'Ivory',colorHex:'#FFFFFF',stock:5}}}})
    browser=await chromium.launch({headless:true})
    const context=await browser.newContext({viewport:{width:1440,height:1000}})
    const page=await context.newPage()
    page.on('pageerror',(error)=>errors.push(error.message))
    await page.goto(`${origin}/products/${product.slug}`)
    await page.getByRole('button',{name:'Add to Bag',exact:true}).click()
    await page.getByText(/added to your bag/).waitFor()
    await page.goto(`${origin}/checkout`)
    const guestForm=page.locator('form').filter({has:page.getByRole('button',{name:'Continue as guest',exact:true})})
    await guestForm.getByLabel('Name',{exact:true}).fill('Browser Guest')
    await guestForm.getByLabel('Email',{exact:true}).fill(email)
    await guestForm.getByRole('button',{name:'Continue as guest',exact:true}).click()
    await page.getByText(`Checking out as guest: ${email}`,{exact:false}).waitFor()
    const guest=await prisma.customer.findFirstOrThrow({where:{guestEmail:email}})
    customerIds.push(guest.id)
    await page.getByLabel('Recipient name',{exact:true}).fill('Browser Guest')
    await page.getByLabel('Phone number',{exact:true}).fill('09171234567')
    await page.getByLabel('Street address',{exact:true}).fill('123 Browser Street')
    await page.getByLabel('City / municipality',{exact:true}).fill('Manila')
    await page.getByLabel('Province (Metro Manila / NCR for metro rate)',{exact:true}).fill('NCR')
    await page.getByLabel('Postal code',{exact:true}).fill('1000')
    await page.getByLabel('Payment method',{exact:true}).selectOption('cod')
    await page.getByRole('button',{name:'Review order',exact:true}).click()
    await page.getByRole('button',{name:'Place COD order',exact:true}).click()
    await page.waitForURL(/\/orders\//)
    await page.getByText('Pay on delivery:',{exact:false}).waitFor()
    const order=await prisma.order.findFirstOrThrow({where:{customerId:guest.id}})
    assert.equal(order.paymentStatus,'cod_due')
    const registration=await context.request.post(`${origin}/api/accounts/register`,{headers:{'X-Atelier-Request':'1'},data:{name:'Browser Admin',email:`admin-${email}`,password:'browser-test-password-123'}})
    const admin=(await registration.json()).user
    customerIds.push(admin.id)
    await prisma.customer.update({where:{id:admin.id},data:{role:'admin'}})
    await page.goto(`${origin}/admin`)
    await page.getByRole('button',{name:'reports',exact:true}).click()
    await page.getByText('Net paid revenue',{exact:true}).waitFor()
    await page.getByRole('button',{name:'orders',exact:true}).click()
    const card=page.locator('article').filter({has:page.getByRole('heading',{name:new RegExp(order.id)})})
    await card.getByLabel('Courier',{exact:true}).fill('Browser Courier')
    await card.getByLabel('Tracking number',{exact:true}).fill('BROWSER123')
    await card.getByLabel('Tracking URL',{exact:true}).fill('https://example.com/track/BROWSER123')
    await card.getByRole('button',{name:'Save tracking',exact:true}).click()
    await card.getByText('Tracking saved.',{exact:true}).waitFor()
    await page.getByRole('button',{name:'content',exact:true}).click()
    await page.getByRole('heading',{name:'Collections',exact:true}).waitFor()
    await mkdir(resolve('../artifacts'),{recursive:true})
    await page.screenshot({path:resolve('../artifacts/admin-content.png'),fullPage:true})
    await page.setViewportSize({width:390,height:844})
    await page.goto(`${origin}/account`)
    await page.getByRole('button',{name:'Sign-in & security',exact:true}).click()
    await page.getByRole('heading',{name:'Password',exact:true}).waitFor()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile account page must not overflow')
    await page.screenshot({path:resolve('../artifacts/account-mobile.png'),fullPage:true})
    await page.goto(`${origin}/products/${product.slug}`)
    await page.getByRole('heading',{name:'Customer reviews',exact:true}).waitFor()
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Mobile product page must not overflow')
    assert.deepEqual(errors,[])
  } finally {
    if(browser)await browser.close()
    await vite.close()
    await new Promise((resolve)=>apiServer.close(resolve))
    if(previousCod===undefined)delete process.env.ENABLE_COD;else process.env.ENABLE_COD=previousCod
    await prisma.emailJob.deleteMany({where:{to:{in:[email,`admin-${email}`]}}})
    await prisma.order.deleteMany({where:{customerId:{in:customerIds}}})
    await prisma.customer.deleteMany({where:{OR:[{id:{in:customerIds}},{guestEmail:email},{email:`admin-${email}`}]}})
    if(product)await prisma.product.delete({where:{id:product.id}})
    await prisma.$disconnect()
  }
})
