import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(process.argv[2]||new URL('./index.html?house=demo',import.meta.url).href)
 await p.waitForSelector('#opening',{state:'hidden'})
 await p.tap('.walkAll')
 const title=p.locator('.wholeWalk strong')
 const drive=async name=>{
 const b=await p.locator('#stick').boundingBox()
 await p.mouse.move(b.x+b.width/2,b.y+10);await p.mouse.down()
 try{await p.waitForFunction(n=>document.querySelector('.wholeWalk strong').textContent.includes(n),name)}
 finally{await p.mouse.up()}
 console.log(await title.innerText())
 }
 await p.waitForTimeout(500)
 await p.screenshot({path:'../walk-start.png'})
 await drive('Living room')
 await p.tap('#findStairs')
 await p.waitForTimeout(400)
 await p.screenshot({path:'../walk-stairs.png'})
 await drive('Upper floor')
 await p.tap('#findStairs')
 await drive('Ground floor')
 await p.tap('#endWalk')
 assert.ok(await p.isVisible('.walkAll'))
}finally{await browser.close()}
