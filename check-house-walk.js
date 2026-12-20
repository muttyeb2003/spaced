import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true})
 p.setDefaultTimeout(12000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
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
 const map=p.locator('.walkMap')
 const pin=()=>map.locator('.walkPin').getAttribute('transform')
 assert.equal(await map.innerText(),'Ground floor')
 const start=await pin()
 const route=p.locator('.walkRoute')
 await map.locator('svg').tap({position:{x:36,y:30}})
 await route.waitFor({state:'attached'})
 await drive('Living room')
 assert.match(await p.innerText('.wholeWalk small'),/Arrived/)
 const moved=await pin()
 assert.notEqual(start.split(' rotate')[0],moved.split(' rotate')[0])
 await p.mouse.move(105,360);await p.mouse.down();await p.mouse.move(240,360,{steps:5});await p.mouse.up()
 await p.waitForFunction(()=>document.querySelector('.walkPin').transform.baseVal.getItem(1).angle>40)
 await map.locator('span').tap()
 assert.equal(await map.getAttribute('aria-expanded'),'false')
 await map.tap()
 assert.ok(await map.locator('svg').isVisible())
 for(const [width,height] of [[320,568],[844,390],[390,844]]){
 await p.setViewportSize({width,height})
 assert.ok(await map.evaluate(el=>{
 const m=el.getBoundingClientRect()
 return m.right<=innerWidth&&m.bottom<=innerHeight&&['#pad','#stick'].every(sel=>{
 const b=document.querySelector(sel).getBoundingClientRect()
 return m.bottom<b.top||m.right<b.left||m.left>b.right
 })
 }))
 }
 const choose=async (floor,name)=>{
 await p.getByRole('button',{name:'Directions',exact:true}).tap()
 await p.selectOption('.destination select',floor)
 if(floor==='1')await p.locator('.destPlan text').filter({hasText:name}).tap()
 else await p.getByRole('button',{name,exact:true}).tap()
 await route.waitFor({state:'attached'})
 }
 await choose('1','Bedroom 2')
 assert.match(await p.innerText('.wholeWalk small'),/Go upstairs/)
 await p.screenshot({path:'../route-start.png'})
 await p.tap('#findStairs')
 await p.waitForTimeout(400)
 await p.screenshot({path:'../walk-stairs.png'})
 await drive('Upper floor')
 assert.equal(await map.innerText(),'Upper floor')
 assert.match(await p.innerText('.wholeWalk small'),/Follow blue line/)
 await p.screenshot({path:'../walk-upper.png'})
 await choose('0','Kitchen')
 assert.match(await p.innerText('.wholeWalk small'),/Go downstairs/)
 await p.tap('#findStairs')
 await drive('Ground floor')
 assert.equal(await map.innerText(),'Ground floor')
 await p.getByRole('button',{name:'End route'}).tap()
 assert.equal(await route.count(),0)
 assert.deepEqual(errors,[])
 console.log('Minimap position, heading, collapse, phone layouts and both floor switches passed')
 await p.tap('#endWalk')
 assert.ok(await p.isVisible('.walkAll'))
}finally{await browser.close()}
