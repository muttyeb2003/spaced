import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'
const js=(await build({entryPoints:['app.js'],bundle:true,write:false,loader:{'.webp':'dataurl','.jpg':'dataurl'},plugins:[{name:'check-geometry',setup(b){
 b.onLoad({filter:/explore\.js$/},({path})=>({contents:fs.readFileSync(path,'utf8')
 .replace('scene.background=', 'clone.updateMatrixWorld(true);window.bottoms=clone.children.filter(g=>g.userData.id!=null).map(g=>new T.Box3().setFromObject(g,true).min.y);scene.background=')
 .replace('renderer.render(scene,cam);frame','window.pose=[x,z,yaw];renderer.render(scene,cam);frame')}))
}}]})).outputFiles[0].text
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
try{
 const p=await browser.newPage({viewport:{width:384,height:854},isMobile:true,hasTouch:true})
 p.setDefaultTimeout(4500)
 await p.setContent(fs.readFileSync('index.html','utf8').split('<body>')[0]+'<body>')
 await p.addScriptTag({content:js})
 await p.tap('[data-go=house]');await p.tap('.tourDock [data-a=close]')
 await p.tap('[data-room=walk]')
 await p.waitForSelector('#stick')
 const base=await p.evaluate(()=>bottoms)
 console.log(base);assert.equal(base.length,5)
 assert.ok(base.every(y=>Math.abs(y)<.001))
 const before=await p.evaluate(()=>pose)
 const c=await p.context().newCDPSession(p)
 const touch=(type,...touchPoints)=>c.send('Input.dispatchTouchEvent',{type,touchPoints})
 const left={x:83,y:740,id:1},right={x:285,y:415,id:2}
 await touch('touchStart',left)
 await p.waitForFunction(z=>pose[1]<z-4,before[1])
 await touch('touchStart',left,right)
 await touch('touchMove',left,{...right,x:240})
 await p.waitForFunction(y=>Math.abs(pose[2]-y)>.1,before[2])
 await touch('touchEnd')
 await p.waitForTimeout(300)
 const end=await p.evaluate(()=>pose)
 await p.waitForTimeout(200)
 assert.deepEqual(await p.evaluate(()=>pose),end)
 assert.equal(await p.locator('#thumb').evaluate(el=>el.style.transform),'none')
 await p.tap('#endWalk')
 console.log('Furniture base heights (cm)',base,'Simultaneous joystick and camera, release and exit passed.')
}finally{await browser.close()}

