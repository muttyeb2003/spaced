// The sample house always opens with both floors, whatever was opened before.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1300,height:860}}),errors=[]
 p.setDefaultTimeout(9000);p.on('pageerror',e=>errors.push(e.message))
 const url=process.argv[2]||new URL('./index.html',import.meta.url).href
 const floors=()=>p.locator('#level').evaluate(e=>[...e.options].map(o=>o.text).join())
 const start=async()=>{await p.goto('about:blank');await p.goto(url);await p.waitForSelector('[data-go=house]')}
 const both='All floors,Ground floor,Upper floor'
 await start();await p.click('[data-go=room]');await p.locator('#roomVerdict.no').waitFor()
 await p.click('[data-room=housePlan]');await p.waitForSelector('#level')
 assert.equal(await floors(),'Floor 1')
 await p.waitForTimeout(700);await p.screenshot({path:'/tmp/s1.png'})
 // One tap from the small house to the sample.
 await p.click('.sampleHouse');await p.waitForTimeout(700);assert.equal(await floors(),both)
 await p.screenshot({path:'/tmp/s2.png'})
 // And from the start page, after a one-room house was made.
 await start();await p.click('[data-go=house]');await p.waitForSelector('#level');assert.equal(await floors(),both)
 // Delete a floor of the sample: next time it is whole again.
 await p.selectOption('#level',{label:'Upper floor'});await p.waitForTimeout(500)
 await p.click('[data-house=levelDelete]');await p.click('[data-house=levelDelete]');await p.waitForTimeout(500)
 assert.equal((await floors()).includes('Upper'),false)
 await start();await p.click('[data-go=house]');await p.waitForSelector('#level');assert.equal(await floors(),both)
 // Your own house is still there.
 await start();await p.click('[data-go=room]');await p.locator('#roomVerdict').waitFor();await p.click('[data-room=housePlan]');await p.waitForSelector('#level')
 assert.equal(await floors(),'Floor 1')
 // The pitch: walk the sample, up to Bedroom 2.
 await start();await p.click('[data-go=house]');await p.click('[data-house=walkAll]');await p.waitForTimeout(1500);await p.screenshot({path:'/tmp/s3.png'})
 assert.deepEqual(errors,[]);console.log('Sample house passed')
}finally{await browser.close()}
