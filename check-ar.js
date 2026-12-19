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
 await p.goto('http://127.0.0.1:'+server.address().port+'/')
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
 getViewerPose:()=>true,
 getHitTestResults:()=>window.lost?[]:[{getPose:()=>({transform:{position:{x:window.pos||0,y:0,z:0}}})}]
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
 assert.deepEqual(errors,[])
 console.log('Offline reload, simulated AR denial, tracking loss, rounding, retake, manual correction, exit and apply passed')
}finally{await browser?.close();server.close()}
