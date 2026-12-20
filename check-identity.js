import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.argv.slice(2).find(s=>s.startsWith("http"))||new URL('./index.html',import.meta.url).href)+'#rooms')
 if(process.argv.includes('--icons')){
 const logo=await p.locator('#roomNav strong b svg').evaluate(el=>el.outerHTML)
 const page=await browser.newPage()
 for(const n of [192,512]){
 await page.setViewportSize({width:n,height:n})
 await page.setContent('<body style="display:grid;place-items:center;background:#203c33;color:#fff9ef;margin:0;height:100vh"><style>svg{width:68%}</style>'+logo+'</body>')
 await page.screenshot({path:'icon-'+n+'.png'})
 }
 }
 const tap=a=>p.tap('[data-room="'+a+'"]')
 for(const width of [320,390,430]){
 await p.setViewportSize({width,height:844})
 await tap('wood1');assert.equal(await p.innerText('#floorName'),'Walnut')
 await tap('wood2');await tap('back');assert.equal(await p.innerText('#floorName'),'Walnut')
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await p.screenshot({path:'../walnut'+width+'.png'})
 await tap('floor');await p.waitForSelector('#blue svg')
 await tap('orbit');await tap('wood0')
 }
 await tap('library');await p.tap('[data-pro=setup]');await p.check('#nightUi');await p.tap('[data-a=close]')
 await p.screenshot({path:'../charcoal.png'})
 assert.deepEqual(errors,[])
 console.log('Floor samples, undo, plan, dark mode and phone widths passed')
}finally{await browser.close()}
