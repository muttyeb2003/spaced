import {modeNames,differs} from './design.js'
import {arReady} from './measure.js'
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
import {turningSpace,catalog,modes,placements,workingZone,conflict,clear,bounds,access,bestLayout,complete,whyNot,widestFit,usualDoors} from './layout.js'
import {showVerdict} from './verdict.js'
import {startPage} from './start.js'
import {photoMeasure} from './photo-measure.js'
import {liveTape,tidy} from './tape.js'
import {setDimension,setUnit,unit,displayNumber} from './units.js'
import {studio,palettes} from './studio.js'
const styles=['Oak','Cloud','Slatted','Canopy']
function item(kind,id){
 const [name,...size]=catalog[kind]
 return {kind,id,name,size:size.slice(0,3),style:0,...kind==='wardrobe'&&{doors:usualDoors(size[0])}}
}
const say=n=>lengthText(n)
function sample(){
 return {name:'My bedroom',size:[430,370,270],theme:0,mode:0,door:85,right:false,
 items:['bed','desk','chair','nightstand','plant'].map(item)}
}
export function rooms({$,icons,icon,modal,dialog,nameField,dims,esc,notify,stop,pickCar}){
 const B=(action,i,label='',cls='',title=label||action)=>'<button type="button" data-room="'+action+'" class="'+cls+'" aria-label="'+esc(title)+'">'+(i?icon(i):'')+label+'</button>'
 document.body.insertAdjacentHTML('afterbegin',`
 <header id="roomNav"><nav>${B('returnHouse','arrow-left','Back','houseBack','Back to house')}<button type="button" class="logo" data-start aria-label="Spaced, start page"><b>${mark}</b>Spaced</button><div></div>${B('pack','car-front','Packing')}${B('library','folder-open','Projects')}${B('settings','settings','','','Settings')}</nav></header>
 <main id="room">
 <button hidden id="sessionStatus" class="primary"></button><section id="rtitle"><div><h1></h1>${B('size','pencil','','','Edit room')}</div><div>${B('back','rotate-ccw','','','Undo change')}${B('saveRoom','save','<span>Save</span>','dark','Save')}</div></section>
 <section id="areaReadout"><div><strong id="roomArea"></strong> m²</div><span id="planDimensions"></span><small id="freeArea"></small></section><div id="studioTabs">${B('ideas','layers','Templates')}${B('surfaces','palette','Finishes')}${B('compare','grid-2x2','Compare')}${B('shareRoom','share-2','Share')}</div>
 <div id="workbench">${B('housePlan','house','House')}${B('walk','move-3d','Walk')}${B('lighting','sun','Lighting')}${B('prices','wallet','Budget')}${B('arView','scan','AR view')}</div>
 <div class="rgrid">
 <article id="board">
 <button type="button" id="fitting" data-room="fitting" hidden></button><div id="roomVerdict" class="verdict" role="status"></div>
 <section id="viewport"><div id="model"></div><div id="blue" hidden></div>
 <div class="rtools"><div>${B('orbit','box','3D')}${B('floor','grid-2x2','Floor plan')}</div><div>${B('night','moon','','','Room lighting · day or night')}${B('capture','camera','','','Save picture')}${B('resetCam','rotate-ccw','','','Reset camera')}</div><div id="mapTools">${B('circle','circle-dashed','<span>Open space</span>','','Open space: shows the biggest clear circle on the floor')}${B('snap','','Moves 5 cm','','How far furniture moves at a time')}${B('exportPlan','save','<span>Save plan</span>','','Save the floor plan as a picture')}</div></div>
 <div id="rhint"></div></section>
 <section id="samples"><strong id="floorName"></strong><div id="woods"></div></section><div id="doorsBar">${B('doors','door-closed','Door')}${B('toggleDoor','','Open door')}</div><div id="quickAdd" hidden>${B("quickPiece","plus","Furniture","dark")}${B("quickScan","camera","Measure","primary")}</div><div id="mapActions"><strong id="mapSelection"></strong><div>${B('rotateMap','rotate-ccw','Turn')}${B('position','move-3d','Position')}${B('editMap','pencil','Edit')}</div></div><div id="variants"></div><div id="report"></div>
 </article>
 <aside id="panel"><article>
 <div class="row"><h3>Room size</h3>${B('size','pencil','Edit','text')}</div>
 <div id="meters"></div>
 <div class="row" id="radd">${B('catalog','plus','Furniture','dark')}${B('scan','camera','Measure','primary')}</div>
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
 const page=startPage({icon,actions:{
 room:()=>tryFit(),car:()=>pickCar(),
 house:()=>{open();home.detach();home.use(true);home.enter(room,true)},
 projects:()=>{open();hub.dashboard()},settings:()=>hub.settings()
 }})
 // Three places: the start page, the room and the car.
 const where=()=>location.hash==='#packing'?'packing':location.hash?'rooms':'start'
 // The way you came, so Back always goes one step back.
 const trail=[]
 const back=()=>go(trail.pop()||'start',true)
 function go(view,returning=false){
 if(view==='start')trail.length=0
 else if(!returning&&where()!==view)trail.push(where())
 const hash=view==='start'?'':'#'+view
 if(where()!==view||view==='start'&&location.hash)try{window.history.pushState(null,'',hash||location.pathname+location.search)}catch{location.hash=hash}
 switchMode(view)
 }
 const open=()=>go('rooms')
 function switchMode(view){
 stop()
 page.hidden=view!=='start'
 $('#packing').hidden=$('#packingNav').hidden=view!=='packing'
 $('#room').hidden=$('#roomNav').hidden=view!=='rooms'
 document.body.classList.toggle('roomMode',view==='rooms')
 if(view==='packing')$('#visual').classList.remove('full')
 if(view==='rooms'&&!started){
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
 R('doors').innerHTML=icon('door-closed')+(room.door?(finishes[room.finish||0]+', '+lengthText(room.door)):'Add door')
 }
 document.addEventListener('unitschange',()=>{if(started)render()})
 function render(entering=false){
 cancelAnimationFrame(doorFrame);doorProgress=+!!room.open;doorLabels()

 list=placements(room);miss=null
 // Asked about one piece? Then that's the one to leave out, not the bed.
 if(room.ask!=null&&list.length<room.items.length&&list.some(b=>b.id===room.ask)){
 const rest={...room,items:room.items.filter(t=>t.id!==room.ask)}
 if(complete(rest,200))list=bestLayout(rest).list
 }
 const lost=room.items.filter(t=>!list.some(b=>b.id===t.id))
 const why=lost.length===1&&!room.manual?reasons.get(reasonKey(lost[0])):null
 if(why?.near){list=why.near.list;miss={b:why.near.b,have:why.have,zone:workingZone(why.near.b,room)}}
 if(room.manual&&room.manual!==list){
 room.manual=list
 notify('Adjusted the layout for opening and pull-out space. Check the placed items.')
 }
 $('#rtitle h1').textContent=room.name
 const floors=['Natural oak','Walnut','Porcelain','Smoked oak']
 $('#planDimensions').textContent=dimensions(room.size.slice(0,2))
 $('#floorName').textContent=floors[room.floor||0]
 $('#woods').innerHTML=floors.map((label,i)=>'<button type="button" data-room="wood'+i+'" aria-label="'+label+'" title="'+label+'" aria-pressed="'+((room.floor||0)===i)+'"><span></span></button>').join('')
 R('housePlan').innerHTML=icon('house')+(home.isEditing()?'Back':'House')
 R('walk').disabled=!engine
 R('arView').disabled=!engine
 const asking=room.items.find(t=>t.id===room.ask),bar=$('#fitting')
 bar.hidden=!asking
 if(asking)bar.innerHTML=icon(catalog[asking.kind][4])+'<span><b>'+esc(asking.name)+'</b> '+dimensions(asking.size)+'</span><em>Change</em>'
 arReady().then(ok=>{R('arView').hidden=!ok})
 R('back').disabled=!history.length
 $('#meters').innerHTML=icon('house')+dimensions(room.size)
 $('#paletteName').textContent=palettes[room.theme][0]
 $('#themes').innerHTML=palettes.map(([name,a,b,c],i)=>'<button type="button" aria-label="'+name+'" title="'+name+'" data-room="theme'+i+'" aria-pressed="'+(room.theme===i)+'" style="background:linear-gradient(115deg,'+a+' 44%,'+b+' 44% 73%,'+c+' 73%)">'+(room.theme===i?icon('check'):'')+'</button>').join('')
 const bed=room.items.find(t=>t.kind==='bed')
 $('#bedStyles').innerHTML=bed?'<strong>Bed frame</strong><div>'+styles.map((s,i)=>B('style'+i,'',s,bed.style===i?'chosen':'')).join('')+'</div>':''
 $('#nitems').textContent='Furniture ('+room.items.length+')'
 $('#rlist').innerHTML=room.items.map(t=>B('edit'+t.id,catalog[t.kind][4],'<span>'+esc(t.name)+'<small>'+dimensions(t.size)+'</small></span>'+(list.some(b=>b.id===t.id)?icon('pencil'):'<em class="warn">No space</em>'),'ritem',t.name)).join('')||'<p>Add a bed, table or chair to try a layout.</p>'
 const style=room.manual?null:bestLayout(room).style
 $('#variants').innerHTML=modeNames(room).map((name,i)=>B('layout'+i,'',name,!room.manual&&(style??room.mode)===i?'chosen':'')).join('')
 const [w,d]=room.size,free=(w*d-list.reduce((s,b)=>s+b.w*b.d,0))/10000
 roll($('#roomArea'),areaText(w*d/10000).split(' ')[0])
 $('#roomArea').nextSibling.textContent=imperial()?' ft²':' m²'
 $('#freeArea').textContent=areaText(free)+' free'
 const issues=access(room,list).map(b=>room.items.find(t=>t.id===b.id).name)
 const path=home.evaluate(room)
 $('#report').innerHTML=room.manual?'<div>Manual layout. Tap a layout above to start again.</div>':''
 if(path)$('#report').insertAdjacentHTML('afterbegin','<small class="'+(path.points?'pathGood':'warn')+'">'+(path.points?'Clear way to the bathroom: '+lengthText(path.length)+' long, '+lengthText(path.width)+' wide':path.message)+'</small>')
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
 R('snap').textContent='Moves '+lengthText(snap?5:1)
 $('#rhint').textContent=flat?'Drag to move':'Drag to turn it. Tap furniture to open or edit it.'
  if(!flat)circle=false
 R('circle').classList.toggle('chosen',circle)
 if(flat)floor(path);else engine.show(room,list,entering===true,miss,proud)
 proud=null
 icons()
 answer(lost,why,issues,free)
 }
 // Working out why something doesn't fit takes a moment, so it runs after the
 // page has drawn, and the reason is kept for this room.
 const reasons=new Map()
 const reasonKey=t=>JSON.stringify([room.size,room.door,room.offset,room.right,room.finish,t.id,room.items.map(q=>[q.id,q.kind,q.size,q.doors])])
 let thinking=0,miss=null,proud=null
 function answer(lost,why,issues,free){
 const el=$('#roomVerdict')
 clearTimeout(thinking)
 if(!room.items.length)return showVerdict(el,{state:'idle',title:'What goes in this room?',text:'Add a piece and we’ll see if it fits.',actions:[['Add furniture',()=>choose()]]})
 if(!lost.length){
 const asked=room.items.find(t=>t.id===room.ask),floor=areaText(free)+' of floor left.'
 return showVerdict(el,{state:'yes',title:asked?asked.name+' fits':room.items.length===1?room.items[0].name+' fits':'Everything fits',text:issues.length?'Less than '+say(50)+' to walk past the '+issues[0].toLowerCase()+'.':floor})
 }
 if(room.manual)return showVerdict(el,{state:'no',title:names(lost)+(lost.length>1?' have':' has')+' no place',text:'Move something, or let us arrange the room.',actions:[['Arrange it for me',()=>change(()=>{},true)]]})
 if(lost.length>1)return showVerdict(el,{state:bestLayout(room).sure?'no':'maybe',title:lost.length+' pieces don’t fit',text:names(lost)+'.'})
 const t=lost[0],key=reasonKey(t)
 if(!why){
 showVerdict(el,{state:'busy',title:'Looking for a spot'})
 thinking=setTimeout(()=>{
 const found=whyNot(room,t),swap=next=>({...room,items:room.items.map(q=>q.id===t.id?{...q,...next}:q)})
 if(['opening','floor','door'].includes(found.why)){
 if(['wardrobe','sofa','desk','table','shelf','drawers','counter','gaming','bed'].includes(t.kind))found.widest=widestFit(room,t)
 if(t.kind==='wardrobe'&&t.doors!==0)found.slide=complete(swap({doors:0}),150)
 if(!found.widest&&!found.slide)found.without=room.items.find(q=>q!==t&&complete({...room,items:room.items.filter(o=>o!==q)},90))?.id
 }
 if(reasons.size>30)reasons.delete(reasons.keys().next().value)
 reasons.set(key,found)
 if(reasonKey(t)===key)render()
 },40)
 return
 }
 const parts={'Door swing':['Its doors need ','in front, to swing open and leave you room to stand'],'Standing room':['You need ','in front of it to stand'],'Chair pull-out':['You need ','behind it to sit down'],'Drawer clearance':['Its drawers need ','in front to pull out']}[why.label]
 const text=why.why==='height'?'It’s '+say(why.over)+' taller than the ceiling.':why.why==='long'?'It’s longer than the room, whichever way you turn it.':why.why==='opening'?parts[0]+say(why.need)+' '+parts[1]+'. The best spot has '+say(why.have)+'.':why.why==='door'?'The only spot blocks the room door.':'There’s no clear spot big enough with everything else in.'
 const actions=[]
 const edit=(label,next)=>actions.push([label,()=>{proud=t.id;change(()=>Object.assign(room.items.find(q=>q.id===t.id),next),true)}])
 if(why.widest)edit('Try '+say(why.widest)+' wide',{size:[why.widest,...t.size.slice(1)],...t.doors&&{doors:Math.min(t.doors,usualDoors(why.widest))}})
 if(why.slide)edit('Try sliding doors',{doors:0})
 const spare=room.items.find(q=>q.id===why.without)
 if(spare)actions.push(['Take out the '+spare.name.toLowerCase(),()=>change(()=>room.items=room.items.filter(q=>q.id!==spare.id),true)])
 showVerdict(el,{state:'no',title:t.name+' doesn’t fit',text,actions})
 }
 const names=list=>list.map(t=>t.name).join(', ')
function floor(path=home.evaluate(room)){
 const [W,D]=room.size,svg=$('#blue')
 svg.innerHTML=planSVG(path?{...room,door:0}:room,list,selected,esc,miss)
 if(path)for(const [x,z,w,d] of path.openings){
 svg.firstChild.insertAdjacentHTML('beforeend',`<path d="M${x} ${z}l${w} ${d}" stroke="#fffef9" stroke-width="${Math.max(W,D)/42}" pointer-events="none"/>`)
 }
 if(path?.local){
 const points=path.local.map(q=>q.join(',')).join(' ')
 svg.firstChild.insertAdjacentHTML('beforeend',`<defs><clipPath id="clipRoute"><rect width="${W}" height="${D}"/></clipPath></defs><g pointer-events="none" clip-path="url(#clipRoute)" fill="none"><polyline points="${points}" stroke="#009e81" opacity=".15" stroke-width="${path.width}" stroke-linecap="square"/><polyline points="${points}" stroke="#006858" stroke-width="4" stroke-linejoin="round"/></g>`)
 }
 if(circle){
 const {x,z,r}=turningSpace(room,miss?[...list,miss.b]:list)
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
 hint.textContent=piece?'Left '+lengthText(b.x)+' · Top '+lengthText(b.z)+' · Right '+lengthText(W-b.x-b.w)+' · Bottom '+lengthText(D-b.z-b.d):'Each square is '+lengthText(25)+'. Drag to move.'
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
 modal(newRoom?'New room':'Room size',nameField(r.name)+'<input type="hidden" name="type" value="room">'+dims(r.size,{photo:'the floor',axes:'0,1'})+
 lengthField('door',r.door,'Door width (cm), 0 for none')+'<label class="check"><input type="checkbox" name="right" '+(r.right?'checked':'')+'>The door is on the right</label>',f=>{
 const size=f.getAll('d').map(Number),door=cmValue(f.get('door'))
 if(r.finish===3&&door&&(door*2>size[0]||r.offset+door>size[0]||(r.hinge?size[0]-r.offset-door:r.offset)<door||f.has('right')!==!!r.right)){notify('Change the sliding door first');return false}
 if(door>Math.min(size[0],size[1])){notify('The door is wider than the wall');return false}
 if(newRoom){home.syncRoom(room);home.detach();selected=null}
 change(()=>room={...r,size,door,name:f.get('name').trim(),right:f.has('right'),offset:f.has('right')!==!!r.right?undefined:r.offset},true)
 if(newRoom){scrollTo(0,0);notify('Room ready')}
 },newRoom?'Create room':'Update room')
 if(newRoom){
 const preview=document.createElement('output')
 preview.className='roomPreview'
 dialog.querySelector('.dims').before(preview)
 const refresh=()=>{
 const [w,d]=[...dialog.querySelectorAll('[name=d]')].map(f=>f.validity.valid?cmValue(f.value,true):0)
 preview.textContent=w&&d?areaText(w*d/10000,1):'Type a width and depth'
 }
 dialog.querySelector('.dims').addEventListener('input',refresh)
 dialog.querySelector('.dims').addEventListener('change',refresh,true)
 refresh()
 }
 }
 function choose(scan=false){
 const groups=[['Bedroom','bed bunk crib nightstand wardrobe drawers'],['Living','sofa chair table pet plant lamp'],['Office','desk gaming shelf'],['Kitchen','counter fridge'],['Bathroom','toilet sink shower'],['Structure','column stairs custom']]
 const sources=B('photo','search','Name the furniture in a photo','light')+B('blueprint','grid-2x2','Read a blueprint','light')
 const options=scan?'<button type="button" id="photoFirst" class="primary">'+icon('camera')+'Measure with a photo</button><p>Any phone, one photo, one A4 sheet.</p><div class="arChoices" hidden><button type="button" id="quickMeasure" class="light">'+icon('scan-line')+'Live tape measure</button><small></small></div>'+B('size','house','Type the room size','light')+'<h3>Or pick a piece and type its size</h3>':''
 modal(scan?'What are you measuring?':'Add furniture',options+'<div class="catalogSearch"><input id="findPieces" type="search" placeholder="Search furniture" aria-label="Search furniture"><button type="button" class="clearPieces" aria-label="Clear furniture search">&times;</button></div><div class="pieceGroups">'+groups.map(([label],i)=>'<button type="button" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')+'</div><div class="catalog"></div><p id="noMatch" hidden>Nothing by that name. Choose Custom under Structure.</p><details class="imageSources"><summary>Use a photo or blueprint</summary>'+sources+'</details>')
 const measured=sizes=>{
 modal('What did you measure?','<div class="catalog">'+['wardrobe','bed','sofa','desk','table','drawers','shelf','fridge','custom'].map(k=>'<button type="button" class="light" data-kind="'+k+'">'+icon(catalog[k][4])+catalog[k][0]+'</button>').join('')+'<button type="button" class="light" data-kind="room">'+icon('house')+'The room</button></div>')
 dialog.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
 b.dataset.kind==='room'?size():edit(null,b.dataset.kind)
 const fields=dialog.querySelectorAll('[name=d]')
 sizes.forEach((cm,i)=>{if(cm)setDimension(fields[i],cm)})
 })
 }
 if(scan){
 $('#photoFirst').onclick=()=>photoMeasure({done:measured})
 $('#quickMeasure').onclick=()=>{
 const note=$('.arChoices small')
 dialog.close()
 liveTape({
 done(sizes){if(sizes)return measured(sizes.map(cm=>cm&&tidy(cm)));if(!dialog.open)dialog.showModal()},
 failed(reason){note.textContent=reason}
 })
 }
 }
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
 const zone=workingZone({...bounds(t,0,0,0),kind:t.kind,doors:t.doors},room)
 const need=zone&&{'Door swing':'in front for the doors','Standing room':'in front to stand','Chair pull-out':'behind it to sit down','Drawer clearance':'in front for the drawers'}[zone.label]
 const labels=t.kind==='bed'?['Width','Length','Height']:undefined
 modal(orig?t.name:'Add '+(t.kind==='custom'?'something else':'a '+t.name.toLowerCase()),nameField(t.name)+(t.kind==='bed'?'<i id="bedScan" hidden></i>':'')+dims(t.size,{labels,photo:t.kind==='bed'?'the floor beside it':'the front of it',axes:t.kind==='bed'?'0,1,2':'0,2,1'})+(need?'<p>We keep '+say(zone.distance)+' clear '+need+'.</p>':'')+
 (t.kind==='wardrobe'?'<label>Doors<select name="doors">'+[[2,'2 doors'],[3,'3 doors'],[4,'4 doors'],[0,'Sliding doors']].map(([v,l])=>'<option value="'+v+'" '+((t.doors??2)===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label>':'')+
 (t.kind==='bed'?'<label>Bed frame<select name="style">'+styles.map((v,i)=>'<option value="'+i+'" '+(t.style===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>':'')+
 '<label>Colour<select name="color"><option value="">Match the room</option>'+palettes.map(([name,c])=>'<option value="'+c+'" '+(t.color===c?'selected':'')+'>'+name+'</option>').join('')+'</select></label>'+
 (orig?'<div class="row">'+B('deletePiece','trash-2','Remove','warn')+B('copyPiece','plus','Copy','light')+'</div>':''),f=>{
 const next={...t,size:f.getAll('d').map(Number),name:f.get('name').trim(),style:+f.get('style'),color:f.get('color'),...f.has('doors')&&{doors:+f.get('doors')}}
 proud=t.id
 change(()=>{if(orig)Object.assign(orig,next);else room.items.push(next);room.ask=t.id},!orig||String(t.size)!==String(next.size)||t.doors!==next.doors)
 },orig?'Save':'Put it in the room')
 const doors=dialog.querySelector('[name=doors]')
 if(doors){
 // Wider wardrobes come with more doors, until the person says otherwise.
 let chosen=!!orig
 doors.onchange=()=>{chosen=true}
 dialog.querySelector('[name=d]').addEventListener('input',e=>{if(!chosen&&+e.target.value)doors.value=String(usualDoors(cmValue(e.target.value)))})
 }
 if(orig){
 R('deletePiece').onclick=()=>{dialog.close();change(()=>room.items=room.items.filter(x=>x!==t),true)}
 R('copyPiece').onclick=()=>{if(room.items.length>=16)return notify('Up to 16 pieces per room');dialog.close();change(()=>room.items.push({...t,id:Date.now()}),true)}
 }
 }
 // "What do you want to fit?" One short form, straight to an answer.
 // The sizes you last asked about. Starts with a wardrobe whose doors hit the bed.
 let last=null
 try{const s=JSON.parse(localStorage.spacedAsk||'null');if(s&&catalog[s.kind]&&s.size?.length===3&&s.room?.length===2&&[...s.size,...s.room].every(n=>n>0&&n<=1500))last=s}catch{}
 const spec=()=>last||{kind:'wardrobe',size:[150,60,210],room:[305,305],bed:5}
 // Straight into the room with the answer showing. The sizes are one tap away.
 function tryFit(q=spec()){
 const bed=beds[q.bed]||beds[0],piece={...item(q.kind,2),size:q.size,...q.kind==='wardrobe'&&{doors:usualDoors(q.size[0])}}
 if(q.kind==='custom')piece.name='New piece'
 home.syncRoom(room);home.detach();selected=null;history=[]
 room={name:'My room',size:[...q.room,270],theme:0,mode:0,door:Math.min(85,Math.floor(q.room[0]*.45)),right:false,ask:2,items:[...bed[1]?[{...item('bed',1),size:[bed[1],bed[2],110],style:1}]:[],piece]}
 flat=false;proud=2
 open();change(()=>{},true)
 }
 const beds=[['No bed',0,0],['Single bed',99,198],['Double bed',137,198],['Queen bed',153,204],['King bed',183,204],['Extra large king',193,208]]
 function quickFit(){
 const kinds=['wardrobe','bed','sofa','desk','table','fridge','drawers','custom']
 const asked=room.items.find(t=>t.id===room.ask),start=asked&&where()==='rooms'?{kind:asked.kind,size:asked.size,room:room.size.slice(0,2),bed:spec().bed}:spec()
 let kind=start.kind
 const cell=(name,cm,label)=>'<label>'+label+'<input name="'+name+'" type="number" inputmode="decimal" step="any" min="'+displayNumber(20)+'" max="'+displayNumber(1500)+'" required value="'+displayNumber(cm)+'"></label>'
 const fields=(w=start.room,p=null)=>{
 const size=p||(kind===start.kind?start.size:kind==='wardrobe'?[150,60,210]:catalog[kind].slice(1,4))
 return ['<div class="two">'+cell('rw',w[0],'Wide')+cell('rd',w[1],'Long')+'</div>','<div class="dims">'+['Width','Depth','Height'].map((l,i)=>cell('p'+i,size[i],l)).join('')+'</div>']
 }
 modal('What do you want to fit?',`<div class="kinds" role="group" aria-label="Piece">${kinds.map(k=>'<button type="button" data-kind="'+k+'" aria-pressed="'+(k===kind)+'">'+icon(catalog[k][4])+(k==='drawers'?'Drawers':k==='custom'?'Other':catalog[k][0])+'</button>').join('')}</div>
 <div class="unitRow" role="group" aria-label="Units">${['cm','in','ft'].map(k=>'<button type="button" data-unit="'+k+'" aria-pressed="'+(k===unit)+'">'+k+'</button>').join('')}</div>
 <div id="pieceSize"></div><button type="button" class="light photoButton" id="photoPiece">${icon('camera')}Measure it with a photo</button>
 <h3>Your room</h3><div id="roomSize"></div>
 <label>Already in it<select name="bed">${beds.map(([l],i)=>'<option value="'+i+'" '+(i===start.bed?'selected':'')+'>'+l+'</option>').join('')}</select></label>`,f=>{
 const n=k=>cmValue(f.get(k))
 last={kind,size:[n('p0'),n('p1'),n('p2')],room:[cmValue(f.get('rw'),true),cmValue(f.get('rd'),true)],bed:+f.get('bed')}
 try{localStorage.spacedAsk=JSON.stringify(last)}catch{}
 tryFit()
 },'See if it fits')
 const box=$('#pieceSize'),floorBox=$('#roomSize')
 const now=names=>names.map(k=>{const el=dialog.querySelector('[name='+k+']');return el?cmValue(el.value):0})
 const fill=(w,p)=>{const [a,b]=fields(w,p);floorBox.innerHTML=a;box.innerHTML=b}
 fill()
 dialog.querySelectorAll('.kinds button').forEach(b=>b.onclick=()=>{
 kind=b.dataset.kind
 dialog.querySelectorAll('.kinds button').forEach(q=>q.setAttribute('aria-pressed',String(q===b)))
 fill(now(['rw','rd']))
 dialog.querySelector('[name=bed]').value=kind==='bed'?'0':dialog.querySelector('[name=bed]').value
 })
 dialog.querySelectorAll('[data-unit]').forEach(b=>b.onclick=()=>{
 const w=now(['rw','rd']),p=now(['p0','p1','p2'])
 setUnit(b.dataset.unit)
 dialog.querySelectorAll('[data-unit]').forEach(q=>q.setAttribute('aria-pressed',String(q===b)))
 fill(w,p)
 })
 $('#photoPiece').onclick=()=>photoMeasure({axes:[0,2,1],what:kind==='bed'?'the floor beside it':'the front of it',done(sizes){
 sizes.forEach((cm,i)=>{if(cm)dialog.querySelector('[name=p'+i+']').value=displayNumber(cm)})
 }})
 }
 function saveRoom(){
 try{
 const copy=[structuredClone(room),...saved.filter(r=>r.name!==room.name)]
 localStorage.spacedRooms=JSON.stringify(copy);saved=copy;checkmark(R('saveRoom'));celebrate(R('saveRoom'));notify('Room saved')
 }catch{notify('This browser won’t let us save')}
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
 if(a.startsWith('layout')){
 const was=list,from=room.manual?-1:room.mode
 change(()=>room.mode=n,true)
 if(n!==from&&list.length===was.length&&!differs(list,was))notify(miss?'It doesn’t fit in any layout.':'This is the only good layout for this room.')
 return
 }
 if(['loadRoom','sample','empty'].some(k=>a.startsWith(k)))home.detach()
 if(a.startsWith('loadRoom')){dialog.close();return change(()=>room=structuredClone(saved[n]))}
 switch(a){
 case 'home':go('rooms');break
 case 'pack':go('packing');break
 case 'sync':sync.open();break
 case 'photo':case 'blueprint':photo(a==='blueprint',{modal,dialog,edit,size,B});break
 case 'settings':hub.settings();break
 case 'tips':modal('Room planner','<p>Set the usable size and entry square, then add furniture. On compatible phones, Measure can capture dimensions with AR.</p><p>Layout 1, 2 and 3 are three different ways to arrange the same furniture.</p><p>Use Floor plan to drag or tap to select. Turn rotates the selected piece. Position sets exact wall distances. Choose a suggestion to reset manual moves. Undo restores the last change.</p><p>Rectangular estimates only. The 50 cm check is a design hint. Check actual doors, paths and obstructions. Walls are cut away and accessories are illustrative.</p>');break
 case 'returnHouse':if(!home.isEditing()){back();break}home.enter(room,!home.isEditing());render();break
 case 'housePlan':if(!home.isEditing())home.use(false);home.enter(room);render();break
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
 case 'fitting':quickFit();break
 case 'orbit':case 'floor':flat=a==='floor';render();break
 case 'night':change(()=>room.night=!room.night);break
 case 'rug':change(()=>room.rug=!room.rug);break
 case 'capture':{
 const url=engine.snapshot()
 modal('Room picture','<img width="100%" alt="Current room view" src="'+url+'"><a class="downloadRoom" download="Spaced-room.png" href="'+url+'">Download PNG</a>')
 break
 }
 case 'rotateMap':case 'position':case 'editMap':adjust(a);break
 case 'circle':circle=!circle;render();notify(circle?'The blue circle is the biggest open space on your floor.':'Open space hidden');break
 case 'snap':snap=!snap;render();notify('Furniture now moves '+lengthText(snap?5:1)+' at a time'+(snap?'':', for exact spots')+'.');break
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
 document.addEventListener('click',e=>{if(e.target.closest('[data-start]'))go('start');else if(e.target.closest('[data-back]'))back()})
 for(const change of ['hashchange','popstate'])window.addEventListener(change,()=>{if(dialog.open)dialog.close();if(where()==='start')trail.length=0;switchMode(where())})
 switchMode(where())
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
 inspector.forEach(b=>setInspector(b,false))
 mobile.matches?$('#mapActions').after($('#studioTabs')):$('#workbench').before($('#studioTabs'))
 }
 floatingTools($('#room'),icon,icons)
 tabs();mobile.addEventListener('change',tabs)
 window.addEventListener('pagehide',()=>home.syncRoom(room))
 document.addEventListener('visibilitychange',()=>{if(document.hidden)home.syncRoom(room)})
 // Links to the old demo house still open it.
 if(!location.hash&&/[?&]house=demo/.test(location.search)){switchMode('rooms');home.enter(room,true)}
 return {go}
}
