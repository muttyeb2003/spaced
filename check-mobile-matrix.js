import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
const out=process.argv[2]||'../phone-checks'
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
const sizes=[[320,568],[360,640],[375,667],[390,844],[414,896],[428,926],[360,780],[393,873],[412,915],[430,932],[375,812],[384,854],[320,640],[412,892],[360,740],[390,844],[402,874],[440,956],[844,390],[667,375]]
const cases=['House','Quick tour','Ruler','Favorites','Undo','Empty search','Settings','Packing','Walk','Studio']
const results=[]
try{
for(const [i,[width,height]] of sizes.entries()){
 const locale=['en-PK','ur-PK','fr-FR','es-ES','de-DE','ja-JP','ar-SA'][i%7]
 const mode=['light','dark','grey'][i%3],reducedMotion=i%2?'reduce':'no-preference'
 const scale=[100,115,130][(i+1)%3]
 const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,locale,reducedMotion})
 const errors=[]
 const title=cases[i%10]+' · '+width+' × '+height+' · '+locale+' · '+mode+' · '+scale+'% · '+reducedMotion
 p.on('pageerror',e=>errors.push(e.message))
 p.setDefaultTimeout(6000)
 try{
 await p.addInitScript(mode=>{sessionStorage.seenStudio='1';localStorage.prefs2=JSON.stringify({mode})},mode)
 const k=i%10
 await p.goto(new URL('./index.html',import.meta.url).href+([0,1,5,7,8].includes(k)?'':'#rooms'))
 if(scale>100)await p.addStyleTag({content:'html body :is(button,input,select,label,summary,p):not(.zoneLabel){font-size:'+14*scale/100+'px!important}'})
 const tap=s=>p.tap(s)
 const tour=async n=>{
 await tap('[aria-label="Quick tour"]')
 if(n)await tap('.pageDots button:nth-child('+(n+1)+')')
 await p.waitForFunction(n=>document.querySelectorAll('.pageDots button')[n].ariaPressed==='true',n)
 await p.waitForTimeout(400)
 }
 const close=()=>tap('dialog [data-a=close]')
 switch(k){
 case 0:await p.waitForSelector('#levelScene canvas');break
 case 1:await tour(i<10?0:2);break
 case 2:{
 await tap('#rtitle [data-room=size]');await tap('.ruler summary')
 await tap('.axes button:nth-child(2)')
 const field=p.locator('.dims input').nth(1),old=Number(await field.inputValue())
 await tap('.readout button:last-child')
 assert.equal(+await field.inputValue(),old+1)
 await p.locator('.scaleTrack').evaluate(t=>t.scrollLeft+=120)
 await p.waitForTimeout(300)
 assert.equal(+await field.inputValue(),old+11)
 await field.fill('');assert.equal(await field.evaluate(f=>f.checkValidity()),false)
 await field.fill('318');await p.waitForTimeout(200)
 assert.equal(await field.inputValue(),'318')
 break}
 case 3:
 await tap('[data-room=ideas]');await tap('[data-kind="5"]');await close();await tap('[data-room=ideas]')
 assert.equal(await p.locator('.favorite').first().getAttribute('data-kind'),'5');break
 case 4:
 await tap('[data-room=saveRoom]');await tap('[data-room=library]');await tap('.libraryToggle')
 p.once('dialog',d=>d.accept());await tap('[data-pro=del0]');await p.waitForSelector('.undoRoom');break
 case 5:
 await tour(1);await tap('.quickTour .primary');await p.fill('#findPieces','xyzxyz');await p.waitForSelector('.resetSearch');break
 case 6:await tap('#roomNav [data-room=settings]');await tap('#greyUi');break
 case 7:await tour(2);await tap('.quickTour .primary');await p.waitForSelector('#packing');break
 case 8:await tour(0);await tap('.quickTour .primary');await p.waitForSelector('.walkMap');break
 case 9:await p.waitForSelector('#rtitle');break
 }
 await p.waitForTimeout(550)
 const overflow=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open]')].map(x=>x.scrollWidth-x.clientWidth))
 assert.ok(overflow.every(v=>v<=2),'overflow '+overflow)
 }catch(e){errors.push(e.message.slice(0,240))}
 const file='screen-'+(i+1)+'.png'
 await p.screenshot({path:path.join(out,file)})
 try{
 if(i%10===4){await p.tap('[data-pro=restoreRoom]');await p.waitForSelector('[data-pro=del0]')}
 if(i%10===5){await p.tap('.resetSearch');assert.equal(await p.inputValue('#findPieces'),'')}
 }catch(e){errors.push(e.message.slice(0,150))}
 await p.close()
 console.log(i,title,errors)
 results.push({title,file,errors})
}
}finally{await browser.close()}
const failures=results.filter(r=>r.errors.length)
fs.writeFileSync(path.join(out,'index.html'),'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SPACED mobile checks</title><style>body{background:#faf8f3;color:#203e35;font:16px system-ui;margin:4vw}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:24px}img{width:100%;border-radius:18px}article{overflow-wrap:anywhere}</style><h1>Spaced / Mobile checks</h1><p>'+(results.length-failures.length)+' of 20 passed in Chrome touch emulation. Browser locales, selected control text sizes relative to 14px, and motion preferences. English interface. Checks cover interaction, page errors and page or dialog overflow. Tap an image to inspect.</p><main>'+results.map(r=>'<article><h3>'+r.title+'</h3><p>'+(r.errors.length?'Review required':'Passed')+'</p><a href="'+r.file+'"><img src="'+r.file+'"></a></article>').join('')+'</main>')
assert.equal(failures.length,0)
