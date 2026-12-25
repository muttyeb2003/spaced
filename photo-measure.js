import {lengthText} from './units.js'
import {readSheet,findSheets,snap,grey,span,giveOrTake,focalPixels,zoomFromPhoto} from './sheet.js'
import sampleURL from './art/sample-wardrobe.jpg'

// Works on any phone with a camera, because it only needs one ordinary photo.
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const names=['Width','Depth','Height']
// What each size means, where to look when this photo can't show it, and how to
// take one that does. A desk from above has no height in it.
const guide=[
 ['Left edge to right edge.','Add a photo of the front.','Stand in front, so both side edges show.'],
 ['Front edge to back edge.','Add a photo from the side or from above.','Stand at the side, or hold the phone above it, so the front and back edges show.'],
 ['Floor to top.','Add a photo of the front.','Stand in front, so the floor and the top both show.']]
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// axes: which of width, depth and height to offer. done([w,d,h]) gets centimetres or null.
export function photoMeasure({axes=[0,1,2],inside=false,what='',done}){
 const tool=document.createElement('dialog')
 tool.className='photoTool';tool.setAttribute('aria-label','Measure with a photo')
 tool.innerHTML=`<header><button type="button" data-p="back" hidden>Back</button><strong>Measure with a photo</strong><button type="button" data-p="close" aria-label="Close">&times;</button></header>
 <section class="photoIntro">
 <h2>Measure with one photo and an A4 sheet</h2>
 <p class="any">Works on any phone. You can add a photo for each side.</p>
 <ol class="photoSteps">
 <li><svg viewBox="0 0 48 48" aria-hidden="true"><rect class="big" x="6" y="8" width="36" height="32" rx="2"/><rect class="paper" x="18" y="16" width="11" height="15.500"/></svg><span><b>Stick the A4 sheet on it</b>Keep it flat, near the middle. For a car boot or a room, lay it on the floor.</span></li>
 <li><svg viewBox="0 0 48 48" aria-hidden="true"><rect class="big" x="8" y="5" width="32" height="13" rx="2"/><path class="aim" d="M24 21V32"/><rect class="phone" x="19" y="33" width="10" height="13" rx="2"/></svg><span><b>Stand straight in front</b>Use the normal 1× camera, not 0.6×.</span></li>
 <li><svg viewBox="0 0 48 48" aria-hidden="true"><path class="aim" d="M5 14V6H13M35 6H43V14M43 34V42H35M13 42H5V34"/><rect class="big" x="11" y="14" width="26" height="20" rx="2"/><rect class="paper" x="20" y="19" width="6.500" height="9.200"/></svg><span><b>Get all of it in the picture</b>Both ends and the whole sheet. Dark furniture works best.</span></li>
 <li><svg viewBox="0 0 48 48" aria-hidden="true"><rect class="big" x="6" y="9" width="36" height="20" rx="2"/><path class="tape" d="M6 38H42M6 33V43M42 33V43"/></svg><span><b>Drag the tape to both ends</b>We find the sheet and work out the size.</span></li>
 <li><svg viewBox="0 0 48 48" aria-hidden="true"><rect class="phone" x="5" y="12" width="20" height="24" rx="3"/><rect class="phone" x="14" y="12" width="20" height="24" rx="3"/><rect class="phone front" x="23" y="12" width="20" height="24" rx="3"/></svg><span><b>Buying something? Do it three times</b>Use the average, and check a tight fit with a tape.</span></li>
 </ol>
 <label class="take">Take a photo<input type="file" accept="image/*" capture="environment"></label>
 <label class="pick">Choose a photo<input type="file" accept="image/*"></label>
 <button type="button" data-p="sample">Try it on our sample picture</button>
 <p class="keep">Your photo stays on this device.</p>
 </section>
 <section class="photoIntro photoMore" hidden>
 <h2></h2><p class="any"></p>
 <ol class="photoSteps"><li><svg viewBox="0 0 48 48" aria-hidden="true"><rect class="big" x="6" y="8" width="36" height="32" rx="2"/><rect class="paper" x="18" y="16" width="11" height="15.500"/></svg><span><b>Move the A4 sheet too</b>It has to be flat on the side you’re photographing.</span></li></ol>
 <label class="take">Take the photo<input type="file" accept="image/*" capture="environment"></label>
 <label class="pick">Choose a photo<input type="file" accept="image/*"></label>
 <p class="keep">The sizes you already have are kept.</p>
 </section>
 <section class="photoWork" hidden><div class="photoFrame"><canvas></canvas><svg aria-hidden="true"></svg><div class="pins"></div></div><canvas class="loupe" width="264" height="264" hidden></canvas></section>
 <footer hidden><div class="axisTabs" role="group" aria-label="What to measure"></div><p class="axisHelp"></p><div class="reading" aria-live="polite"><strong></strong><span></span></div><div class="photoButtons"></div></footer>`
 document.body.append(tool)
 const $=s=>tool.querySelector(s)
 const frame=$('.photoFrame'),canvas=$('.photoFrame canvas'),over=$('.photoFrame svg'),pins=$('.pins'),loupe=$('.loupe')
 const title=$('.reading strong'),note=$('.reading span'),buttons=$('.photoButtons'),tabs=$('.axisTabs'),back=$('[data-p=back]')
 let W=0,H=0,photo=null,plain=null,focal=0,spread=.2,stage='intro',sheet=null,snapped=null,fit=null
 let axis=axes[0],kept=[null,null,null],skipped=new Set(),lines={},token=0,patches=[]
 const centred=p=>[p[0]-W/2,p[1]-H/2]
 const button=(label,act,main)=>{
 const b=document.createElement('button')
 b.type='button';b.textContent=label;b.className=main?'main':'';b.onclick=act;buttons.append(b);return b
 }

 function show(next){
 stage=next
 $('.photoIntro').hidden=next!=='intro'
 const ask=next==='intro'||next==='more'
 $('.photoMore').hidden=next!=='more'
 $('.photoWork').hidden=$('footer').hidden=ask
 if(next==='more'){
 $('.photoMore h2').textContent='Add a photo for the '+names[axis].toLowerCase()
 $('.photoMore .any').textContent=guide[axis][2]
 }
 back.hidden=next==='intro'
 tabs.hidden=next!=='line'
 tool.dataset.stage=next
 if(!ask)layout()
 render()
 }
 function layout(){
 if(!W)return
 const box=$('.photoWork').getBoundingClientRect()
 const s=Math.min((box.width-20)/W,(box.height-12)/H)
 frame.style.width=W*s+'px';frame.style.height=H*s+'px'
 }
 const fitter=new ResizeObserver(()=>{layout();draw()})
 fitter.observe($('.photoWork'))

 async function open(source,file,adding=false){
 const turn=++token
 try{
 title.textContent='Looking for the sheet'
 const mm=file?zoomFromPhoto(await file.slice(0,262144).arrayBuffer()):null
 const img=new Image()
 img.src=source
 await img.decode()
 if(turn!==token||!tool.isConnected)return
 const k=Math.min(1,2400/Math.max(img.naturalWidth,img.naturalHeight))
 if(Math.min(img.naturalWidth,img.naturalHeight)<200)throw Error('small')
 W=canvas.width=Math.round(img.naturalWidth*k);H=canvas.height=Math.round(img.naturalHeight*k)
 photo=canvas.getContext('2d',{willReadFrequently:true})
 photo.drawImage(img,0,0,W,H)
 focal=focalPixels(mm||26,W,H);spread=mm?.08:.2
 if(!adding){kept=[null,null,null];skipped.clear();axis=axes[0]}
 lines={};sheet=snapped=null
 show('find')
 if(!calm.matches)frame.classList.add('looking')
 // Let the picture appear before the heavy part.
 await new Promise(r=>requestAnimationFrame(()=>setTimeout(r,60)))
 if(turn!==token||!tool.isConnected)return
 const data=photo.getImageData(0,0,W,H).data
 plain=grey(data,W,H)
 patches=findSheets(data,W,H,focal)
 const found=patches[0]
 frame.classList.remove('looking')
 const s=Math.min(W,H)*.09
 sheet=found||[[W/2-s*.71,H/2-s],[W/2+s*.71,H/2-s],[W/2+s*.71,H/2+s],[W/2-s*.71,H/2+s]]
 tighten()
 tool.dataset.found=found?'yes':'no'
 show('sheet')
 }catch{
 if(turn!==token)return
 frame.classList.remove('looking')
 show(adding?'more':'intro')
 const p=$(adding?'.photoMore .keep':'.keep');p.textContent='That picture would not open. Try a JPG or PNG photo.';p.classList.add('bad')
 }finally{if(file)URL.revokeObjectURL(source)}
 }
 // Picked the wrong thing? Tapping the sheet moves the pins there.
 over.addEventListener('click',e=>{
 if(stage!=='sheet')return
 const box=frame.getBoundingClientRect(),x=(e.clientX-box.left)/box.width*W,y=(e.clientY-box.top)/box.height*H
 const inside=c=>c.every((p,i)=>{const q=c[(i+1)%4];return (q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0])>=0})
 const size=Math.min(W,H)*.06
 sheet=(patches.find(inside)||[[x-size*.71,y-size],[x+size*.71,y-size],[x+size*.71,y+size],[x-size*.71,y+size]]).map(p=>p.slice())
 tool.dataset.found=patches.some(inside)?'yes':'no'
 tighten();render()
 })
 // Move the four pins onto the paper's real edges when they are clear enough.
 function tighten(){
 snapped=snap(plain,sheet)
 if(snapped)sheet=snapped.corners
 fit=readSheet(sheet.map(centred),focal,spread)
 }
 const tapeEnds=a=>lines[a]??=a===2?[[W*.5,H*.2],[W*.5,H*.8]]:[[W*.2,H*(a===1?.7:.5)],[W*.8,H*(a===1?.7:.5)]]
 function read(){
 if(!fit)return null
 const [p,q]=tapeEnds(axis).map(centred),cm=span(fit,p,q)
 if(!Number.isFinite(cm)||cm<1||cm>1500)return null
 const plus=giveOrTake(sheet.map(centred),p,q,focal,spread,(snapped?.35+(1-snapped.sure)*2.5:3.6)*W/1600,1.6*W/1600)
 return {cm,plus,sure:plus<Math.max(4,cm*.06)}
 }

 function render(){
 if(stage==='intro'||stage==='more')return
 pins.replaceChildren()
 if(stage==='find'){title.textContent='Looking for the sheet';note.textContent='';buttons.replaceChildren();draw();return}
 const list=stage==='sheet'?sheet:tapeEnds(axis)
 list.forEach((p,i)=>{
 const pin=document.createElement('button')
 pin.type='button';pin.className='pin '+stage
 pin.setAttribute('aria-label',stage==='sheet'?'Corner '+(i+1)+' of the sheet':(i?'End':'Start')+' of the tape')
 pin.onpointerdown=e=>grab(e,pin,list,i)
 pin.onkeydown=e=>{
 const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
 if(!step)return
 e.preventDefault()
 const k=e.shiftKey?12:1
 list[i]=[clamp(p[0]+step[0]*k,0,W-1),clamp(p[1]+step[1]*k,0,H-1)];p=list[i]
 changed();draw()
 }
 pins.append(pin)
 })
 tabs.replaceChildren(...axes.map(a=>{
 const b=document.createElement('button')
 b.type='button';b.textContent=names[a]+(kept[a]?' '+lengthText(kept[a]):'')
 b.setAttribute('aria-pressed',String(a===axis));b.classList.toggle('kept',!!kept[a])
 b.onclick=()=>{axis=a;skipped.delete(a);render()}
 return b
 }))
 $('.axisHelp').hidden=stage!=='line';$('.axisHelp').textContent=guide[axis][0]+(kept.some(Boolean)&&!kept[axis]?' Can’t see it here? '+guide[axis][1]:'')
 buttons.replaceChildren()
 if(stage==='sheet'){
 button('Next',()=>show('line'),true)
 }else{
 button('Use as '+names[axis].toLowerCase(),keep,true)
 if(axes.length>1&&kept.some(Boolean))button('Add a photo',()=>show('more'))
 if(axes.length>1)button(kept[axis]?'Done':'Skip '+names[axis].toLowerCase(),()=>{if(kept[axis])return finish();skipped.add(axis);onward()})
 }
 draw();changed()
 }
 function changed(){
 if(stage==='sheet'){
 const good=tool.dataset.found==='yes'
 title.textContent=good?'Is this the sheet?':'Show us the sheet'
 note.textContent=good?'If not, tap the sheet in the picture.':'Tap it, then drag the four pins onto its corners.'
 buttons.querySelector('.main').disabled=!fit
 return
 }
 const r=read()
 title.textContent=!r?'Too far out':r.sure?lengthText(Math.round(r.cm)):'About '+lengthText(Math.round(r.cm))
 note.textContent=!r?'Keep both ends on the same flat side as the sheet.':r.sure?'Give or take '+lengthText(Math.max(1,Math.round(r.plus)))+'. Drag the ends to the edges.':'Not sure enough. Check the sheet’s corners, or use a photo taken closer.'
 $('.reading').classList.toggle('unsure',!!r&&!r.sure)
 buttons.querySelector('.main').disabled=!r
 }
 function draw(){
 if(!W||stage==='intro'||stage==='more')return
 over.setAttribute('viewBox','0 0 '+W+' '+H)
 const px=W/Math.max(1,frame.clientWidth)
 let art=''
 if(sheet&&stage!=='find')art+='<path class="sheetLine" pathLength="1" vector-effect="non-scaling-stroke" d="M'+sheet.map(p=>p.map(v=>v.toFixed(1)).join(' ')).join('L')+'Z"/>'
 if(stage==='line'){
 const [p,q]=tapeEnds(axis)
 art+='<path class="tapeLine" vector-effect="non-scaling-stroke" d="M'+p+'L'+q+'"/>'
 // Marks every 10 cm, drawn in the photo's own perspective.
 if(fit){
 const a=fit.at(centred(p)),b=fit.at(centred(q)),cm=Math.hypot(b[0]-a[0],b[1]-a[1])
 if(a[2]>0&&b[2]>0&&cm<1500){
 const u=[(b[0]-a[0])/cm,(b[1]-a[1])/cm],every=cm>400?50:10
 for(let k=0;k<=cm;k+=every){
 const at=[a[0]+u[0]*k,a[1]+u[1]*k],tall=k%100===0?5:k%50===0?3.6:2.1
 const m=fit.to([at[0]-u[1]*tall,at[1]+u[0]*tall]),n=fit.to([at[0]+u[1]*tall,at[1]-u[0]*tall])
 if(m[2]>0&&n[2]>0)art+='<path class="mark'+(k%50?'':' long')+'" vector-effect="non-scaling-stroke" d="M'+(m[0]+W/2).toFixed(1)+' '+(m[1]+H/2).toFixed(1)+'L'+(n[0]+W/2).toFixed(1)+' '+(n[1]+H/2).toFixed(1)+'"/>'
 }
 }
 }
 }
 over.innerHTML=art
 const list=stage==='sheet'?sheet:stage==='line'?tapeEnds(axis):[]
 ;[...pins.children].forEach((pin,i)=>{if(list[i]){pin.style.left=list[i][0]/px+'px';pin.style.top=list[i][1]/px+'px'}})
 }
 function grab(e,pin,list,i){
 if(!e.isPrimary)return
 // A small sheet puts the pins on top of each other, so take the nearest one.
 const near=[...pins.children].map((el,j)=>{const r=el.getBoundingClientRect();return [Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY),el,j]}).sort((a,b)=>a[0]-b[0])[0]
 pin=near[1];i=near[2];list=stage==='sheet'?sheet:tapeEnds(axis)
 e.preventDefault();pin.focus({preventScroll:true});pin.setPointerCapture(e.pointerId);pin.classList.add('held')
 let last=[e.clientX,e.clientY],when=e.timeStamp
 const px=W/frame.clientWidth
 look(list[i],e)
 pin.onpointermove=m=>{
 const dx=m.clientX-last[0],dy=m.clientY-last[1],ms=Math.max(1,m.timeStamp-when)
 // Slow fingers get fine control.
 const gain=clamp(.22+Math.hypot(dx,dy)/ms*2.2,.22,1)
 last=[m.clientX,m.clientY];when=m.timeStamp
 list[i]=[clamp(list[i][0]+dx*px*gain,0,W-1),clamp(list[i][1]+dy*px*gain,0,H-1)]
 if(stage==='sheet')fit=readSheet(sheet.map(centred),focal,spread)
 draw();changed();look(list[i],m)
 }
 pin.onlostpointercapture=()=>{
 pin.onpointermove=pin.onlostpointercapture=null
 pin.classList.remove('held');loupe.hidden=true
 if(stage==='sheet'){
 const before=sheet.map(p=>p.slice())
 tighten()
 // Keep the person's choice when the snap jumps somewhere else.
 if(sheet.some((p,j)=>Math.hypot(p[0]-before[j][0],p[1]-before[j][1])>W*.03)){sheet=before;snapped=null;fit=readSheet(sheet.map(centred),focal,spread)}
 tool.dataset.found='yes'
 }
 draw();changed()
 }
 }
 function look([x,y],e){
 loupe.hidden=false
 const box=$('.photoWork').getBoundingClientRect(),right=e.clientX<box.left+box.width/2
 loupe.classList.toggle('right',right)
 const c=loupe.getContext('2d'),size=264,zoom=2.3
 c.fillStyle='#10211d';c.fillRect(0,0,size,size)
 c.imageSmoothingEnabled=false
 c.drawImage(canvas,x-size/zoom/2,y-size/zoom/2,size/zoom,size/zoom,0,0,size,size)
 for(const [w,s] of [[7,'#10211d'],[3,'#fff']]){
 c.lineWidth=w;c.strokeStyle=s;c.beginPath()
 for(const [a,b,p,q] of [[132,62,132,118],[132,146,132,202],[62,132,118,132],[146,132,202,132]]){c.moveTo(a,b);c.lineTo(p,q)}
 c.stroke()
 }
 }
 function keep(){
 const r=read()
 if(!r)return
 kept[axis]=inside?Math.floor(r.cm):Math.ceil(r.cm)
 onward()
 }
 function onward(){
 const next=axes.find(a=>!kept[a]&&!skipped.has(a))
 if(next===undefined)return finish()
 axis=next;render()
 }
 function finish(){tool.close();if(kept.some(Boolean))done(kept)}

 for(const input of tool.querySelectorAll('input[type=file]'))input.onchange=()=>{
 const file=input.files[0]
 if(file)open(URL.createObjectURL(file),file,stage==='more')
 input.value=''
 }
 tool.onclick=e=>{
 const act=e.target.closest('[data-p]')?.dataset.p
 if(act==='close')tool.close()
 if(act==='sample')open(sampleURL)
 if(act==='back')show(stage==='more'?'line':stage==='line'?'sheet':kept.some(Boolean)?'more':'intro')
 }
 tool.onclose=()=>{token++;fitter.disconnect();tool.remove()}
 if(what)$('h2').textContent='Put an A4 sheet on '+what+' and take one photo'
 tool.showModal()
 return tool
}

// Adds the photo button to every form that asks for a width, depth and height.
export function setupPhoto(dialog,setDimension){
 const button=dialog.querySelector('[data-a=photoMeasure]')
 if(!button)return
 const fields=[...dialog.querySelectorAll('[name=d]')],inside=!!dialog.querySelector('[name=type]')
 button.onclick=()=>photoMeasure({inside,axes:button.dataset.axes?button.dataset.axes.split(',').map(Number):[0,1,2],what:button.dataset.what||'',done(sizes){
 sizes.forEach((cm,i)=>{
 if(!cm||!fields[i])return
 setDimension(fields[i],cm)
 if(!calm.matches)fields[i].animate([{boxShadow:'0 0 0 0 var(--brand)'},{boxShadow:'0 0 0 5px transparent'}],{duration:700,easing:'ease-out'})
 })
 }})
}
