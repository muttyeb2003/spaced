// Measures the sample picture (a 150 × 210 cm wardrobe) through the real screens.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1000,height:900}})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000)
 await p.goto(process.argv[2]||new URL('./index.html',import.meta.url).href)
 await p.click('[data-go=room]');await p.click('#fitting');await p.click('#photoPiece');await p.click('[data-p=sample]')
 await p.waitForSelector('.photoTool[data-stage=sheet][data-found=yes]')
 await p.click('.photoButtons .main')
 const put=async(i,fx,fy)=>{
 const f=await p.locator('.photoFrame').boundingBox(),pin=p.locator('.pin').nth(i)
 let q=await pin.boundingBox(),x=q.x+25,y=q.y+25
 await p.mouse.move(x,y);await p.mouse.down()
 for(let k=0;k<14;k++){q=await pin.boundingBox();x+=f.x+fx*f.width-q.x-25;y+=f.y+fy*f.height-q.y-25;await p.mouse.move(x,y);await p.waitForTimeout(15)}
 await p.mouse.up()
 }
 const read=async()=>parseInt(await p.innerText('.reading strong'))
 await put(0,.327,.597);await put(1,.699,.620)
 const wide=await read()
 await p.click('.photoButtons .main')
 await put(0,.503,.156);await put(1,.502,.866)
 const tall=await read()
 console.log('Read',wide,'×',tall,'cm. True size 150 × 210 cm.')
 assert.ok(Math.abs(wide-150)<=3&&Math.abs(tall-210)<=4)
 await p.click('.photoButtons .main');await p.click('.photoButtons button:last-child')
 assert.ok(Math.abs(await p.inputValue('[name=p0]')-150)<=4)
 // Two photos: the width from the first, the height from the second.
 await p.click('#photoPiece');await p.click('[data-p=sample]')
 await p.waitForSelector('.photoTool[data-stage=sheet][data-found=yes]');await p.click('.photoButtons .main')
 assert.ok(!(await p.innerText('.photoButtons')).includes('Add a photo'))
 await put(0,.327,.597);await put(1,.699,.620);await p.click('.photoButtons .main')
 assert.match(await p.innerText('.axisHelp'),/Floor to top.*Add a photo of the front/)
 await p.getByRole('button',{name:'Add a photo'}).click()
 assert.equal(await p.innerText('.photoMore h2'),'Add a photo for the height')
 await p.setInputFiles('.photoMore .pick input',{name:'bad.jpg',mimeType:'image/jpeg',buffer:Buffer.from('nope')})
 await p.getByText('would not open').waitFor()
 await p.click('[data-p=back]');assert.match(await p.innerText('.axisTabs'),/Width 15\d/)
 await p.getByRole('button',{name:'Add a photo'}).click()
 await p.setInputFiles('.photoMore .pick input','art/sample-wardrobe.jpg')
 await p.waitForSelector('.photoTool[data-stage=sheet][data-found=yes]');await p.click('.photoButtons .main')
 assert.match(await p.innerText('.axisTabs'),/Width 15\d/)
 await put(0,.503,.156);await put(1,.502,.866)
 assert.ok(Math.abs(await read()-210)<=4)
 await p.click('.photoButtons .main');await p.click('.photoButtons button:last-child')
 const both=[+await p.inputValue('[name=p0]'),+await p.inputValue('[name=p2]')]
 console.log('Two photos',both);assert.ok(Math.abs(both[0]-150)<=4&&Math.abs(both[1]-210)<=5)
 assert.deepEqual(errors,[]);console.log('Photo measuring passed')
}finally{await browser.close()}
