import {chromium} from 'playwright-core'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
await p.goto(process.argv[2]||new URL('./index.html',import.meta.url).href)
await p.waitForTimeout(450);await p.screenshot({path:'../start.png'})
if(await p.isVisible('#opening'))await p.tap('#opening')
await p.waitForTimeout(600);await p.screenshot({path:'../home.png'})
await p.tap('[data-room=library]')
await p.waitForTimeout(530)
await p.screenshot({path:'../menu.png'})
await p.tap('[data-a=close]')
await p.tap('[data-room=housePlan]')
await p.waitForTimeout(450)
await p.screenshot({path:'../houseui.png'})
await p.tap('[data-a=close]')
await p.tap('[data-room=pack]')
for(let width of [320,390,430]){
await p.setViewportSize({width,height:844});await p.waitForTimeout(650)
console.log(width,await p.evaluate(()=>[innerWidth,document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('*')).filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(el=>[el.tagName,el.id,el.className,el.getBoundingClientRect().right])]))
await p.screenshot({path:'../pack'+width+'.png'})
}
}finally{await b.close()}
