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
 await p.click('#container')
 const measure=()=>p.click('[data-a=measure]')
 await measure()
 await p.getByText(/permission declined/).waitFor()
 await p.evaluate(()=>window.deny=false)
 await measure()
 await p.click('#mark')
 await p.evaluate(()=>window.lost=true)
 await p.waitForSelector('#mark:disabled')
 await p.evaluate(()=>{window.lost=false;window.pos=.427})
 await p.click('#mark')
 assert.equal(await p.inputValue('#ar input'),'42')
 await p.click('#again')
 await p.click('#mark')
 await p.evaluate(()=>window.pos=0)
 await p.waitForFunction(()=>document.querySelector('#ar p').textContent.includes('42.7'))
 await p.click('#mark')
 await p.fill('#ar input','41')
 await p.click('#mark')
 await p.click('#leave')
 await p.waitForSelector('dialog[open]')
 assert.equal(await p.inputValue('[name=d]'),'41')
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
 await p.click('#scanSize')
 const aim=async(x,y,z)=>p.evaluate(async xyz=>{window.xyz=xyz;await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))},{x,y,z})
 await aim(0,0,0);await p.click('#mark')
 await p.waitForSelector('#mark.marked')
 await aim(1.6,0,0)
 assert.ok(await p.evaluate(()=>document.querySelector('#measureLines').getContext('2d').getImageData(0,0,360,760).data.some(n=>n)))
 await p.click('#mark')
 await aim(1.6,.4,2);assert.ok(await p.isDisabled('#mark'))
 await aim(1.6,0,2);await p.click('#mark')
 await aim(0,0,2)
 assert.match(await p.innerText('#ar p'),/left end/)
 await p.waitForTimeout(120)
 await p.screenshot({path:'../bed-guide.png'})
 await p.click('#mark')
 assert.match(await p.innerText('#ar p'),/headboard/)
 await p.click('#undoMark')
 await aim(0,0,2);await p.click('#mark')
 await p.click('#typeHeight')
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
 assert.deepEqual(errors,[])
 console.log('Offline reload, simulated AR denial, tracking loss, rounding, retake, manual correction, exit and apply passed')
}finally{await browser?.close();server.close()}


