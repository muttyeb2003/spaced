import {serve} from './serve.js'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const server=serve(0)
await once(server,'listening')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 const p=await browser.newPage({viewport:{width:360,height:760},hasTouch:true})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port+'/#packing')
 await p.waitForFunction(()=>navigator.serviceWorker.controller)
 await p.context().setOffline(true)
 await p.reload()
 await p.waitForSelector('#container')
 await p.evaluate(()=>{
 const xr={requestSession:async()=>{
 if(window.deny)throw new DOMException('denied','NotAllowedError')
 const s=new EventTarget()
 s.end=async()=>s.dispatchEvent(new Event('end'))
 s.requestReferenceSpace=async()=>new EventTarget()
 s.requestHitTestSource=async()=>({cancel(){}})
 s.updateRenderState=()=>{}
 s.requestAnimationFrame=fn=>requestAnimationFrame(t=>fn(t,{
 getViewerPose:()=>({views:[{projectionMatrix:[.6,0,0,0,0,.4,0,0,0,-.24,1,0,-.45,.5,0,1],transform:{inverse:{matrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]}}}],transform:{position:{y:1.55}}}),
 getHitTestResults:()=>window.lost?[]:[{getPose:()=>({transform:{matrix:[0,0,0,0,0,1],position:window.xyz||{x:window.pos||0,y:0,z:0}}})}]
 }))
 return s
 }}
 Object.defineProperty(navigator,'xr',{value:xr})
 window.XRWebGLLayer=class{framebuffer=null}
 WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
 window.deny=true
 })
 await p.click('#container');await p.click('[data-car=other]')
 // The camera is refused, so the sheet comes back with the reason.
 await p.click('[data-a=measure]')
 await p.getByText(/camera was blocked/).waitFor()
 assert.equal(await p.locator('#tape').count(),0)
 await p.evaluate(()=>window.deny=false)
 await p.fill('[name=d]','41')
 await p.click('dialog .primary')
 assert.match(await p.textContent('#container'),/41 ×/)
 await p.click('[data-room=home]')
 await p.click('[data-room=quickScan]')
 await p.locator('.pieceGroups button').getByText('Living').tap();await p.click('[data-room=add-table]')
 await p.click('#scanSize')
 for(const [x,y,z] of [[0,0,0],[1.52,0,0],[1.52,0,.82],[0,0,.82],[1.52,.756,.82]]){
 await p.evaluate(async xyz=>{window.xyz=xyz;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))},{x,y,z})
 await p.click('#mark')
 }
 await p.click('#mark')
 await p.waitForSelector('dialog[open]')
 assert.deepEqual(await p.locator('[name=d]').evaluateAll(fs=>fs.map(f=>f.value)),['152','82','76'])
 await p.click('dialog .primary')
 assert.match(await p.textContent('#rlist'),/152 × 82 × 76/)
 console.log('Simulated guided five-point scan to furniture passed')
 await p.click('[data-room=quickScan]')
 await p.click('[data-room=add-bed]')
 await p.click('.swapSize')
 assert.equal(await p.inputValue('[name=d]'),'205')
 await p.click('.swapSize')
 await p.click('#scanSize')
 const aim=async(x,y,z)=>p.evaluate(async xyz=>{window.xyz=xyz;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},{x,y,z})
 await p.evaluate(()=>window.lost=true)
 await p.waitForSelector('#mark:disabled')
 assert.match(await p.innerText('#pointTask'),/front left foot/)
 for(const theme of ['','grey','dusk']){
 await p.evaluate(mode=>document.documentElement.className=mode,theme)
 await p.waitForTimeout(250)
 const colors=await p.evaluate(()=>['#pointTask','#scanStatus'].map(s=>{
 const style=getComputedStyle(document.querySelector(s));return [style.color,style.backgroundColor,style.webkitTextFillColor]
 }))
 const controls=await p.evaluate(()=>['#leave','#again','#mark','.arPanel small'].map(s=>getComputedStyle(document.querySelector(s)).webkitTextFillColor))
 assert.deepEqual(controls,['rgb(16, 41, 35)','rgb(16, 41, 35)','rgb(228, 239, 236)','rgb(245, 250, 249)'])
 assert.deepEqual(colors,[['rgb(16, 39, 31)','rgb(255, 245, 214)','rgb(16, 39, 31)'],['rgb(255, 255, 255)','rgb(18, 38, 33)','rgb(255, 255, 255)']])
 }
 await p.screenshot({path:'../start-bed.png'})
 await p.evaluate(()=>{document.documentElement.className='';window.lost=false})
 await aim(0,0,0);await p.click('#mark')
 await p.waitForSelector('#mark.marked')
 await aim(1.6,0,0)
 assert.ok(await p.evaluate(()=>document.querySelector('#measureLines').getContext('2d').getImageData(0,0,360,760).data.some(n=>n)))
 await p.click('#mark')
 await aim(1.6,.4,2);assert.ok(await p.isDisabled('#mark'))
 await aim(1.6,0,2);await p.click('#mark')
 await aim(0,0,2)
 assert.match(await p.innerText('#ar .arHead strong'),/left end/)
 await p.waitForTimeout(120)
 await p.screenshot({path:'../bed-guide.png'})
 await p.click('#mark')
 assert.match(await p.innerText('#ar .arHead strong'),/headboard/)
 await p.click('#undoMark')
 await aim(0,0,2);await p.click('#mark')
 await p.click('#typeHeight')
 await p.click('#swapAxes')
 assert.equal(await p.locator('#ar .dims input').first().inputValue(),'200')
 await p.click('#swapAxes')
 await p.screenshot({path:'../review-bed.png'})
 await p.fill('#ar .dims label:last-child input','135')
 await p.click('#mark')
 await p.waitForSelector('dialog[open]')
 assert.deepEqual(await p.locator('[name=d]').evaluateAll(fs=>fs.map(f=>f.value)),['160','200','135'])
 await p.click('[data-a=close]')
 console.log('Bed outline, bad floor point, undo and manual height passed')
 await p.click('[data-room=size]')
 await p.evaluate(()=>window.xyz={x:0,y:0,z:0})
 await p.click('#sweep')
 await p.click('#mark')
 for(let i=0;i<10;i++){
 await p.evaluate(xyz=>window.xyz=xyz,{x:i%5,y:0,z:i<5?0:3})
 await p.waitForFunction(n=>document.querySelector('#progress').textContent.startsWith(n+' samples'),i+1)
 }
 await p.click('#mark')
 await p.click('#mark')
 await p.waitForSelector('dialog[open]')
 assert.deepEqual(await p.locator('[name=d]').evaluateAll(fs=>fs.map(f=>f.value)),['400','300','270'])
 console.log('Simulated automatic floor sweep passed')
 await p.click('[data-a=close]')
 await p.click('#roomNav [data-room=settings]')
 await p.selectOption('#lengthUnit','in')
 await p.click('[data-a=close]')
 await p.click('[data-room=quickScan]')
 await p.click('[data-room=add-bed]')
 assert.equal(await p.inputValue('[name=d]'),'59.84')
 await p.click('#scanSize')
 for(const [x,y,z] of [[0,0,0],[1.52,0,0],[1.52,0,2],[0,0,2]]){await aim(x,y,z);await p.click('#mark')}
 await p.click('#typeHeight')
 await p.fill('#ar .dims label:last-child input','40')
 await p.click('#mark')
 await p.waitForSelector('dialog[open]')
 assert.equal(await p.locator('[name=d]').nth(2).inputValue(),'40.16')
 await p.click('[data-a=close]')
 await p.reload()
 await p.waitForSelector('#roomNav')
 assert.match(await p.innerText('#planDimensions'),/in$/)
 console.log('Imperial bed scan and persistence passed')
 assert.deepEqual(errors,[])
 console.log('Offline reload and camera refusal passed')
}finally{await browser?.close();server.close()}


