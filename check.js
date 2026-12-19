import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try{
 const p=await browser.newPage({viewport:{width:1300,height:860},hasTouch:true})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL('index.html').href)
 const click=a=>p.locator('[data-a="'+a+'"]').first().click()
 const apply=()=>p.click('dialog .primary')
 const count=async n=>assert.equal(await p.textContent('#count'),String(n))
 await p.waitForSelector('canvas')
 await p.screenshot({path:'desktop-preview.jpg'})
 for(const width of [320,360,390]){
 await p.setViewportSize({width,height:844})
 await p.waitForTimeout(170)
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 await p.screenshot({path:'phone-preview.jpg'})
 for(const a of ['Top','3D','guide','next','exit','space','close','item0'])await click(a)
 await p.getByText('Move in top view').click()
 const field=p.locator('dialog input').first()
 await field.fill('1')
 assert.ok(await p.isDisabled('dialog .primary'))
 await field.fill('0');await apply()
 await click('add')
 await p.fill('dialog [name=name]','Big box')
 await p.locator('[name=d]').first().fill('140')
 await apply();await count(5)
 assert.match(await p.textContent('#list'),/Too large/)
 await click('save');await click('undo');await count(4)
 await p.reload();await click('plans');await click('load0');await count(5)
 await click('item0');await click('duplicate');await count(6)
 await click('undo');await count(5)
 await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null)
 await p.reload();await p.waitForSelector('#scene .map')
 await click('guide');await click('next');await click('exit')
 assert.deepEqual(errors,[])
 console.log('Passed desktop, narrow layout, steps, move validation, oversize, undo, reload, duplicate and fallback')
}finally{await browser.close()}
