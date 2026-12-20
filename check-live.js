import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader',...(process.env.LAB_IP?['--disable-features=WebRtcHideLocalIpsWithMdns']:[])]})
try{
 const server=process.argv[2]?null:(await import('./serve.js')).serve(0)
 if(server){await new Promise(resolve=>server.once('listening',resolve));server.unref()}
 const pages=[]
 for(const id of ['hostRoom','joinRoom']){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(11000);pages.push(p)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto((process.argv[2]||'http://127.0.0.1:'+server.address().port+'/')+'#rooms')
 await p.tap('[data-room=shareRoom]');await p.tap('[data-room=sync]');await p.tap('#'+id)
 }
 const [a,b]=pages
 for(const [from,to] of [[a,b],[b,a]]){
 await from.waitForFunction(()=>document.querySelector('#localCode')?.value)
 await to.fill('#remote',await from.inputValue('#localCode'));await to.tap('#accept')
 }
 await b.waitForSelector('#sessionStatus')
 await a.tap('[data-room=toggleDoor]')
 await b.waitForFunction(()=>document.querySelector('[data-room=toggleDoor]').textContent==='Close door')
 await b.tap('[data-room=layout2]')
 await a.waitForSelector('[data-room=layout2].chosen')
 await a.tap('#sessionStatus')
 await b.waitForSelector('#sessionStatus',{state:'hidden'})
 console.log('Connected, received edits both ways, disconnected')
}finally{await browser.close()}

