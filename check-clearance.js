import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 await p.goto((process.argv[2]||pathToFileURL('index.html').href)+'#rooms')
 const tap=a=>p.tap('[data-room="'+a+'"]')
 await tap('floor')
 await p.tap('[data-move="2"]')
 assert.match(await p.innerText('#mapSelection'),/Chair pull-out 65 cm/)
 await p.screenshot({path:'../chair-zone.png'})
 await tap('ideas');await p.tap('[data-pro=idea4]');await tap('floor')
 await p.tap('[data-move="2"]')
 assert.match(await p.innerText('#mapSelection'),/Door swing 90 cm/)
 await p.screenshot({path:'../wardrobe-zone.png'})
 await tap('ideas');await p.tap('[data-pro=idea0]');await tap('floor')
 await tap('quickPiece');await tap('add-drawers');await p.tap('dialog .primary')
 const id=await p.locator('#blue [data-move]').evaluateAll(nodes=>nodes.find(n=>n.querySelector('title').textContent.includes('Chest of drawers')).dataset.move)
 await p.tap('[data-move="'+id+'"]')
 assert.match(await p.innerText('#mapSelection'),/Drawer clearance 63 cm/)
 const zone=p.locator('[data-working="'+id+'"]')
 const {x,y}=await zone.evaluate(el=>({x:el.x.baseVal.value,y:el.y.baseVal.value}))
 await p.tap('[data-move="4"]');await tap('position')
 await p.fill('[name=x]',String(x));await p.fill('[name=z]',String(y));await p.tap('dialog .primary')
 assert.ok(await p.isVisible('dialog'))
 assert.match(await p.innerText('#toast'),/Drawer clearance/)
 await p.tap('[data-a=close]');await tap('orbit');await p.waitForSelector('#model canvas')
 assert.deepEqual(errors,[])
 console.log('Mobile floor plan, wardrobe, chair, drawer zones and blocked manual placement passed')
}finally{await browser.close()}
