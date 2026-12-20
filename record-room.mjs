import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const b=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try{
const p=await b.newPage({viewport:{width:1440,height:900}})
const rec=await b.newPage()
await p.goto(pathToFileURL('index.html').href)
await p.waitForSelector('#model canvas')
await rec.evaluate(()=>{
const c=document.createElement('canvas');c.width=1440;c.height=900
const ctx=c.getContext('2d')
let chunks=[]
const r=new MediaRecorder(c.captureStream(18),{mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:4000000})
r.ondataavailable=e=>chunks.push(e.data)
window.frame=async src=>{
 const im=new Image();im.src=src;await im.decode();ctx.drawImage(im,0,0)
 if(r.state==='inactive')r.start()
}
window.finish=()=>new Promise(resolve=>{
 r.onstop=async()=>{
 const blob=new Blob(chunks,{type:'video/webm'})
 const v=document.createElement('video');v.src=URL.createObjectURL(blob);v.muted=true
 await v.play()
 const reader=new FileReader();reader.onload=()=>resolve([v.videoWidth,v.videoHeight,reader.result]);reader.readAsDataURL(blob)
 };r.stop()
})
})
const start=Date.now()
let recording=true
const capture=(async()=>{while(recording){
 const data=await p.screenshot({type:'jpeg',quality:90})
 await rec.evaluate(src=>frame(src),'data:image/jpeg;base64,'+data.toString('base64'))
}})()
const at=sec=>p.waitForTimeout(Math.max(0,sec*1000-(Date.now()-start)))
const click=a=>p.locator('[data-room="'+a+'"]').first().click({timeout:3500})
await at(2);await p.mouse.move(880,450);await p.mouse.down()
for(let i=1;i<=24;i++){await p.mouse.move(880+3*i,450+i);await p.waitForTimeout(40)}
await p.mouse.up()
await at(5);await click('layout1')
await at(7);await click('rug');await click('style3')
await at(9);await click('theme1')
await at(11);await click('night')
await at(14);await click('night');await click('floor')
await at(16);await click('layout2')
await at(18);await click('orbit')
await at(20);await click('style1');await click('theme2')
await at(22);await click('layout0')
await at(24);await click('saveRoom')
await at(26);recording=false;await capture
const [w,h,data]=await rec.evaluate(()=>finish())
console.log('Decoded',w,h,'elapsed',(Date.now()-start)/1000)
fs.writeFileSync('../../outputs/Spaced-Rooms.webm',Buffer.from(data.split(',')[1],'base64'))
}finally{await b.close()}
