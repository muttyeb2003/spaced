import {lengthField,areaText,lengthText,dimensions,cmValue,imperial} from './units.js'
import {checkmark,floatingTools} from './interactions.js'
import {mark,roll,celebrate} from './motion.js'
import {connect} from './connect.js'
import {photo} from './photo.js'
import {workspace} from './workspace.js'
import {finishesPanel} from './finishes.js'
import {homeEditor} from './house.js'
import {preferences,budget} from './lifestyle.js'
import {doorEditor,doorTransform,finishes} from './doors.js'
import {planSVG} from './plan-view.js'
import {turningSpace,catalog,modes,placements,workingZone,conflict,clear,bounds,access} from './layout.js'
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
 <header id="roomNav"><nav>${B('returnHouse','arrow-left','Back','houseBack','Back to house')}<strong><b>${mark}</b>Spaced</strong><div></div>${B('pack','boxes','Packing')}${B('library','folder-open','Projects')}${B('settings','settings','','','Settings')}</nav></header>
 <main id="room">
 <button hidden id="sessionStatus" class="primary"></button><div id="eyebrow"></div><section id="rtitle"><div><h1></h1>${B('size','pencil','','','Edit room')}</div><div>${B('back','rotate-ccw','','','Undo change')}${B('saveRoom','save','<span>Save</span>','dark','Save')}</div></section>
 <section id="areaReadout"><div><strong id="roomArea"></strong> m²</div><span id="planDimensions"></span><small id="freeArea"></small></section><div id="studioTabs">${B('ideas','layers','Templates')}${B('surfaces','palette','Finishes')}${B('compare','grid-2x2','Compare')}${B('shareRoom','share-2','Share')}</div>
 <div id="workbench">${B('housePlan','house','House')}${B('walk','move-3d','Walkthrough')}${B('lighting','sun','Lighting')}${B('prices','wallet','Budget')}${B('arView','scan','AR view')}</div>
 <div class="rgrid">
 <article id="board">
 <section id="viewport"><div id="model"></div><div id="blue" hidden></div>
 <div class="rtools"><div>${B('orbit','box','3D')}${B('floor','grid-2x2','Floor plan')}</div><div>${B('night','moon','','','Room lighting · day or night')}${B('capture','camera','','','Save picture')}${B('resetCam','rotate-ccw','','','Reset camera')}</div><div id="mapTools">${B('circle','circle-dashed','','','Turning space')}${B('snap','','Snap 5 cm')}${B('exportPlan','save','','','Download floor plan')}</div></div>
 <div id="rhint"></div></section>
 <section id="samples"><div><small>Flooring</small><strong id="floorName"></strong></div><div id="woods"></div></section><div id="doorsBar">${B('doors','door-closed','Door')}${B('toggleDoor','','Open door')}</div><div id="quickAdd" hidden>${B("quickPiece","plus","Furniture","dark")}${B("quickScan","scan-line","Scan & measure","primary")}</div><div id="mapActions"><strong id="mapSelection"></strong><div>${B('rotateMap','rotate-ccw','Turn')}${B('position','move-3d','Position')}${B('editMap','pencil','Edit')}</div></div><div id="variants"></div><div id="report"></div>
 </article>
 <aside id="panel"><article>
 <div class="row"><h3>Room size</h3>${B('size','pencil','Edit','text')}</div>
 <div id="meters"></div>
 <div class="row" id="radd">${B('catalog','plus','Furniture','dark')}${B('scan','scan-line','Measure','primary')}</div>
 </article>
 <article id="finish"><button type="button" class="inspectorToggle" aria-expanded="false" aria-controls="styleOptions">${icon('palette')}Room style<span id="paletteName"></span>${icon('chevron-down')}</button><div id="styleOptions" hidden><div id="themes"></div><div id="bedStyles"></div>${B('rug','grid-2x2','Add a rug','text')}</div></article>
 <article><button type="button" class="inspectorToggle" aria-expanded="false" aria-controls="pieceOptions">${icon('armchair')}<span id="nitems"></span>${icon('chevron-down')}</button><div id="pieceOptions" hidden><div class="row">${B('empty','plus','New room','text')}</div><div id="rlist"></div></div></article>
 </aside></div></main>`)
 let circle=false,room=sample(),list=[],history=[],flat=location.hash==='#floor'||(location.hash!=='#3d'&&!matchMedia('(max-width:860px)').matches),selected=null,snap=true,engine,saved=[],started=false
 try{const s=JSON.parse(localStorage.spacedRooms||'[]');if(Array.isArray(s))saved=s}catch{}
 const R=a=>document.querySelector('[data-room="'+a+'"]')
 const home=homeEditor({$,icons,esc,dialog,modal,notify,icon,openRoom:(q,fly=false)=>{flat=!fly||!engine;history=[];selected=null;room=q;if(fly)engine?.reset();render(fly);scrollTo(0,0)}})
 const hub=workspace({modal,dialog,esc,notify,icons,B,item,get:()=>room,change,getSaved:()=>saved,setSaved:s=>{try{localStorage.spacedRooms=JSON.stringify(s);saved=s;return true}catch{notify('Could not save to this browser')}},load:q=>{home.detach();selected=null;change(()=>room=q);scrollTo(0,0)}})
 const sync=connect({get:()=>room,apply:q=>{home.detach();selected=null;history=[];room=q;render()},modal,dialog,notify})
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
 const previousRoute=home.evaluate(room)
 history.push(structuredClone(room));if(history.length>25)history.shift()
 fn();if(solve)delete room.manual
 if(previousRoute?.locked&&previousRoute.points&&!home.evaluate(room)?.points){
 room=history.pop();render();notify('Move cancelled to keep the bathroom route clear');return false
 }
 try{localStorage.spacedDraft=JSON.stringify(room)}catch{}
 render();return true
 }
 let doorFrame,doorProgress=0
 function doorLabels(){
 R('toggleDoor').disabled=!room.door
 R('toggleDoor').textContent=room.open?'Close door':'Open door'
 R('toggleDoor').ariaLabel=R('toggleDoor').textContent
 R('doors').innerHTML=icon('door-closed')+(room.door?(finishes[room.finish||0]+' · '+lengthText(room.door)):'Add door')
 }
 document.addEventListener('unitschange',()=>{if(started)render()})
 function render(entering=false){
 cancelAnimationFrame(doorFrame);doorProgress=+!!room.open;doorLabels()

 list=placements(room)
 if(room.manual&&room.manual!==list){
 room.manual=list
 notify('Adjusted the layout for opening and pull-out space. Check the placed items.')
 }
 $('#rtitle h1').textContent=room.name
 const floors=['Natural oak','Walnut','Porcelain','Smoked oak']
 $('#planDimensions').textContent=dimensions(room.size.slice(0,2))
 $('#floorName').textContent=floors[room.floor||0]
 $('#woods').innerHTML=floors.map((label,i)=>'<button type="button" data-room="wood'+i+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+((room.floor||0)===i)+'"><span></span></button>').join('')
 $('#eyebrow').textContent='Room studio   /   '+(room.size[0]*room.size[1]/10000).toFixed(1)+' m²   /   '+room.items.length+' pieces'
 R('housePlan').innerHTML=icon('house')+(home.isEditing()?'Back to house':'House')
 R('walk').disabled=!engine
 R('arView').disabled=!engine
 R('back').disabled=!history.length
 $('#meters').innerHTML=icon('house')+dimensions(room.size)
 $('#paletteName').textContent=palettes[room.theme][0]
 $('#themes').innerHTML=palettes.map(([name,a,b,c],i)=>'<button type="button" aria-label="'+name+'" title="'+name+'" data-room="theme'+i+'" aria-pressed="'+(room.theme===i)+'" style="background:linear-gradient(115deg,'+a+' 44%,'+b+' 44% 73%,'+c+' 73%)">'+(room.theme===i?icon('check'):'')+'</button>').join('')
 const bed=room.items.find(t=>t.kind==='bed')
 $('#bedStyles').innerHTML=bed?'<small>Bed frame · '+esc(bed.name)+'</small><div>'+styles.map((s,i)=>B('style'+i,'',s,bed.style===i?'chosen':'')).join('')+'</div>':''
 $('#nitems').textContent='Furniture · '+room.items.length
 $('#rlist').innerHTML=room.items.map(t=>B('edit'+t.id,catalog[t.kind][4],'<span>'+esc(t.name)+'<small>'+dimensions(t.size)+'</small></span>'+(list.some(b=>b.id===t.id)?icon('pencil'):'<em class="warn">Unplaced</em>'),'ritem',t.name)).join('')||'<p>Add a bed, table or chair to try a layout.</p>'
 $('#variants').innerHTML=modes.map((name,i)=>B('layout'+i,['maximize-2','sun','bed-double'][i],name,!room.manual&&room.mode===i?'chosen':'')).join('')
 const [w,d]=room.size,free=(w*d-list.reduce((s,b)=>s+b.w*b.d,0))/10000
 roll($('#roomArea'),areaText(w*d/10000).split(' ')[0])
 $('#roomArea').nextSibling.textContent=imperial()?' ft²':' m²'
 $('#freeArea').textContent=areaText(free)+' free'
 const issues=access(room,list).map(b=>room.items.find(t=>t.id===b.id).name)
 const path=home.evaluate(room)
 const missing=room.items.filter(t=>!list.some(b=>b.id===t.id))
 $('#report').innerHTML='<div><strong>'+list.length+'/'+room.items.length+'</strong> placed &nbsp; · &nbsp; <strong>'+free.toFixed(1)+' m²</strong> free'+(room.manual?' · Manual':'')+'</div>'+
 (missing.length?'<small class="warn">No position found for '+missing.map(t=>esc(t.name)).join(', ')+'. Check dimensions or try a different layout.</small>':'')+
 (issues.length?'<small>Less than '+lengthText(50)+' of clearance near '+issues.map(esc).join(', ')+'.</small>':'')
 if(path)$('#report').insertAdjacentHTML('afterbegin','<small class="'+(path.points?'pathGood':'warn')+'">'+(path.points?'Bathroom route · '+lengthText(path.length)+' · '+lengthText(path.width)+' wide'+(path.locked?' · Protected':''):path.message)+'</small>')
 $('#doorsBar').hidden=!!path&&flat
 $('#model').hidden=flat;$('#blue').hidden=!flat
 R('orbit').classList.toggle('chosen',!flat);R('floor').classList.toggle('chosen',flat)
 $('#viewport').classList.toggle('night',!!room.night&&!flat)
 R('rug').innerHTML=icon('grid-2x2')+(room.rug?'Remove rug':'Add a rug')
 R('rug').ariaLabel=room.rug?'Remove rug':'Add a rug'
 R('night').innerHTML=icon(room.night?'sun':'moon')
 R('capture').parentNode.hidden=flat
 $('#samples').hidden=flat;$('#quickAdd').hidden=false;$('#mapTools').hidden=$('#mapActions').hidden=!flat
 $('#viewport').classList.toggle('mapOn',flat)
 R('snap').classList.toggle('chosen',snap)
 R('snap').textContent=snap?'Snap '+lengthText(5):'Free '+lengthText(1)
 $('#rhint').textContent=flat?'Drag to move · Tap to turn · Stripe marks front':'Drag to orbit · Tap furniture to use or edit'
  if(!flat)circle=false
 R('circle').classList.toggle('chosen',circle)
 if(flat)floor(path);else engine.show(room,list,entering===true)
 icons()
 }
function floor(path=home.evaluate(room)){
 const [W,D]=room.size,svg=$('#blue')
 svg.innerHTML=planSVG(path?{...room,door:0}:room,list,selected,esc)
 if(path)for(const [x,z,w,d] of path.openings){
 svg.firstChild.insertAdjacentHTML('beforeend',`<path d="M${x} ${z}l${w} ${d}" stroke="#fffef9" stroke-width="${Math.max(W,D)/42}" pointer-events="none"/>`)
 }
 if(path?.local){
 const points=path.local.map(q=>q.join(',')).join(' ')
 svg.firstChild.insertAdjacentHTML('beforeend',`<defs><clipPath id="clipRoute"><rect width="${W}" height="${D}"/></clipPath></defs><g pointer-events="none" clip-path="url(#clipRoute)" fill="none"><polyline points="${points}" stroke="#009e81" opacity=".15" stroke-width="${path.width}" stroke-linecap="square"/><polyline points="${points}" stroke="#006858" stroke-width="4" stroke-linejoin="round"/></g>`)
 }
 if(circle){
 const {x,z,r}=turningSpace(room,list)
 svg.firstChild.insertAdjacentHTML('beforeend',`<circle cx="${x}" cy="${z}" r="${r}" fill="#2f8fdf22" stroke="#197bb6" stroke-dasharray="6 3" stroke-width="2" pointer-events="none"/>`)
 $('#report').insertAdjacentHTML('afterbegin','<div class="pathGood">Open circle · '+lengthText(Math.floor(2*r))+' across. Sampled every '+lengthText(5)+'. Check real turning needs.</div>')
 }
 const coord=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.firstChild.getScreenCTM().inverse())
 const hint=$('#rhint')
 function info(b){
 const piece=room.items.find(t=>t.id===b?.id)
 const zone=b&&workingZone(b,room)
 for(const el of svg.querySelectorAll('[data-working]')){
 const active=Number(el.dataset.working)===b?.id
 el.setAttribute('opacity',active?'1':'.36')
 if(active&&zone){
 el.setAttribute('x',zone.x);el.setAttribute('y',zone.z)
 el.setAttribute('stroke',conflict(room,b,list)?'#cc4320':'#007f73')
 }
 }
 $('#mapActions').hidden=!piece;$('#quickAdd').hidden=!!piece
 $('#mapSelection').textContent=piece?piece.name+' · '+(zone?zone.label+' '+lengthText(zone.distance):dimensions([b.w,b.d])):'Select furniture'
 for(const a of ['rotateMap','position','editMap'])R(a).disabled=!piece
 hint.textContent=piece?'Left '+lengthText(b.x)+' · Top '+lengthText(b.z)+' · Right '+lengthText(W-b.x-b.w)+' · Bottom '+lengthText(D-b.z-b.d):lengthText(25)+' grid · Tap to select · Drag to move'
 }
 info(list.find(b=>b.id===selected))
 svg.querySelectorAll('[data-move]').forEach(g=>{
 const b=list.find(t=>t.id===+g.dataset.move)
 g.onpointerdown=e=>{
 if(!e.isPrimary)return
 const p=coord(e);let dest=b
 selected=b.id
 svg.querySelectorAll('.focusRing').forEach(r=>r.setAttribute('stroke','none'))
 const ring=g.querySelector('.focusRing')
 ring.setAttribute('stroke','#007f73')
 info(b)
 g.setPointerCapture(e.pointerId)
 g.onpointermove=ev=>{
 const q=coord(ev)
 const round=(v,max)=>Math.min(max,Math.max(0,snap?Math.round(v/5)*5:Math.round(v)))
 dest={...b,x:round(b.x+q.x-p.x,W-b.w),z:round(b.z+q.y-p.y,D-b.d)}
 const why=conflict(room,dest,list),ok=!why
 g.setAttribute('transform','translate('+dest.x+' '+dest.z+')')
 ring.setAttribute('stroke',ok?'#007f73':'#df4536')
 info(dest)
 if(!ok)hint.textContent=why
 }
 g.onpointercancel=()=>floor()
 g.onpointerup=ev=>{
 if(Math.hypot(ev.clientX-e.clientX,ev.clientY-e.clientY)<5){floor();return}
 place(dest)
 }
 }
 })
}
function place(dest){
 const why=conflict(room,dest,list)
 if(why){notify(why);floor();return false}
 return change(()=>room.manual=list.map(t=>t.id===dest.id?dest:t))
}
function adjust(action){
 const b=list.find(v=>v.id===selected),t=room.items.find(v=>v.id===selected)
 if(!b||!t)return
 if(action==='editMap')return edit(t.id)
 const [w,d]=room.size
 if(action==='rotateMap'){
 const x=Math.max(0,Math.min(w-b.d,Math.round(b.x+(b.w-b.d)/2)))
 const z=Math.max(0,Math.min(d-b.w,Math.round(b.z+(b.d-b.w)/2)))
 return place({...b,...bounds(t,x,z,(b.r+1)%4)})
 }
 modal('Position '+esc(t.name),'<p>Set the distance from each wall to the nearest edge of this piece.</p>'+lengthField('x',b.x,'Left wall (cm)',0,w-b.w)+lengthField('z',b.z,'Top wall (cm)',0,d-b.d),f=>place({...b,x:cmValue(f.get('x')),z:cmValue(f.get('z'))}),'Move here')
}
 function size(newRoom=false){
 const r=newRoom?{...sample(),name:'My room',items:[]}:room
 if(newRoom){
 let i=2
 while(saved.some(q=>q.name===r.name)||room.name===r.name)r.name='My room '+i++
 }
 modal(newRoom?'New room':'Room dimensions',nameField(r.name)+'<input type="hidden" name="type" value="room">'+dims(r.size)+
 lengthField('door',r.door,'Entry clearance (cm) · 0 for none')+'<label><input type="checkbox" name="right" '+(r.right?'checked':'')+'> Entry on the right of the front wall</label><p>Use inside dimensions. Adjust the back window under Finishes. Changing dimensions rearranges furniture.</p>',f=>{
 const size=f.getAll('d').map(Number),door=cmValue(f.get('door'))
 if(r.finish===3&&door&&(door*2>size[0]||r.offset+door>size[0]||(r.hinge?size[0]-r.offset-door:r.offset)<door||f.has('right')!==!!r.right)){notify('Adjust the sliding door first');return false}
 if(door>Math.min(size[0],size[1])){notify('Reduce entry clearance to fit the room');return false}
 if(newRoom){home.syncRoom(room);home.detach();selected=null}
 change(()=>room={...r,size,door,name:f.get('name').trim(),right:f.has('right'),offset:f.has('right')!==!!r.right?undefined:r.offset},true)
 if(newRoom){scrollTo(0,0);notify('Room created. Tap Furniture to add your first piece.')}
 },newRoom?'Create room':'Update room')
 if(newRoom){
 const preview=document.createElement('output')
 preview.className='roomPreview'
 dialog.querySelector('.dims').before(preview)
 const refresh=()=>{
 const [w,d]=[...dialog.querySelectorAll('[name=d]')].map(f=>f.validity.valid?cmValue(f.value,true):0)
 preview.textContent=w&&d?dimensions([w,d])+' · '+areaText(w*d/10000,2):'Enter a valid width and depth'
 }
 dialog.querySelector('.dims').addEventListener('input',refresh)
 dialog.querySelector('.dims').addEventListener('change',refresh,true)
 refresh()
 }
 }
 function choose(scan=false){
 const groups=[['Bedroom','bed bunk crib nightstand wardrobe drawers'],['Living','sofa chair table pet plant lamp'],['Office','desk gaming shelf'],['Kitchen','counter fridge'],['Bathroom','toilet sink shower'],['Structure','column stairs custom']]
 const sources=B('photo','camera','Find furniture in a photo','light')+B('blueprint','grid-2x2','Read a blueprint','light')
 const options=scan?'<button type="button" id="quickMeasure" class="primary">'+icon('scan-line')+'Quick measure</button><small>Tap + to mark points and measure a path.</small>'+B('size','house','Measure a room','light')+'<p>For furniture, choose a piece below. Then scan its corners or type its size.</p>':''
 modal(scan?'What are you measuring?':'Add furniture',options+'<div class="catalogSearch"><input id="findPieces"  type="search" placeholder="Search all furniture" aria-label="Search furniture"><button type="button" class="clearPieces" aria-label="Clear furniture search">&times;</button></div><div class="pieceGroups">'+groups.map(([label],i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div><div class="catalog"></div><small id="noMatch" hidden>No matches. Try another name or choose Custom under Structure.</small><details class="imageSources"><summary>Use a photo or blueprint</summary>'+sources+'</details>')
 const buttons=[...dialog.querySelectorAll('.pieceGroups button')]
 let group=0
 const listPieces=()=>{
 const query=$('#findPieces').value.trim().toLowerCase()
 const keys=query?Object.keys(catalog).filter(k=>(k+' '+catalog[k][0]).toLowerCase().includes(query)):groups[group][1].split(' ')
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(!query&&group===i)))
 $('#noMatch').hidden=!!keys.length
 $('.catalog').innerHTML=keys.map(k=>B('add-'+k,catalog[k][4],catalog[k][0],'light')).join('')
 icons()
 }
 buttons.forEach((b,i)=>b.onclick=()=>{group=i;$('#findPieces').value='';listPieces()})
 const search=$('#findPieces')
 search.enterKeyHint='search'
 const reset=document.createElement('button')
 reset.type='button';reset.className='resetSearch';reset.textContent='Clear search'
 $('#noMatch').append(reset)
 reset.onclick=()=>{search.value='';listPieces();search.focus()}
 dialog.querySelector('.clearPieces').onclick=()=>{
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)search.animate([{opacity:.3,translate:'-5px 0'},{opacity:1,translate:'none'}],200)
 reset.click()
 }
 search.oninput=listPieces
 listPieces()
 }
 function edit(id,kind){
 const orig=room.items.find(t=>t.id===id)
 if(!orig&&room.items.length>=16)return notify('Up to 16 pieces per room')
 const t=orig||item(kind,Date.now())
 const zone=workingZone({...bounds(t,0,0,0),kind:t.kind},room)
 modal(orig?'Edit furniture':'Add '+t.name.toLowerCase(),nameField(t.name)+(t.kind==='bed'?'<small id="bedScan">Measure the whole frame. Width runs across the foot, depth runs to the headboard, and height includes its top.</small>':'')+dims(t.size)+(zone?'<small>'+zone.label+' · '+lengthText(zone.distance)+' '+(t.kind==='chair'?'behind':'in front')+' at this size. Check against your furniture.</small>':'')+(t.kind==='bed'?'<label>Bed frame<select name="style">'+styles.map((v,i)=>'<option value="'+i+'" '+(t.style===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+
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
 localStorage.spacedRooms=JSON.stringify(copy);saved=copy;checkmark(R('saveRoom'));celebrate(R('saveRoom'));notify('Room saved in this browser')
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
 if(a.startsWith('preview')){dialog.close();flat=false;render();return engine.ar(n,notify)}
 if(/^edit\d+$/.test(a))return edit(n)
 if(a.startsWith('wood')){
 change(()=>room.floor=n)
 if(flat&&engine){flat=false;render()}
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('#model').animate([{opacity:.62},{opacity:1}],240)
 return
 }
 if(a.startsWith('theme'))return change(()=>room.theme=n)
 if(a.startsWith('style'))return change(()=>room.items.find(t=>t.kind==='bed').style=n)
 if(a.startsWith('layout'))return change(()=>room.mode=n,true)
 if(['loadRoom','sample','empty'].some(k=>a.startsWith(k)))home.detach()
 if(a.startsWith('loadRoom')){dialog.close();return change(()=>room=structuredClone(saved[n]))}
 switch(a){
 case 'home':case 'pack':location.hash=a==='pack'?'packing':'rooms';switchMode(a==='pack');break
 case 'sync':sync.open();break
 case 'photo':case 'blueprint':photo(a==='blueprint',{modal,dialog,edit,size,B});break
 case 'settings':hub.settings();break
 case 'tips':modal('Room planner','<p>Set the usable size and entry square, then add furniture. On compatible phones, Measure can capture dimensions with AR.</p><p>Compare three suggested layouts. Open floor favours edges. Window desk favours the back window. Bed access favours space on both sides.</p><p>Use Floor plan to drag or tap to select. Turn rotates the selected piece. Position sets exact wall distances. Choose a suggestion to reset manual moves. Undo restores the last change.</p><p>Rectangular estimates only. The 50 cm check is a design hint. Check actual doors, paths and obstructions. Walls are cut away and accessories are illustrative.</p>');break
 case 'returnHouse':home.enter(room,!home.isEditing());render();break
 case 'housePlan':home.enter(room);render();break
 case 'lighting':preferences(room,{modal,change,esc,notify,engine,list});break
 case 'prices':budget(room,{modal,esc,change});break
 case 'walk':flat=false;render();engine.walk(room,list,notify);break
 case 'arView':{
 if(!navigator.xr||location.protocol==='file:')return notify('Open the live site in Chrome on a phone with WebXR.')
 modal('Preview furniture in AR','<p>Pick a placed piece. Aim at a clear, level floor. Match the scale against a tape before buying.</p>'+list.map(b=>B('preview'+b.id,'box',esc(room.items.find(t=>t.id===b.id).name),'light')).join(''))
 break}
 case 'doors':doorEditor(room,modal,notify,patch=>{
 const next={...room,...patch}
 const blocked=list.some(b=>!clear(next,b,list))
 const adjusted=blocked?placements({...next,manual:list}):list
 if(blocked&&adjusted.length<list.length){notify('This would displace furniture. Move it first.');return false}
 return change(()=>{Object.assign(room,patch);if(blocked||list.length===room.items.length)room.manual=adjusted})
 });break
 case 'toggleDoor':{
 const start=performance.now(),initial=doorProgress
 room.open=!room.open;doorLabels();icons()
 cancelAnimationFrame(doorFrame)
 const animate=now=>{
 const k=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,(now-start)/520)
 const t=k*k*(3-2*k),v=initial+(Number(room.open)-initial)*t
 doorProgress=v
 if(flat)$('#doorLine')?.setAttribute('transform',doorTransform(room,v));else engine.door(v)
 if(k<1)doorFrame=requestAnimationFrame(animate)
 }
 animate(start);break}
 case 'size':size();break
 case 'empty':size(true);break
 case 'quickScan':case 'scan':choose(true);break
 case 'quickPiece':case 'catalog':choose();break
 case 'back':if(history.length){room=history.pop();try{localStorage.spacedDraft=JSON.stringify(room)}catch{}render()}break
 case 'orbit':case 'floor':flat=a==='floor';render();break
 case 'night':change(()=>room.night=!room.night);break
 case 'rug':change(()=>room.rug=!room.rug);break
 case 'capture':{
 const url=engine.snapshot()
 modal('Room picture','<img width="100%" alt="Current room view" src="'+url+'"><a class="downloadRoom" download="Spaced-room.png" href="'+url+'">Download PNG</a>')
 break
 }
 case 'rotateMap':case 'position':case 'editMap':adjust(a);break
 case 'circle':circle=!circle;render();break
 case 'snap':snap=!snap;render();break
 case 'exportPlan':{
 const copy=$('#blue svg').cloneNode(true)
 copy.querySelectorAll('.focusRing').forEach(r=>r.remove())
 const file=new Blob([copy.outerHTML],{type:'image/svg+xml'})
 const url=URL.createObjectURL(file),link=document.createElement('a')
 link.download='Spaced-floor-plan.svg';link.href=url;link.click()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
 break
 }
 case 'resetCam':engine?.reset();break
 case 'saveRoom':if(!e.detail||performance.now()-touchSave>600)saveRoom();break
 case 'ideas':hub.ideas();break
 case 'surfaces':finishesPanel(room,modal,change);break
 case 'compare':hub.compare();break
 case 'shareRoom':hub.share();break
 case 'moving':hub.moving();break
 case 'library':hub.dashboard();break
 case 'sample':dialog.close();change(()=>room=sample());break
 }
 })
 window.addEventListener('hashchange',()=>switchMode(location.hash==='#packing'))
 switchMode(location.hash==='#packing')
 const mobile=matchMedia('(max-width:860px)')
 const inspector=[...document.querySelectorAll('.inspectorToggle')]
 const setInspector=(button,open)=>{
 button.setAttribute('aria-expanded',String(open))
 document.getElementById(button.getAttribute('aria-controls')).hidden=!open
 }
 for(const button of inspector)button.onclick=()=>{
 const open=button.getAttribute('aria-expanded')!=='true'
 const positions=inspector.map(b=>b.getBoundingClientRect().top)
 for(const b of inspector)if(mobile.matches||b===button)setInspector(b,b===button&&open)
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 if(!reduce)inspector.forEach((b,i)=>{
 const dy=positions[i]-b.getBoundingClientRect().top
 if(dy)b.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],{duration:220,easing:'ease-out'})
 })
 if(open&&mobile.matches)button.scrollIntoView({block:'start',behavior:reduce?'instant':'smooth'})
 }
 const tabs=()=>{
 inspector.forEach(b=>setInspector(b,!mobile.matches))
 mobile.matches?$('#mapActions').after($('#studioTabs')):$('#workbench').before($('#studioTabs'))
 }
 floatingTools($('#room'),icon,icons)
 tabs();mobile.addEventListener('change',tabs)
 window.addEventListener('pagehide',()=>home.syncRoom(room))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)home.syncRoom(room)})
 if(!location.hash&&location.protocol!=='about:')home.enter(room,true)
}
