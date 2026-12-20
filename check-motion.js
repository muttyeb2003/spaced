import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const url=process.argv[2]||new URL('./index.html',import.meta.url).href
 await p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>window.hadIntro=!!document.getElementById('opening')))
 await p.goto(url)
 assert.ok(await p.evaluate(()=>window.hadIntro))
 if(await p.isVisible('#opening'))await p.tap('#opening')
 await p.waitForTimeout(620)
 assert.ok(await p.isVisible('#model canvas'))
 await p.screenshot({path:'../home.png'})
 await p.reload()
 await p.tap('dialog [data-a=close]')
 assert.equal(await p.evaluate(()=>window.hadIntro),false)
 await p.tap('[data-room=library]');await p.tap('[data-pro=setup]');await p.tap('.moreSettings summary');await p.tap('[data-pro=replay]')
 await p.waitForSelector('#opening')
 await p.tap('#opening')
 await p.emulateMedia({reducedMotion:'reduce'})
 await p.evaluate(()=>sessionStorage.clear())
 await p.reload()
 await p.tap('dialog [data-a=close]')
 assert.equal(await p.evaluate(()=>window.hadIntro),false)
 for(const width of [320,390,430]){
 await p.setViewportSize({width,height:830})
 await p.tap('[data-room=size]')
 await p.fill('[name=name]','Very long bedroom name for a family')
 await p.tap('dialog .primary')
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.deepEqual(errors,[])
 console.log('Passed 3D launch, skip, replay, returning visit, reduced motion and long names')
}finally{await browser.close()}
