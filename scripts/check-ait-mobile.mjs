import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173','--strictPort'], {stdio:'inherit'})
let browser
try {
  const origin='http://127.0.0.1:4173'
  for(let retry=0;retry<40;retry++){
    try {if((await fetch(origin)).ok)break} catch {}
    await new Promise(r=>setTimeout(r,250))
    if(retry===39)throw new Error('preview unavailable')
  }
  browser=await chromium.launch({headless:true})
  for(const width of [320,390,430]){
    const context=await browser.newContext({viewport:{width,height:844},isMobile:true,hasTouch:true})
    const page=await context.newPage()
    const errors=[]
    page.on('pageerror', e=>errors.push(e.message))
    page.on('dialog',d=>d.dismiss())
    await page.goto(origin)
    await page.getByRole('button',{name:'샘플 8명'}).click()
    await page.getByRole('button',{name:/대진표 만들기 ·/}).click()
    assert.equal(await page.locator('.court-card').count(),2)
    await page.locator('.nav-btn').filter({hasText:'스코어'}).click()
    await page.locator('.plus').first().click()
    assert.equal(await page.locator('.score').first().textContent(),'1')
    await page.locator('.nav-btn').filter({hasText:'대진표'}).click()
    assert.equal(await page.getByRole('button',{name:'↔ 자리 바꾸기'}).isDisabled(),true)
    await page.getByRole('button',{name:/다시 짜기/}).click()
    await page.locator('.nav-btn').filter({hasText:'스코어'}).click()
    assert.equal(await page.locator('.score').first().textContent(),'1')
    await page.locator('.btn-complete').first().click()
    assert.equal(await page.locator('.score-card.done').count(),1)
    await page.locator('.nav-btn').filter({hasText:'순위'}).click()
    assert.equal(await page.locator('.rank-table tbody tr').count(),8)
    await page.locator('.nav-btn').filter({hasText:'설정'}).click()
    await page.getByRole('button',{name:'단식 (1:1)'}).click()
    assert.equal(await page.getByRole('button',{name:'복식 (2:2)'}).getAttribute('aria-pressed'),'true')
    await page.reload()
    assert.equal(await page.locator('.court-card').count(),2)
    await page.locator('.nav-btn').filter({hasText:'스코어'}).click()
    assert.equal(await page.locator('.score-card.done').count(),1)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true)
    assert.deepEqual(errors,[])
    await page.screenshot({path:'ait-preview-'+width+'.png',fullPage:true})
    await context.close()
    console.log('PASS '+width+'px: roster, schedule, score, guards, ranking, persistence, no overflow/errors')
  }
} finally {await browser?.close();server.kill()}
