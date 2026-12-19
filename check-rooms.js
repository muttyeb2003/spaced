import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try{
 const p=await browser.newPage({viewport:{width:384,height:854},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(5500)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const tap=a=>p.locator('[data-room="'+a+'"]').tap()
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(!document.querySelector('dialog').open||document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth)))
 await p.goto(pathToFileURL('index.html').href)
 await p.waitForSelector('#model canvas')
 for(const width of [320,360,384,412]){
 await p.setViewportSize({width,height:854})
 await fit()
 await tap('catalog');await fit()
 await tap('add-bed');await fit()
 assert.ok(await p.isDisabled('#scanSize'))
 await p.tap('[data-a=close]')
 }
 await tap('layout1');await tap('theme1');await tap('style3');await tap('rug');await tap('night')
 await p.screenshot({path:'room-night.jpg'})
 await tap('capture')
 assert.match(await p.getAttribute('.downloadRoom','href'),/^data:image\/png;base64,.{5000}/)
 await p.tap('[data-a=close]')
 await tap('floor')
 await p.locator('[data-move="4"]').tap()
 assert.match(await p.innerText('#report'),/Manual/)
 const plant=p.locator('[data-move="4"]')
 const {x,y,width,height}=await plant.boundingBox()
 const session=await p.context().newCDPSession(p)
 const touch=(type,delta)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:x+width/2-delta,y:y+height/2+delta*2}]})
 await touch('touchStart',0);await touch('touchMove',65);await touch('touchEnd',65)
 assert.ok((await plant.boundingBox()).x<x-45)
 await session.detach()
 await tap('saveRoom');await p.waitForFunction(()=>localStorage.spacedRooms);await p.reload();await tap('library');await tap('loadRoom0')
 assert.match(await p.innerText('#report'),/Manual/)
 await tap('floor')
 assert.ok((await plant.boundingBox()).x<x-45)
 await p.tap('#panel [data-room=empty]');await p.fill('[name=name]','Studio');await p.tap('dialog .primary')
 await tap('catalog');await tap('add-table');await p.tap('dialog .primary')
 assert.match(await p.innerText('#rlist'),/Table/)
 await tap('back');assert.match(await p.innerText('#rlist'),/Add a bed/)
 await tap('pack');await p.waitForSelector('#scene canvas')
 await tap('home');await p.waitForSelector('#blue svg')
 await p.addInitScript(()=>HTMLCanvasElement.prototype.getContext=()=>null)
 await p.reload();await p.waitForSelector('#blue svg')
 assert.deepEqual(errors,[])
 console.log('Room tests passed: touch, widths 320–412, themes, PNG, drag, rotate, save, restore, new room, furniture, undo, packing, WebGL fallback')
}finally{await browser.close()}





