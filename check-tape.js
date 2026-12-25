import {serve} from './serve.js'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {makeScene} from './check-scene.js'
const server=serve(0);await once(server,'listening')
let browser
try{
 browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 const p=await browser.newPage({viewport:{width:384,height:800},hasTouch:true,deviceScaleFactor:2})
 p.setDefaultTimeout(8000)
 const errors=[];p.on('pageerror',e=>errors.push(e.message))
 await p.goto('http://127.0.0.1:'+server.address().port+'/#packing')
 await p.waitForSelector('#container')
 await p.evaluate(src=>{
 const scene=new Function('return ('+src+')')()({seed:4242})
 window.cam={eye:{x:-.3,y:1.35,z:-.35},to:{x:-.595,y:.748,z:-1.203}};window.asked=[];window.anchors=0
 const wrap=v=>({transform:{position:{x:v.matrix[12],y:v.matrix[13],z:v.matrix[14]},matrix:v.matrix},views:[{projectionMatrix:v.projectionMatrix,transform:{matrix:v.matrix,inverse:{matrix:v.inverse}}}]})
 window.XRRigidTransform=class{constructor(q){this.position=q}}
 Object.defineProperty(navigator,'xr',{value:{isSessionSupported:async()=>true,requestSession:async(_,o)=>{
 window.asked.push(o)
 if(window.fussy&&o.optionalFeatures)throw new DOMException('no','NotSupportedError')
 const s=new EventTarget()
 s.end=async()=>s.dispatchEvent(new Event('end'))
 s.requestReferenceSpace=async()=>new EventTarget()
 s.requestHitTestSource=async()=>({cancel(){}})
 s.updateRenderState=()=>{}
 s.requestAnimationFrame=fn=>requestAnimationFrame(t=>{
 const v=scene.look(window.cam.eye,window.cam.to)
 fn(t,{getViewerPose:()=>window.lost?null:wrap(v),
 getHitTestResults:()=>v.hits.map(h=>({getPose:()=>({transform:{position:v.at(h.t),matrix:[1,0,0,0,h.n[0],h.n[1],h.n[2],0,0,0,1,0,0,0,0,1]}})})),
 getDepthInformation:()=>({getDepthInMeters:v.read}),
 createAnchor:async q=>{window.anchors++;return {anchorSpace:{q}}},
 getPose:a=>({transform:{position:{x:a.q.position.x+(window.shift||0),y:a.q.position.y,z:a.q.position.z}}})})
 })
 return s
 }}})
 window.XRWebGLLayer=class{framebuffer=null}
 WebGL2RenderingContext.prototype.makeXRCompatible=async()=>{}
 // Something to look at behind the overlay in the pictures.
 document.documentElement.style.background='linear-gradient(#b9b2a6,#8d8578 45%,#6d6458)'
 },makeScene.toString())
 const aim=async(x,y,z=-1.203,ex=x*.6)=>{
 await p.evaluate(async([to,ex])=>{
 const from=window.cam.to,e0=window.cam.eye.x
 for(let i=1;i<=24;i++){const t=i/24;window.cam={eye:{x:e0+(ex-e0)*t,y:1.35,z:-.35},to:{x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t}};await new Promise(requestAnimationFrame)}
 },[{x,y,z},ex])
 await p.waitForTimeout(700)
 }
 await p.click('[data-room=home]');await p.click('[data-room=quickScan]')
 await p.waitForSelector('.arChoices:not([hidden])')
 await p.click('#quickMeasure')
 await p.waitForSelector('#tape .tapeAdd:not(:disabled)')
 assert.deepEqual(await p.evaluate(()=>window.asked[0].optionalFeatures),['depth-sensing','anchors'])
 assert.match(await p.innerText('.tapeHint'),/one end/)
 await p.evaluate(()=>{for(const e of document.body.children)if(e.id!=='tape'&&e.tagName!=='SCRIPT')e.style.visibility='hidden'})
 await p.waitForTimeout(400);await p.screenshot({path:'/tmp/tape1.png'})
 await p.click('.tapeAdd')
 await p.waitForSelector('[data-t=undo]:not(:disabled)')
 await aim(.1,.748);await p.screenshot({path:'/tmp/tape2.png'})
 await aim(.595,.748)
 await p.click('.tapeAdd')
 await p.waitForSelector('.tapeResult:not([hidden])')
 const cm=async()=>parseFloat(await p.innerText('.tapeResult strong'))
 console.log('desk 119 cm reads',await cm())
 assert.ok(Math.abs(await cm()-119)<=3)
 // It is finished: moving away changes nothing.
 const held=await cm();await aim(.2,1.1,-2.3);assert.equal(await cm(),held)
 assert.ok(await p.isVisible('.tapeResult'))
 await p.click('[data-axis="0"]')
 await aim(.1,.748);await p.screenshot({path:'/tmp/tape3.png'})
 // Second measurement, height, from the floor.
 await aim(.58,.02,-1.2,.4);await p.click('.tapeAdd');await p.waitForSelector('.tapeResult',{state:'hidden'})
 await p.click('[data-t=undo]');await p.waitForSelector('.tapeResult')
 assert.equal(await cm(),held)
 await p.click('.tapeAdd');await p.waitForSelector('.tapeResult',{state:'hidden'})
 await aim(.58,.735,-1.2,.4);await p.click('.tapeAdd');await p.waitForSelector('.tapeResult')
 console.log('height 71.5 cm reads',await cm())
 assert.ok(Math.abs(await cm()-71.5)<=3)
 await p.click('[data-axis="2"]');await p.screenshot({path:'/tmp/tape4.png'})
 // Tracking lost: says so, keeps the results, comes back.
 await p.evaluate(()=>window.lost=true);await p.waitForSelector('.tapeAdd:disabled')
 await p.getByText(/Lost track/).waitFor()
 await p.evaluate(()=>window.lost=false);await p.waitForSelector('.tapeAdd:not(:disabled)')
 for(const [w,h] of [[320,568],[360,640],[412,915],[820,1180],[800,360]]){
 await p.setViewportSize({width:w,height:h});await p.waitForTimeout(150)
 const out=await p.evaluate(()=>[...document.querySelectorAll('#tape button,#tape .tapeResult,#tape .tapeHint')].filter(e=>e.offsetParent&&e.offsetWidth).filter(e=>{const r=e.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5}).map(e=>e.className||e.textContent))
 assert.deepEqual(out,[],w+'x'+h)
 }
 await p.screenshot({path:'/tmp/tape5.png'})
 await p.setViewportSize({width:384,height:800})
 await p.evaluate(()=>{for(const e of document.body.children)e.style.visibility=''})
 assert.ok(await p.evaluate(()=>window.anchors)>=4)
 await p.click('.tapeUse')
 await p.getByText('What did you measure?').waitFor()
 await p.click('[data-kind=desk]')
 const f=await p.locator('[name=d]').evaluateAll(l=>l.map(e=>+e.value))
 console.log('desk form',f);assert.ok(Math.abs(f[0]-119)<=3&&Math.abs(f[2]-71.5)<=3)
 // From a piece's own form, on a phone that refuses the extras.
 await p.evaluate(()=>window.fussy=true)
 await p.click('[data-a=measure]')
 await p.waitForSelector('#tape .tapeAdd:not(:disabled)')
 assert.equal(await p.evaluate(()=>window.asked.at(-1).optionalFeatures),undefined)
 await p.click('[data-t=close]');await p.waitForSelector('dialog[open]')
 assert.equal(await p.locator('#tape').count(),0)
 assert.deepEqual(errors,[])
 console.log('Live tape: two taps, finish, undo, save as, lost tracking, sizes and fallback passed')
}finally{await browser?.close();server.close()}
