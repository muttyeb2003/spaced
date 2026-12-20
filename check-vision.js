import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.on('pageerror',e=>console.log(e.message));p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,160))})
 const server=process.argv[2]?null:(await import('./serve.js')).serve(0)
 if(server){await new Promise(resolve=>server.once('listening',resolve));server.unref()}
 await p.goto((process.argv[2]||'http://127.0.0.1:'+server.address().port+'/')+'#rooms')
 const tap=a=>p.tap('[data-room="'+a+'"]')
 await p.waitForTimeout(680);await p.screenshot({path:'../intro.png'})
 await tap('library');await tap('blueprint')
 const img=await p.evaluate(()=>{let c=document.createElement('canvas');c.width=520;c.height=420;let ctx=c.getContext('2d');ctx.lineWidth=4;ctx.strokeRect(60,60,400,300);return c.toDataURL().split(',')[1]})
 await p.setInputFiles('#sourceImage',{name:'plan.png',mimeType:'image/png',buffer:Buffer.from(img,'base64')})
 await p.fill('#known','400');await p.tap('#matches button')
 assert.ok(Math.abs(+await p.locator('[name=d]').nth(1).inputValue()-300)<2)
 await p.tap('[data-a=close]');await tap('library');await tap('photo')
 await p.setInputFiles('#sourceImage',process.env.TEST_PHOTO||'../test-sofa.jpg')
 await p.waitForFunction(()=>/Choose|No confident|Could not/.test(document.querySelector('#statusImage').textContent),null,{timeout:60000})
 console.log(await p.innerText('#statusImage'),await p.innerText('#matches'))
 assert.doesNotMatch(await p.innerText('#statusImage'),/Could not/)
 await p.screenshot({path:'../detect.png'})
}finally{await browser.close()}


