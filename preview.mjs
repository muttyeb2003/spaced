import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const p=await b.newPage({viewport:{width:390,height:844},hasTouch:true})
p.on('pageerror',console.error)
await p.goto(pathToFileURL('index.html').href)
await p.waitForTimeout(1500)
await p.screenshot({path:'room-phone.jpg',fullPage:true})
await p.setViewportSize({width:1300,height:870})
await p.waitForTimeout(600)
await p.screenshot({path:'room-desktop.jpg'})
}finally{await b.close()}
