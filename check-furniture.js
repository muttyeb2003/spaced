import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {OrthographicCamera,Vector3} from 'three'
import {catalog,bounds} from './layout.js'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(6000)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)})
 const rooms=['wardrobe','drawers','nightstand','chair','counter'].map((kind,id)=>{
 const [name,w,d,h]=catalog[kind],item={kind,name,size:[w,d,h],id,style:0}
 return {name,items:[item],theme:0,mode:0,size:[420,420,270],door:0,uid:1,x:0,z:0,use:'Bedroom',manual:[{...bounds(item,Math.round(210-w/2),kind==='chair'?125:20,0),kind}]}
 })
 await p.addInitScript(rooms=>{
 localStorage.spacedRooms=JSON.stringify(rooms)
 localStorage.spacedLevels=JSON.stringify({level:0,floors:[{rooms:[rooms[0],{...rooms[0],uid:2,name:'Hallway',x:420,size:[240,200,270],manual:[],items:[]}],doors:{},width:75}]})
 },rooms)
 const url=process.argv[2]||pathToFileURL('index.html').href
 const tap=k=>p.tap('[data-room="'+k+'"]')
 await p.goto(url+'#rooms')
 const canvas=p.locator('#model canvas')
 for(const [i,r] of rooms.entries()){
 await tap('library');await p.tap('.libraryToggle');await tap('loadRoom'+i)
 await p.waitForTimeout(750)
 const rect=await canvas.boundingBox()
 const {width:w,height:h}=rect
 const unit=(420*.48+420*.9)*1.16/Math.min(w,h*1.22)
 const c=new OrthographicCamera(-w*unit/2,w*unit/2,h*unit/2,-h*unit/2,1,16000)
 c.position.set(2750,3200,5100);c.lookAt(0,0,0);c.updateMatrixWorld()
 const item=r.items[0],b=r.manual[0]
 const pt=new Vector3(0,item.size[2]*.55-420*.54*.31,b.z+b.d-210).project(c)
 const hit=()=>p.touchscreen.tap(rect.x+(pt.x+1)*w/2,rect.y+(1-pt.y)*h/2)
 const snap=()=>p.screenshot({clip:{x:Math.floor(rect.x+(pt.x+1)*w/2-25),y:Math.floor(rect.y+(1-pt.y)*h/2-24),width:50,height:48}})
 const closed=await snap()
 await hit()
 const action=p.locator('.pieceMotion button').first()
 await p.waitForTimeout(660)
 await p.screenshot({path:'../use-'+item.kind+'.png'})
 assert.match(await action.innerText(),/Close|Push in/)
 assert.ok(!closed.equals(await snap()),item.kind+' should visibly move')
 await action.tap();await p.waitForTimeout(650)
 assert.match(await action.innerText(),/Open|Pull out/)
 assert.ok(closed.equals(await snap()),item.kind+' should return to the same position')
 if(i===0){
 await hit();await p.waitForTimeout(85);await action.tap()
 await p.waitForTimeout(660)
 assert.ok(closed.equals(await snap()),'Rapid reversal should restore the original pose')
 await p.emulateMedia({reducedMotion:'reduce'})
 await hit();await p.waitForTimeout(160)
 assert.ok(!closed.equals(await snap()))
 await hit();await p.waitForTimeout(160)
 assert.ok(closed.equals(await snap()))
 await p.emulateMedia({reducedMotion:'no-preference'})
 await tap('walk');await p.waitForTimeout(650)
 await p.locator('.explore canvas').tap()
 assert.match(await p.innerText('.walkAction'),/Opened/)
 await p.tap('#endWalk')
 await hit()
 }
 await p.locator('.pieceMotion button').last().tap()
 await p.waitForSelector('dialog [name=name]')
 await p.tap('[data-a=close]')
 console.log(item.kind,'open, close and edit passed')
 }
 await p.goto(url+'?walktest=1')
 await p.waitForSelector('#opening',{state:'hidden'})
 await p.tap('.walkAll')
 await p.waitForTimeout(700)
 await p.getByRole('button',{name:'Directions',exact:true}).tap()
 await p.getByRole('button',{name:'Hallway',exact:true}).tap()
 const path=()=>p.locator('.walkRoute').getAttribute('d')
 const initial=await path()
 const screen=p.locator('.wholeWalk canvas')
 await screen.tap()
 await p.waitForTimeout(650)
 await p.screenshot({path:'../use-walk.png'})
 assert.match(await p.innerText('.walkAction'),/Opened/)
 assert.notEqual(await path(),initial,'Open wardrobe must change the path to the hall')
 await screen.tap()
 await p.waitForTimeout(700)
 assert.equal(await path(),initial)
 assert.match(await p.innerText('.walkAction'),/Closed/)
 await p.tap('#endWalk')
 assert.deepEqual(errors,[])
 console.log('House walkthrough interaction passed')
}finally{await browser.close()}
