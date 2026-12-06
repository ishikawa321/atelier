import assert from 'node:assert/strict'
import { test } from 'node:test'
import { once } from 'node:events'
import { mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { chromium, expect } from '../../client/node_modules/@playwright/test/index.mjs'
import { createServer } from '../../client/node_modules/vite/dist/node/index.js'
import { createApp } from '../dist/app.js'
import { prisma } from '../dist/lib/prisma.js'

test('browser: compact catalog search, department tabs, filters, sort and mobile layout', async () => {
  const origin='http://127.0.0.1:5178'
  const apiServer=createApp(origin).listen(0,'127.0.0.1')
  await once(apiServer,'listening')
  const vite=await createServer({root:resolve('../client'),configFile:resolve('../client/vite.config.ts'),server:{host:'127.0.0.1',port:5178,strictPort:true,proxy:{'/api':`http://127.0.0.1:${apiServer.address().port}`}}})
  let browser
  const errors=[]
  try {
    await vite.listen()
    browser=await chromium.launch({headless:true})
    const context=await browser.newContext({viewport:{width:1440,height:1000}})
    const response=await context.request.get(`${origin}/api/products`)
    const {products}=await response.json()
    assert.ok(products.length>0)
    const page=await context.newPage()
    page.on('pageerror',error=>errors.push(error.message))
    const expectCount=async(count)=>page.getByRole('status').filter({hasText:`${count} ${count===1?'piece':'pieces'} found`}).waitFor()
    await page.goto(`${origin}/shop`)
    await expectCount(products.length)
    assert.equal(await page.getByRole('region',{name:'Filter and sort products'}).getByLabel('Size',{exact:true}).isVisible(),false)
    assert.ok((await page.locator('main article').first().boundingBox()).y<600,'Products should appear without a large filter form above them')
    await mkdir(resolve('../artifacts'),{recursive:true})
    await page.screenshot({path:resolve('../artifacts/shop-desktop.png'),fullPage:true,animations:'disabled'})
    await page.getByRole('button',{name:'Women',exact:true}).click()
    await expectCount(products.filter(p=>p.departments.includes('women')).length)
    assert.equal(new URL(page.url()).searchParams.get('category'),'women')
    await page.getByRole('button',{name:'All pieces',exact:true}).click()
    await page.getByRole('button',{name:/^Filters/}).click()
    const size=products.find(p=>p.sizes.length)?.sizes[0]
    await page.getByRole('region',{name:'Filter and sort products'}).getByLabel('Size',{exact:true}).selectOption(size)
    await expectCount(products.filter(p=>p.sizes.includes(size)).length)
    await page.getByRole('button',{name:'Close filters',exact:true}).click()
    assert.equal(await page.getByRole('region',{name:'Filter and sort products'}).getByLabel('Size',{exact:true}).isVisible(),false)
    await page.reload()
    await expectCount(products.filter(p=>p.sizes.includes(size)).length)
    await page.getByRole('button',{name:`Remove Size: ${size}`,exact:true}).click()
    await expectCount(products.length)
    await page.getByLabel('Sort by',{exact:true}).selectOption('price-desc')
    await expectCount(products.length)
    await expect(page.locator('main article h3')).toHaveText([...products].sort((a,b)=>b.priceInCentavos-a.priceInCentavos).map(p=>p.name))
    await page.getByLabel('Search products',{exact:true}).fill('no-such-atelier-product')
    await page.getByRole('heading',{name:'Nothing here just yet.',exact:true}).waitFor()
    await page.getByRole('button',{name:'Reset filters',exact:true}).click()
    await expectCount(products.length)
    await page.getByLabel('Search products',{exact:true}).fill(products[0].name)
    await page.getByRole('heading',{name:products[0].name,exact:true}).waitFor()
    await page.getByRole('button',{name:`Remove search: ${products[0].name}`,exact:true}).click()
    await page.goto(`${origin}/new-arrivals`)
    await page.getByRole('heading',{name:'New Arrivals',exact:true}).waitFor()
    await expectCount(products.filter(p=>p.isNew).length)
    await expect(page.locator('main article h3')).toHaveText(products.filter(p=>p.isNew).map(p=>p.name))
    await page.screenshot({path:resolve('../artifacts/new-arrivals-desktop.png'),fullPage:true,animations:'disabled'})
    await page.getByRole('button',{name:/^Filters/}).click()
    await page.screenshot({path:resolve('../artifacts/catalog-filters-desktop.png'),fullPage:true,animations:'disabled'})
    await page.setViewportSize({width:390,height:844})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Expanded filters must fit on mobile')
    await page.screenshot({path:resolve('../artifacts/catalog-filters-mobile.png'),fullPage:true,animations:'disabled'})
    await page.getByRole('button',{name:'Close filters',exact:true}).click()
    await page.screenshot({path:resolve('../artifacts/new-arrivals-mobile.png'),fullPage:true,animations:'disabled'})
    await page.goto(`${origin}/shop`)
    await expectCount(products.length)
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),'Shop must fit on mobile')
    await page.screenshot({path:resolve('../artifacts/shop-mobile.png'),fullPage:true,animations:'disabled'})
    assert.deepEqual(errors,[])
  } finally {
    if(browser)await browser.close()
    await vite.close()
    await new Promise(resolve=>apiServer.close(resolve))
    await prisma.$disconnect()
  }
})
