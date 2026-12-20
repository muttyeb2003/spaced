import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 const errors=[]
 p.setDefaultTimeout(5000)
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto((process.argv[2]||new URL('./index.html',import.meta.url).href)+'#rooms')
 const tap=s=>p.tap(s),house=k=>tap('.houseTabs [data-fold='+k+']')
 const close=()=>tap('[data-a=close]')
 await tap('[data-room=library]');await tap('[data-pro=setup]')
 for(const mode of ['night','light','grey'])await p.check('#'+mode+'Ui')
 await p.waitForTimeout(300);await p.screenshot({path:'../modes.png'})
 await close();await p.reload();assert.ok(await p.locator('html.grey').count())
 await p.waitForTimeout(650);await p.screenshot({path:'../grey.png'})
 await tap('[data-room=housePlan]')
 for(const [width,height] of [[390,844],[320,568],[430,932]]){
 await p.setViewportSize({width,height})
 for(const k of ['rooms','doors','access','levels','files','files']){
 await house(k)
 await p.waitForTimeout(300)
 const state=await p.evaluate(()=>{
 const d=document.querySelector('dialog'),t=d.querySelector('.houseTabs'),m=d.querySelector('.mapStage'),a=d.querySelector('.houseBody')
 return [d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth,t.getBoundingClientRect().bottom,m.clientHeight,a.clientHeight,a.scrollHeight]})
 console.log(width,k,state)
 assert.ok(state[0]<3&&state[1]<3&&state[2]<=height&&state[3]>50)
 if(width===390)await p.screenshot({path:'../house-'+k+'.png'})
 }
 }
 await house('doors');await p.fill('[name=door0]','66');await house('access');await house('doors')
 assert.equal(await p.inputValue('[name=door0]'),'66')
 await close();await tap('[aria-controls=styleOptions]');await tap('[aria-controls=pieceOptions]')
 assert.ok(!await p.isVisible('#styleOptions'))
 assert.deepEqual(errors,[])
 console.log('Themes, saved preference, map and panel switching passed')
}finally{await browser.close()}
