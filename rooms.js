import {arrange,catalog,modes,entrance,clear,bounds,access} from './layout.js'
import {studio,palettes} from './studio.js'
const styles=['Oak','Cloud','Slatted','Canopy']
function item(kind,id){
 const [name,...size]=catalog[kind]
 return {kind,id,name,size:size.slice(0,3),style:0}
}
function sample(){
 return {name:'My bedroom',size:[430,370,270],theme:0,mode:0,door:85,right:false,
 items:['bed','desk','chair','nightstand','plant'].map(item)}
}
export function rooms({$,icons,icon,modal,dialog,nameField,dims,esc,notify,stop}){
 const B=(action,i,label='',cls='',title=label||action)=>'<button type="button" data-room="'+action+'" class="'+cls+'" aria-label="'+esc(title)+'">'+(i?icon(i):'')+label+'</button>'
 document.body.insertAdjacentHTML('afterbegin',`
 <header id="roomNav"><nav><strong><b>${icon('box')}</b>Spaced<span>.</span></strong><div></div>${B('pack','boxes','Packing')}${B('library','folder-open','Rooms')}${B('tips','circle-help','','','Room help')}</nav></header>
 <main id="room">
 <section id="rtitle"><div><h1></h1>${B('size','pencil','','','Edit room')}</div><div>${B('back','rotate-ccw','','','Undo change')}${B('saveRoom','save','Save','dark')}</div></section>
 <div class="rgrid">
 <article id="board">
 <section id="viewport"><div id="model"></div><div id="blue" hidden></div>
 <div class="rtools"><div>${B('orbit','box','3D')}${B('floor','grid-2x2','Floor plan')}</div><div>${B('night','moon','','','Day or night')}${B('capture','camera','','','Save picture')}${B('resetCam','rotate-ccw','','','Reset camera')}</div></div>
 <div id="rhint"></div></section>
 <div id="variants"></div><div id="report"></div>
 </article>
 <aside id="panel"><article>
 <div class="row"><h3>Room size</h3>${B('size','pencil','Edit','text')}</div>
 <div id="meters"></div>
 <div class="row" id="radd">${B('catalog','plus','Furniture','dark')}${B('scan','scan-line','Measure','primary')}</div>
 </article>
 <article id="finish"><div class="row"><h3>Room style</h3><span id="paletteName"></span></div><div id="themes"></div><div id="bedStyles"></div>${B('rug','grid-2x2','Add a rug','text')}</article>
 <article><div class="row"><h3 id="nitems"></h3>${B('empty','plus','New room','text')}</div><div id="rlist"></div></article>
 </aside></div></main>`)
 let room=sample(),list=[],history=[],flat=false,engine,saved=[],started=false
 try{const s=JSON.parse(localStorage.spacedRooms||'[]');if(Array.isArray(s))saved=s}catch{}
 const R=a=>document.querySelector('[data-room="'+a+'"]')
 function switchMode(pack){
 stop()
 $('#packing').hidden=$('#packingNav').hidden=!pack
 $('#room').hidden=$('#roomNav').hidden=pack
 document.body.classList.toggle('roomMode',!pack)
 if(pack)$('#visual').classList.remove('full')
 if(!pack&&!started){
 started=true
 try{engine=studio($('#model'),id=>edit(id))}catch{flat=true;R('orbit').disabled=true}
 render()
 }
 window.scrollTo(0,0)
 }
 function change(fn,solve=false){
 history.push(structuredClone(room));if(history.length>25)history.shift()
 fn();if(solve)delete room.manual
 render()
 }
 function render(){

 list=room.manual||arrange(room,room.mode)
 $('#rtitle h1').textContent=room.name
 R('back').disabled=!history.length
 $('#meters').innerHTML=icon('house')+room.size.join(' × ')+' cm'
 $('#paletteName').textContent=palettes[room.theme][0]
 $('#themes').innerHTML=palettes.map(([name,a,b,c],i)=>'<button type="button" aria-label="'+name+'" title="'+name+'" data-room="theme'+i+'" aria-pressed="'+(room.theme===i)+'" style="background:linear-gradient(115deg,'+a+' 44%,'+b+' 44% 73%,'+c+' 73%)">'+(room.theme===i?icon('check'):'')+'</button>').join('')
 const bed=room.items.find(t=>t.kind==='bed')
 $('#bedStyles').innerHTML=bed?'<small>Bed frame · '+esc(bed.name)+'</small><div>'+styles.map((s,i)=>B('style'+i,'',s,bed.style===i?'chosen':'')).join('')+'</div>':''
 $('#nitems').textContent='Furniture · '+room.items.length
 $('#rlist').innerHTML=room.items.map(t=>B('edit'+t.id,catalog[t.kind][4],'<span>'+esc(t.name)+'<small>'+t.size.join(' × ')+' cm</small></span>'+(list.some(b=>b.id===t.id)?icon('pencil'):'<em class="warn">Unplaced</em>'),'ritem',t.name)).join('')||'<p>Add a bed, table or chair to try a layout.</p>'
 $('#variants').innerHTML=modes.map((name,i)=>B('layout'+i,['maximize-2','sun','bed-double'][i],name,!room.manual&&room.mode===i?'chosen':'')).join('')
 const [w,d]=room.size,free=(w*d-list.reduce((s,b)=>s+b.w*b.d,0))/10000
 const issues=access(room,list).map(b=>room.items.find(t=>t.id===b.id).name)
 const missing=room.items.filter(t=>!list.some(b=>b.id===t.id))
 $('#report').innerHTML='<div><strong>'+list.length+'/'+room.items.length+'</strong> placed &nbsp; · &nbsp; <strong>'+free.toFixed(1)+' m²</strong> free'+(room.manual?' · Manual':'')+'</div>'+
 (missing.length?'<small class="warn">No position found for '+missing.map(t=>esc(t.name)).join(', ')+'. Check dimensions or try a different layout.</small>':'')+
 (issues.length?'<small>Less than 50 cm of clearance near '+issues.map(esc).join(', ')+'.</small>':'')
 $('#model').hidden=flat;$('#blue').hidden=!flat
 R('orbit').classList.toggle('chosen',!flat);R('floor').classList.toggle('chosen',flat)
 $('#viewport').classList.toggle('night',!!room.night&&!flat)
 R('rug').innerHTML=icon('grid-2x2')+(room.rug?'Remove rug':'Add a rug')
 R('rug').ariaLabel=room.rug?'Remove rug':'Add a rug'
 R('night').innerHTML=icon(room.night?'sun':'moon')
 R('capture').parentNode.hidden=flat
 $('#rhint').textContent=flat?'Drag to move · Tap to turn · Stripe marks front':'Drag to orbit · Pinch to zoom · Tap to edit'
 if(flat)floor();else engine.show(room,list)
 icons()
 }
 function floor(){
 const [W,D]=room.size,e=entrance(room),svg=$('#blue')
 const shapes=list.map(b=>{
 const t=room.items.find(t=>t.id===b.id)
 const f=Math.min(b.w/Math.max(3,t.name.length*.62),b.d*.3,16)
 return '<g data-move="'+b.id+'"><rect width="'+b.w+'" height="'+b.d+'" fill="'+(t.color||palettes[room.theme][1])+'" stroke="white" stroke-width="2" rx="4"/><path d="M'+(-Math.min(b.w,b.d)*.23)+' 0h'+Math.min(b.w,b.d)*.46+'" transform="translate('+b.w/2+' '+b.d/2+') rotate('+(-90*b.r)+') translate(0 '+((b.r%2?b.w:b.d)/2-4)+')" stroke="#193840" stroke-width="4"/><text x="'+b.w/2+'" y="'+b.d/2+'" font-size="'+f+'" text-anchor="middle" dominant-baseline="central">'+esc(t.name)+'</text></g>'
 }).join('')
 svg.innerHTML=`<svg viewBox="-6 -6 ${W+12} ${D+12}"><rect width="${W}" height="${D}" fill="#fffaf2" stroke="#253d43" stroke-width="4"/><path d="M${W*.575} 0h${W*.33}" stroke="#54c7eb" stroke-width="7"/>${e.w?'<rect x="'+e.x+'" y="'+e.z+'" width="'+e.w+'" height="'+e.d+'" fill="#fae0c8"/><text x="'+(e.x+e.w/2)+'" y="'+(e.z+e.d/2)+'" text-anchor="middle" font-size="'+e.w*.18+'">Entry</text>':''}${shapes}</svg>`
 const coord=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.firstChild.getScreenCTM().inverse())
 svg.querySelectorAll('g').forEach(g=>{
 const b=list.find(t=>t.id===+g.dataset.move)
 const draw=t=>g.setAttribute('transform','translate('+t.x+' '+t.z+')')
 draw(b)
 g.onpointerdown=e=>{
 const p=coord(e);let dest=b
 g.setPointerCapture(e.pointerId)
 g.onpointermove=e=>{
 const q=coord(e)
 dest={...b,x:Math.round(b.x+q.x-p.x),z:Math.round(b.z+q.y-p.y)}
 draw(dest);g.style.opacity=clear(room,dest,list)?1:.4
 }
 g.onpointercancel=floor
 g.onpointerup=ev=>{
 if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<5){
 const t=room.items.find(t=>t.id===b.id)
 dest={...b,...bounds(t,Math.max(0,Math.min(W-b.d,b.x)),Math.max(0,Math.min(D-b.w,b.z)),(b.r+1)%4)}
 }
 if(!clear(room,dest,list)){notify('Blocked by a wall, entry or another piece');floor();return}
 change(()=>room.manual=list.map(t=>t.id===b.id?dest:t))
 }
 }
 })
 }
 function size(newRoom=false){
 const r=newRoom?{...sample(),name:'',items:[]}:room
 modal(newRoom?'New room':'Room dimensions',nameField(r.name)+'<input type="hidden" name="type" value="room">'+dims(r.size)+
 '<label>Entry clearance (cm) · 0 for none<input name="door" type="number" min="0" max="1500" required value="'+r.door+'"></label><label><input type="checkbox" name="right" '+(r.right?'checked':'')+'> Entry on the right of the front wall</label><p>Use inside dimensions. The window is fixed on the back wall. Changing dimensions rearranges furniture.</p>',f=>{
 const size=f.getAll('d').map(Number),door=+f.get('door')
 if(door>Math.min(size[0],size[1])){notify('Reduce entry clearance to fit the room');return false}
 change(()=>room={...r,size,door,name:f.get('name').trim(),right:f.has('right')},true)
 },newRoom?'Create room':'Update room')
 }
 function choose(scan=false){
 modal(scan?'Measure in AR':'Add furniture',(scan?'<p>Choose what to measure. Mark corners on a supported phone or type dimensions in cm.</p>'+B('size','house','Room dimensions','light'):'')+'<div class="catalog">'+Object.entries(catalog).map(([k,[name,,,,i]])=>B('add-'+k,i,name,'light')).join('')+'</div>')
 }
 function edit(id,kind){
 const orig=room.items.find(t=>t.id===id)
 if(!orig&&room.items.length>=16)return notify('Up to 16 pieces per room')
 const t=orig||item(kind,Date.now())
 modal(orig?'Edit furniture':'Add '+t.name.toLowerCase(),nameField(t.name)+dims(t.size)+(t.kind==='bed'?'<label>Bed frame<select name="style">'+styles.map((v,i)=>'<option value="'+i+'" '+(t.style===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+
 '<label>Finish<select name="color"><option value="">Match room</option>'+palettes.map(([name,c])=>'<option value="'+c+'" '+(t.color===c?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
 (orig?'<div class="row">'+B('deletePiece','trash-2','Remove','warn')+B('copyPiece','plus','Duplicate','light')+'</div>':'')+'<small>New pieces and dimension changes rearrange the room.</small>',f=>{
 const next={...t,size:f.getAll('d').map(Number),name:f.get('name').trim(),style:+f.get('style'),color:f.get('color')}
 change(()=>{if(orig)Object.assign(orig,next);else room.items.push(next)},!orig||String(t.size)!==String(next.size))
 },orig?'Apply changes':'Place in room')
 if(orig){
 R('deletePiece').onclick=()=>{dialog.close();change(()=>room.items=room.items.filter(x=>x!==t),true)}
 R('copyPiece').onclick=()=>{if(room.items.length>=16)return notify('Up to 16 pieces');dialog.close();change(()=>room.items.push({...t,id:Date.now()}),true)}
 }
 }
 function saveRoom(){
 try{
 const copy=[structuredClone(room),...saved.filter(r=>r.name!==room.name)]
 localStorage.spacedRooms=JSON.stringify(copy);saved=copy;notify('Room saved in this browser')
 }catch{notify('Browser storage unavailable')}
 }
 // Some touch browsers suppress the synthetic click following a floor drag.
 let touchSave=-Infinity,press
 const saveButton=R('saveRoom')
 saveButton.onpointerdown=e=>{press=e}
 saveButton.onpointercancel=()=>{press=null}
 saveButton.onpointerup=e=>{
 if(e.pointerType!=='touch'||press?.pointerId!==e.pointerId)return
 if(Math.hypot(press.clientX-e.clientX,press.clientY-e.clientY)>9)return
 touchSave=performance.now();saveRoom();press=null
 }
 document.addEventListener('click',e=>{
 const a=e.target.closest('[data-room]')?.dataset.room
 if(!a)return
 const n=Number(a.match(/\d+$/)?.[0])
 if(a.startsWith('add-'))return edit(null,a.slice(4))
 if(a.startsWith('edit'))return edit(n)
 if(a.startsWith('theme'))return change(()=>room.theme=n)
 if(a.startsWith('style'))return change(()=>room.items.find(t=>t.kind==='bed').style=n)
 if(a.startsWith('layout'))return change(()=>room.mode=n,true)
 if(a.startsWith('loadRoom')){dialog.close();return change(()=>room=structuredClone(saved[n]))}
 switch(a){
 case 'home':case 'pack':location.hash=a==='pack'?'packing':'rooms';switchMode(a==='pack');break
 case 'tips':modal('Room planner','<p>Set the usable size and entry square, then add furniture. On compatible phones, Measure can capture dimensions with AR.</p><p>Compare three suggested layouts. Open floor favours edges. Window desk favours the back window. Bed access favours space on both sides.</p><p>Use Floor plan to drag or tap to rotate. Choose a suggestion to reset manual moves. Undo restores the last change.</p><p>Rectangular estimates only. The 50 cm check is a design hint. Check actual doors, paths and obstructions. Walls are cut away and accessories are illustrative.</p>');break
 case 'size':size();break
 case 'empty':size(true);break
 case 'scan':choose(true);break
 case 'catalog':choose();break
 case 'back':if(history.length){room=history.pop();render()}break
 case 'orbit':case 'floor':flat=a==='floor';render();break
 case 'night':change(()=>room.night=!room.night);break
 case 'rug':change(()=>room.rug=!room.rug);break
 case 'capture':{
 const url=engine.snapshot()
 modal('Room picture','<img width="100%" alt="Current room view" src="'+url+'"><a class="downloadRoom" download="Spaced-room.png" href="'+url+'">Download PNG</a>')
 break
 }
 case 'resetCam':engine?.reset();break
 case 'saveRoom':if(!e.detail||performance.now()-touchSave>600)saveRoom();break
 case 'library':modal('My rooms','<p>Saved in this browser. Saving the same name replaces that room.</p>'+B('empty','plus','New room','dark')+saved.map((r,i)=>B('loadRoom'+i,'house',esc(r.name),'light',r.name)).join('')+B('sample','bed-double','Example bedroom','light'));break
 case 'sample':dialog.close();change(()=>room=sample());break
 }
 })
 window.addEventListener('hashchange',()=>switchMode(location.hash==='#packing'))
 switchMode(location.hash==='#packing')
}
