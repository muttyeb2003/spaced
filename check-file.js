import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:360,height:800},hasTouch:true,reducedMotion:'reduce'})
 await p.addInitScript(()=>{
 window.showSaveFilePicker=async()=>({
 requestPermission:async()=>'granted',getFile:async()=>new File([window.saved],'test.json'),
 createWritable:async()=>({write:async data=>window.saved=data,close:async()=>{}})
 })
 })
 await p.goto((new URL('./index.html',import.meta.url).href)+'#rooms')
 await p.tap('[data-room=shareRoom]');await p.tap('[data-room=sync]');await p.tap('#newFile')
 await p.waitForSelector('#sessionStatus')
 await p.tap('[data-room=toggleDoor]')
 await p.waitForFunction(()=>JSON.parse(saved).open)
 await p.evaluate(()=>saved=JSON.stringify({...JSON.parse(saved),name:'Second laptop'}))
 await p.waitForFunction(()=>document.querySelector('#rtitle h1').textContent==='Second laptop')
 await p.evaluate(()=>{document.querySelector('[data-room=toggleDoor]').click();saved=JSON.stringify({...JSON.parse(saved),name:'Conflict'})})
 await p.waitForSelector('#sessionStatus',{state:'hidden'})
 assert.equal(await p.innerText('#rtitle h1'),'Second laptop')
 console.log('Mock file write, remote read, conflict protection passed')
}finally{await browser.close()}
