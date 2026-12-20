import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(30000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.argv[2]||new URL('./index.html?house=demo',import.meta.url).href)
 await p.waitForSelector('#opening',{state:'hidden'})
 await p.tap('.walkAll')
 const auto=p.locator('#autoWalk')
 const pin=()=>p.locator('.walkPin').getAttribute('transform')
 const dest=async (floor,name)=>{
 await p.getByRole('button',{name:'Directions',exact:true}).tap()
 await p.selectOption('.destination select',floor)
 await p.getByRole('button',{name,exact:true}).tap()
 }
 const arrive=async name=>{
 await p.waitForFunction(name=>document.querySelector('.wholeWalk small').textContent.startsWith('Arrived')&&document.querySelector('.wholeWalk strong').textContent.includes(name),name)
 assert.equal(await auto.getAttribute('aria-pressed'),'false')
 console.log('Arrived',name)
 }
 await auto.tap()
 await p.locator('.walkMap svg').tap({position:{x:36,y:30}})
 await arrive('Living room')
 await dest('1','Bedroom 2')
 await auto.tap()
 await p.waitForTimeout(800)
 await p.screenshot({path:'../auto.png'})
 const b=await p.locator('#stick').boundingBox()
 await p.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
 assert.equal(await auto.getAttribute('aria-pressed'),'false')
 await p.waitForTimeout(150)
 const saved=await pin()
 await p.waitForTimeout(350);assert.equal(await pin(),saved)
 console.log('Joystick takeover passed')
 await auto.tap()
 await arrive('Bedroom 2')
 await auto.tap();await dest('0','Kitchen')
 await arrive('Kitchen')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
