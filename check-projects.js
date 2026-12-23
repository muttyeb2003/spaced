import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const p=await browser.newPage({viewport:{width:384,height:854},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
p.setDefaultTimeout(4500)
const r=a=>p.tap('[data-room="'+a+'"]'),b=a=>p.tap('[data-pro="'+a+'"]'),h=a=>p.tap('[data-house="'+a+'"]')
const close=()=>p.tap('[data-a=close]')
const server=process.argv[2]?null:(await import('./serve.js')).serve(0)
if(server){await new Promise(resolve=>server.once('listening',resolve));server.unref()}
await p.goto((process.argv[2]||'http://127.0.0.1:'+server.address().port+'/')+'#rooms')
await r('ideas');await b('idea1')
await r('surfaces');await p.selectOption('[name=floor]','2');await p.fill('[name=win]','42');await p.check('[name=blinds]');await p.tap('dialog .primary')
await r('orbit');await p.waitForTimeout(400);await p.screenshot({path:'../gaming.png'})
await r('saveRoom');await r('library');await p.screenshot({path:'../projects.png'})
await b('moving');await p.fill('#contents','Controllers');await b('make');await b('qr0')
assert.match(await p.getAttribute('dialog img','src'),/^data:image/)
await close();await r('compare');await b('useAlt')
await r('shareRoom')
await b('invite')
const link=await p.inputValue('#reviewLink')
const second=await browser.newPage({viewport:{width:360,height:800},isMobile:true,hasTouch:true})
second.setDefaultTimeout(4000)
await second.goto(link)
await second.locator('#vote').selectOption({index:1})
await second.tap('[data-pro=keep]')
assert.match(await second.innerText('#rtitle h1'),/Gaming/)
await second.close();await close();await r('shareRoom')
const request=p.waitForEvent('download');await b('backup');const download=await request
await close();await r('library');await p.tap('.libraryToggle');await p.setInputFiles('#importRoom',await download.path())
await p.waitForSelector('dialog',{state:'hidden'})
await r('housePlan');await p.tap('.houseTabs [data-fold=levels]');await h('levelAdd');assert.equal(await p.inputValue('#level'),'1')
await p.selectOption('#level','0');await p.tap('.houseTabs [data-fold=doors]');await h('merge0');await close()
await r('floor');await r('circle')
assert.match(await p.innerText('#report'),/Open circle/)
await r('library');await b('shop');await p.fill('[data-quote="0"]','999')
assert.match(await p.innerText('#shopTotal'),/999/);await close()
await r('quickPiece');await p.fill('#findPieces','crib');await p.fill('#findPieces','cot');await r('add-crib');await close()
await r('library');await b('setup');await p.check('#nightUi');await p.tap('.moreSettings summary');await b('projects');await b('challenge')
await close()
await p.screenshot({path:'../dark.png'})
await r('pack');await p.tap('#container');await p.tap('[data-car=other]');await p.selectOption('[name=type]','4');await p.tap('dialog .primary')
assert.match(await p.innerText('#container'),/Roof box/)
assert.deepEqual(errors,[]);console.log('Projects, styles, QR, transfer, compare, floors, walls, turning space, prices and search passed')
}finally{await browser.close()}
