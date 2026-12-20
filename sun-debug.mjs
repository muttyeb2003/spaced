import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const out=process.env.SPACED_TEST_DIR||'../spaced-tests'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try{
 const p=await browser.newPage({viewport:{width:384,height:854},hasTouch:true,isMobile:true,reducedMotion:'reduce'})
 p.setDefaultTimeout(4000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 const room=a=>p.click('[data-room="'+a+'"]'),house=a=>p.click('[data-house="'+a+'"]')
 const close=()=>p.click('dialog [data-a=close]')
 const fit=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&(!document.querySelector('dialog').open||document.querySelector('dialog').scrollWidth<=document.querySelector('dialog').clientWidth)))
 await p.goto(pathToFileURL('index.html').href)
 await fit();await room('housePlan');await fit()
 await p.screenshot({path:out+'/house.png'})
 assert.match(await p.innerText('.routePanel'),/Route found/)
 await p.tap('.houseTabs [data-fold=doors]');await p.fill('[name=door0]','0');await p.selectOption('#sharedWall','1');await p.fill('[name=door1]','0');await house('doors')
 assert.match(await p.innerText('.routePanel'),/No route/)
 await house('undo');await p.tap('.houseTabs [data-fold=access]');await house('width90');await p.tap('.houseTabs [data-fold=access]');await house('add')
 await p.fill('[name=rname]','Guest');await house('update')
 await house('furnish')
 assert.equal(await p.innerText('#rtitle h1'),'Guest')
 await room('quickPiece');await p.locator('.pieceGroups button').getByText('Bathroom').tap();await room('add-sink');await p.click('dialog .primary')
 await room('housePlan');await close()
 await p.reload()
 await room('housePlan');assert.match(await p.innerText('.houseRooms'),/Guest/)
 await p.tap('.houseTabs [data-fold=rooms]');await house('room0');await house('furnish')
 await p.locator('[data-move="0"]').click()
 await room('editMap')
 await p.click('[data-room=deletePiece]')
 assert.match(await p.innerText('#rlist'),/Bed/)
 assert.match(await p.innerText('#toast'),/cancelled/)
 await p.screenshot({path:out+'/protected.png'})
 await room('prices');await p.fill('[name=cost0]','20000');await p.fill('[name=limit]','10000')
 assert.match(await p.innerText('#amount'),/over/)
 await p.click('dialog .primary')
 await room('lighting');await p.selectOption('[name=interior]','1');await p.selectOption('[name=pref]','2')
 await p.click('dialog .primary')
 console.log(await p.innerText('#report'),await p.textContent('#toast'),await p.evaluate(()=>JSON.parse(localStorage.spacedDraft)?.sun))
 const {route}=await import('./routes.js')
 const home=await p.evaluate(()=>JSON.parse(localStorage.spacedHouse))
 home.rooms[0].pref=2
 for(const room of home.rooms){
 const orig=room.manual
 if(!orig)continue
 for(const b of orig){
 room.manual=orig.filter(a=>a!==b)
 console.log(b.kind,route(home).length)
 }
 room.manual=orig
 }
 
 await p.screenshot({path:out+'/day.png'})
 await room('walk');await p.waitForSelector('#pad');await p.waitForTimeout(300)
 await p.screenshot({path:out+'/walk.png'})
 await p.click('#stand');await p.click('#endWalk')
 await room('pack');await p.click('#container');await p.fill('[name=vehicle]','swift')
 await p.click('#models button');await p.click('#details button')
 assert.equal(await p.inputValue('[name=d]'),'100')
 await p.locator('[name=d]').nth(2).fill('42');await p.click('dialog .primary')
 assert.match(await p.innerText('#container'),/Swift/)
 await room('home');await room('housePlan')
 await p.tap('.houseTabs [data-fold=files]')
 await p.setInputFiles('#trace',out+'/day.png')
 await p.waitForSelector('#building image')
 await p.tap('.houseTabs [data-fold=files]');await house('traceNew')
 const rect=await p.locator('#building').boundingBox()
 await p.mouse.move(rect.x+rect.width*.32,rect.y+rect.height*.2)
 await p.mouse.down();await p.mouse.move(rect.x+rect.width*.60,rect.y+rect.height*.65);await p.mouse.up()
 assert.equal(await p.locator('.houseRooms button').count(),1)
 await house('undo')
 assert.match(await p.innerText('.houseRooms'),/Guest/)
 assert.deepEqual(errors,[])
 console.log('Passed route, door closure, undo, furniture, persistence, budget, daylight, walk and car lookup')
}finally{await browser.close()}

