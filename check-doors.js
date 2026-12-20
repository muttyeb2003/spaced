import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:384,height:854},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const tap=a=>p.locator('[data-room="'+a+'"]').tap()
 await p.goto((process.argv[2]||pathToFileURL('index.html').href)+'#rooms')
 await tap('floor');await tap('toggleDoor');await p.waitForTimeout(700)
 assert.equal(await p.getAttribute('#doorLine','transform'),'rotate(-90)')
 await tap('orbit');await p.waitForTimeout(800)
 await p.screenshot({path:'../opened.png'})
 await tap('toggleDoor');await p.waitForTimeout(700)
 await p.screenshot({path:'../closed.png'})
 for(const i of [1,2,3]){
 await tap('doors')
 await p.selectOption('[name=finish]',String(i))
 await p.fill('[name=width]','90');await p.fill('[name=offset]','120')
 await p.selectOption('[name=hinge]',String(i%2))
 await p.tap('dialog .primary')
 await tap('toggleDoor');await p.waitForTimeout(650)
 }
 await tap('floor')
 assert.equal(await p.getAttribute('#doorLine','transform'),'translate(-90 0)')
 await tap('saveRoom');await p.reload();await tap('library');await p.tap('.libraryToggle');await tap('loadRoom0')
 assert.match(await p.innerText('[data-room=doors]'),/Sliding oak/)
 assert.deepEqual(errors,[]);console.log('Doors passed')
}finally{await browser.close()}
