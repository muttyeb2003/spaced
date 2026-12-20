import {unit,dimensions,displayNumber,cmValue,readForm,setDimension,lengthText} from './units.js'
import {stackNotice,enhanceSheet} from './interactions.js'
import {setupRuler} from './studio-tools.js'
import {mark,roll,celebrate} from './motion.js'
import {vehicleForm} from './vehicles.js'
import {rooms} from './rooms.js'
import {setupMeasure} from './measure.js'
import {createIcons,Settings,Circle,Wallet,CircleDashed,Moon,Camera,BedDouble,Monitor,Armchair,Table2,Sofa,DoorClosed,Lamp,Leaf,LibraryBig,House,Sun,Palette,Maximize2,Box,Boxes,FolderOpen,CircleHelp,Pencil,Plus,Minus,ChevronDown,ChevronRight,Check,CarFront,Luggage,Scan,ScanLine,RotateCcw,Rotate3D,Maximize,Layers,Play,Pause,ArrowLeft,ArrowRight,X,Trash2,Save,Move3d,Package,Grid2x2,Waypoints,CheckCircle2,RefreshCw,MousePointer2,Expand,Minimize,BookOpen,Share2} from 'lucide'
import {viewer} from './scene'
import {pack,vol,grams,turns,reason,clearance,layoutValid} from './pack'
const $=s=>document.querySelector(s),icon=n=>'<i data-lucide="'+n+'"></i>',btn=(a,i,l='',c='')=>'<button type="button" data-a="'+a+'" class="'+c+'" aria-label="'+(l||a)+'">'+icon(i)+l+'</button>'
const icons=()=>createIcons({icons:{Settings,Circle,Wallet,CircleDashed,Moon,Camera,BedDouble,Monitor,Armchair,Table2,Sofa,DoorClosed,Lamp,Leaf,LibraryBig,House,Sun,Palette,Maximize2,Box,Boxes,FolderOpen,CircleHelp,Pencil,Plus,Minus,ChevronDown,ChevronRight,Check,CarFront,Luggage,Scan,ScanLine,RotateCcw,Rotate3D,Maximize,Layers,Play,Pause,ArrowLeft,ArrowRight,X,Trash2,Save,Move3d,Package,Grid2x2,Waypoints,CheckCircle2,RefreshCw,MousePointer2,Expand,Minimize,BookOpen,Share2}})
const colors=['#22b9a0','#ff8346','#a392ef','#f6be48','#4d9ced','#fb7185']
const types=['Car boot','Suitcase','Shipping box','Custom space','Roof box'],presets=[[110,75,50],[68,42,26],[50,40,35],[100,80,60],[175,70,32]]
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const demo=()=>({name:'Weekend getaway',type:0,space:presets[0],items:[
 ['Large suitcase',[70,45,32],'case'],['Carry-on',[55,30,25],'case'],['Travel bag',[40,40,36],'bag'],['Small box',[38,32,25],'parcel']
].map(([name,d,kind],id)=>({name,d,kind,id,color:colors[id],up:false,fragile:false}))})
let undo=[],last
function snapshot(){
 const state=JSON.stringify(plan)
 if(last && state!==last){undo.push(last);if(undo.length>30)undo.shift()}
 last=state
 $('[data-a=undo]').disabled=!undo.length
}
let plan=demo(),packed=[],selected=null,step=0,playing,top=false,store=[]
try{const saved=JSON.parse(localStorage.spaced||'[]');if(Array.isArray(saved))store=saved}catch{}
document.body.innerHTML=`
<header id="packingNav"><nav><strong><b>${mark}</b>Spaced</strong><div></div><button data-room="home">Rooms</button>${btn('plans','folder-open','Plans')}<button data-room="settings" aria-label="Settings">${icon('settings')}</button><button data-a="help" aria-label="Packing help">${icon('circle-help')}</button></nav></header>
<main id="packing"><section class="heading"><div><h1 id="title"></h1>${btn('rename','pencil')}</div><div>${btn('undo','rotate-ccw')}${btn('new','plus','New plan','light')}${btn('save','save','Save plan','dark')}</div></section>
<div id="packReadout"><div><strong id="usedVolume"></strong>%</div><small id="packedCount"></small></div><div class="layout">
<aside><article><div class="row"><h3>Container</h3>${btn('space','pencil','Edit','text')}</div><button id="container" data-a="space"></button>${btn('space','car-front','Find or scan a car boot','text')}</article>
<article class="items"><button data-room="moving" class="light">Moving checklist & QR labels</button>${btn('manifest','layers','Passenger list','text')}<div class="row"><h3>Items <em id="count"></em></h3>${btn('add','plus','Add item','text')}</div><div id="list"></div>
${btn('optimize','boxes','Replay packing','primary')}</article></aside>
<article class="stage"><section id="visual"><div id="scene"></div><div class="toolbar"><div class="switch">${btn('3D','box','3D')}${btn('Top','grid-2x2','Top')}</div><div>${btn('Reset','rotate-ccw')}${btn('Expand','expand')}</div></div>
<div id="status"></div><div id="hint">${icon('move-3d')} Drag to rotate · Scroll or pinch to zoom</div>
<div class="zooms">${btn('Zoom in','plus')}${btn('Zoom out','minus')}</div>
<div id="steps" hidden></div></section><div id="clearance" role="status"></div><footer id="stats"></footer></article></div></main><dialog></dialog><div id="toast" hidden></div>`
let v
try{v=viewer($('#scene'),id=>edit(id))}catch(e){$('#visual').classList.add('flat')
 v={set(space,boxes){$('#scene').innerHTML=mapView(space,boxes)+'<small>Top view · 3D needs WebGL</small>'}}}
function mapView([w,d],boxes){
 return '<svg class="map" viewBox="0 0 '+w+' '+d+'" aria-label="Top view, back edge at the top"><rect width="100%" height="100%" fill="#dce8ee"/>'+boxes.map(b=>'<rect data-a="item'+b.id+'" x="'+b.p[0]+'" y="'+b.p[1]+'" width="'+b.d[0]+'" height="'+b.d[1]+'" fill="'+b.color+'" stroke="white" stroke-width=".45"><title>'+esc(b.name)+'</title></rect>').join('')+'</svg>'
}
function notify(s){
 const toast=$('#toast')
 if(dialog.open)dialog.append(toast)
 stackNotice(toast,s)
}
function thumb(t){
return `<svg class="thumb" viewBox="0 0 52 52" style="background:${t.color}18;color:${t.color}"><g transform="translate(26 26) rotate(-10)" fill="currentColor"><rect x="-6" y="-17" width="12" height="8" rx="3" fill="none" stroke="#354451" stroke-width="2.5"/><rect x="-13" y="-13" width="26" height="29" rx="5"/><path d="M-6 -8v19 M0 -8v19 M6 -8v19" stroke="#0002" stroke-width="2.5" stroke-linecap="round"/><path d="M-8 16v2M8 16v2" stroke="#354451" stroke-width="3"/></g></svg>`
}
function update(reset=false){
 stop();step=0;$('#steps').hidden=true;$('#hint').hidden=false
 snapshot()
 packed=plan.layout||pack(plan.items,plan.space,plan.limit)
 const kg=packed.reduce((sum,t)=>sum+grams(t),0)/1000
 const unknown=packed.filter(t=>!t.kg).length
 const missing=t=>plan.limit&&Math.round(kg*1000)+grams(t)>Math.round(plan.limit*1000)?'Exceeds remaining weight limit':reason(t,plan.space)
 const margins=clearance(packed,plan.space)
 const tight=['width','depth','height'].flatMap((axis,i)=>margins[i]<=2?[axis+' '+lengthText(margins[i])]:[])
 $('#clearance').textContent=packed.length?(tight.length?'Tight fit · '+tight.join(' · ')+'. Check the opening and allow extra room.':'Box estimate · Check the opening, loading path and clearances.'):'Enter usable inside dimensions in centimetres.'
 if(plan.limit||kg){
 const weight=document.createElement('div')
 weight.textContent='Known load '+kg+' kg'+(plan.limit?' / '+plan.limit+' kg':'')+(unknown?' · '+unknown+' missing weights. Total unverified.':'')
 $('#clearance').append(weight)
 }
 $('#clearance').classList.toggle('tight',!!tight.length||!!(plan.limit&&unknown))
 const fit=packed.length,all=plan.items.length,used=packed.reduce((s,t)=>s+vol(t.d),0),capacity=vol(plan.space),percent=Math.round(used/capacity*100)
 roll($('#usedVolume'),String(percent));$('#packedCount').textContent=fit+' of '+all+' packed · '+((capacity-used)/1000).toFixed(1)+' L free'
 $('#title').textContent=plan.name
 $('#container').innerHTML=`<b>${icon(['car-front','luggage','package','box','car-front'][plan.type])}</b><div>${esc(plan.vehicle||types[plan.type])}<small>${dimensions(plan.space)}</small></div>${icon('chevron-right')}`
 $('#count').textContent=all
 $('#list').innerHTML=plan.items.map(t=>`<button data-a="item${t.id}" class="entry">${t.kind==='case'?thumb(t):'<b style="background:'+t.color+'1c;color:'+t.color+'">'+icon(t.kind==='bag'?'luggage':'package')+'</b>'}<div>${esc(t.name)}${t.owner?'<small>'+esc(t.owner)+'</small>':''}<small>${dimensions(t.d)}</small>${packed.some(p=>p.id===t.id)?'':'<small class="warn">Unplaced · '+missing(t)+'</small>'}</div>${icon('pencil')}</button>`).join('')||'<p>Add an item to get started.</p>'
 $('#stats').innerHTML=`<div><b style="--p:${percent}%"></b><div><small>Space used</small><strong>${percent}%</strong></div></div><div><small>Items packed</small><strong>${fit} <span>/ ${all}</span></strong></div><div><small>Free volume</small><strong>${+((capacity-used)/1000).toFixed(1)} L</strong></div>${btn('guide','play','Packing steps','dark')}`
 $('[data-a=guide]').disabled=!fit
 $('#status').className=fit===all?'':'warn'
 $('#status').innerHTML=icon(fit===all?'check-circle-2':'boxes')+(all?fit===all?'All placed':all-fit+' unplaced':'Empty')
 v?.set(plan.space,packed,selected,reset);icons()
}
const dialog=$('dialog')
 dialog.onclose=()=>{const toast=dialog.querySelector('#toast');if(toast)document.body.append(toast)}
function modal(title,content,submit,ok='Done'){
 stop()
 if(dialog.querySelector('#toast'))document.body.append($('#toast'))
 dialog.innerHTML='<form><div class="row"><h2>'+title+'</h2>'+btn('close','x')+'</div>'+content+(submit?'<button class="primary">'+ok+'</button>':'')+'</form>'
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(submit?.(readForm(e.target))!==false)dialog.close()}
 enhanceSheet(dialog,dialog.querySelector('form'));setupRuler(dialog);setupMeasure(dialog);icons();dialog.scrollTop=0;if(!dialog.open)dialog.showModal()
}
function nameField(n){return '<label>Name<input name="name" required maxlength="36" pattern=".*\\S.*" value="'+esc(n)+'"></label>'}
function dims(d){return '<div class="dims">'+['Width','Depth','Height'].map((n,i)=>'<label>'+n+' ('+unit+')<input name="d" required type="number" min="1" max="1500" value="'+displayNumber(d[i])+'"></label>').join('')+'</div>'+'<small>Sizes save in whole cm. Items round up and usable space rounds down.</small>'+btn('measure','scan-line','Measure in AR','light')+'<small>Experimental · Mark corners or measure one edge. Images stay on this device.</small>'}
function weightField(key,title,value){
 return '<label>'+title+' (kg, optional)<input type="number" inputmode="decimal" step="0.001" min="0.001" max="100000" name="'+key+'" value="'+(value||'')+'"></label>'
}
function edit(id){
 let t=plan.items.find(t=>t.id===id),a=t||{d:[30,20,15],name:'',color:colors[plan.items.length%6],kind:'parcel'}
 if(!t&&plan.items.length>=18)return notify('Up to 18 items per plan')
 modal(t?'Edit item':'Add item', nameField(a.name)+'<label>Passenger or destination<input name="owner" maxlength="32" value="'+esc(a.owner||'')+'" placeholder="Optional"></label>'+dims(a.d)+weightField('kg','Item weight',a.kg)+
 '<label>Shape style<select name="kind">'+['parcel','case','bag'].map(k=>'<option '+(a.kind===k?'selected':'')+'>'+k+'</option>').join('')+'</select></label>'+
 '<div class="palette">'+colors.map(c=>'<input type="radio" aria-label="'+c+'" style="background:'+c+'" name="color" value="'+c+'" '+(a.color===c?'checked':'')+'>').join('')+'</div>'+
 [['up','Keep upright'],['fragile','Nothing on top'],['lock','Lock orientation']].map(([k,l])=>'<label><input name="'+k+'" type="checkbox" '+(a[k]?'checked':'')+'>'+l+'</label>').join('')+
 (t?'<div class="row">'+btn('remove','trash-2','Delete','warn')+btn('duplicate','plus','Duplicate')+btn('rotate','rotate-3d','Rotate')+'</div>':''),
 f=>{let o={...Object.fromEntries(f),kg:+f.get('kg'),d:f.getAll('d').map(Number),id:t?.id??Date.now(),up:f.has('up'),fragile:f.has('fragile'),lock:f.has('lock')}
 delete plan.layout;if(t)Object.assign(t,o);else plan.items.push(o);update()},t?'Apply changes':'Add item')
 if(t){
 if(packed.some(b=>b.id===id)){
 const move=document.createElement('button')
 move.type='button';move.className='light';move.textContent='Move in top view'
 move.onclick=()=>moveBox(id)
 dialog.querySelector('.primary').before(move)
 }
 $('[data-a=remove]').onclick=()=>{delete plan.layout;plan.items=plan.items.filter(i=>i!==t);dialog.close();update()}
 $('[data-a=duplicate]').onclick=()=>{if(plan.items.length>=18)return notify('Limit reached');delete plan.layout;plan.items.push({...t,id:Date.now()});dialog.close();update()}
 $('[data-a=rotate]').onclick=()=>{
 let fields=[...dialog.querySelectorAll('[name=d]')],d=fields.map(f=>cmValue(f.value))
 const options=turns(d,$('[name=up]').checked).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const next=options[(options.findIndex(o=>String(o)===String(d))+1)%options.length]
 fields.forEach((f,i)=>setDimension(f,next[i]));$('[name=lock]').checked=true
 }
 }
}
function space(){
 modal('Container','<label>Type<select name="type">'+types.map((s,i)=>'<option value="'+i+'" '+(i===plan.type?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+dims(plan.space)+weightField('limit','Maximum load',plan.limit)+'<p>Use clear inside dimensions. Presets are examples. Check the opening, closed lid and wheel arches. For roof boxes check the vehicle and rack limits separately.</p>',f=>{delete plan.layout;plan.limit=+f.get("limit");plan.type=+f.get('type');plan.vehicle=plan.type?'':f.get('vehicle').trim();plan.space=f.getAll('d').map(Number);update(true)},'Apply changes')
 vehicleForm(dialog,plan,esc)
 $('[name=type]').onchange=e=>dialog.querySelectorAll('[name=d]').forEach((f,i)=>setDimension(f,presets[+e.target.value][i]))
}
const optimize=$('[data-a=optimize]')
function stop(){
 clearInterval(playing);playing=null
 optimize.classList.remove('replaying')
 optimize.removeAttribute('aria-busy')
 optimize.style.removeProperty('--packed')
}
function showStep(n){
 if(optimize.classList.contains('replaying')){
 optimize.style.setProperty('--packed',100*n/packed.length+'%')
 optimize.dataset.count=n+' / '+packed.length
 }
 step=n;let b=packed[n-1]
 v?.set(plan.space,packed.slice(0,n),b.id,false,true)
 $('#steps').hidden=false;$('#hint').hidden=true
 $('#steps').innerHTML=btn('previous','arrow-left')+'<div>'+n+' / '+packed.length+' · '+esc(b.name)+'<small>'+dimensions(b.d)+' · '+dimensions(b.p,', ')+' from left, back, base</small></div>'+btn('next','arrow-right')+btn('exit','x')
 icons()
}
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-a]')?.dataset.a;if(!a)return
 if(a.startsWith('item'))return edit(+a.slice(4))
 if(a.startsWith('load')){plan=structuredClone(store[+a.slice(4)]);dialog.close();update(true)}
 switch(a){
 case 'undo':if(undo.length){last=undo.pop();plan=JSON.parse(last);update(true)}break
 case 'close':dialog.close();break
 case 'save':
 let copy=[structuredClone(plan),...store.filter(t=>t.name!==plan.name)]
 try{localStorage.spaced=JSON.stringify(copy);store=copy;celebrate(document.querySelector('[data-a=save]'));notify('Saved on this device')}catch{notify('Storage unavailable in this browser')}break
 case 'plans':modal('My plans','<p>Saved in this browser. Saving the same name replaces that plan.</p>'+store.map((t,i)=>btn('load'+i,'folder-open',esc(t.name),'light')).join('')+btn('example','luggage','Load weekend example','light'));break
 case 'example':plan=demo();dialog.close();update(true);break
 case 'rename':case 'new':modal(a==='new'?'New plan':'Rename plan',nameField(a==='new'?'':plan.name)+(a==='new'?'<p>Save your current plan first to keep it.</p>':''),f=>{if(a==='new')plan={...demo(),items:[]};plan.name=f.get('name').trim();update(true)});break
 case 'help':modal('How to pack','<p>1. Edit the container and use its smallest clear internal measurements in centimetres.</p><p>2. Add items including handles and wheels. Tap a model to edit, duplicate or rotate it.</p><p>3. The layout recalculates automatically. Replay packing replays the result. Use Packing steps for placement coordinates. Tap a packed item and choose Move in top view to adjust it. Apply edits first. Undo restores previous layouts.</p><p>Optional weight limits apply to known weights only. Enter every weight to check the total. No balance or axle loads are calculated.</p><p>Boxes are rigid and axis-aligned. Free volume may be split into gaps. Unplaced means the solver found no position. Check opening clearance, loading path, weight limits and securing loads yourself. AR is experimental and manual input always works.</p>');break
 case 'manifest':{
 const names=[...new Set(plan.items.map(t=>t.owner||'Unassigned'))]
 modal('Passenger list','<p>Assign a passenger or destination when editing a bag. Weights include entered values only.</p>'+names.map(name=>{
 const items=plan.items.filter(t=>(t.owner||'Unassigned')===name)
 return '<div class="parcel"><strong>'+esc(name)+'</strong><small>'+items.filter(t=>packed.some(p=>p.id===t.id)).length+' / '+items.length+' packed · '+items.reduce((a,b)=>a+grams(b),0)/1000+' kg</small><p>'+items.map(t=>esc(t.name)).join(', ')+'</p></div>'
 }).join(''))
 break}
 case 'space':space();break
 case 'add':edit();break
 case 'Reset':v?.view(top);break
 case 'Top':case '3D':top=a==='Top';v?.view(top);sync();break
 case 'Zoom in':case 'Zoom out':v?.zoom(a==='Zoom in'?1.2:1/1.2);break
 case 'Expand':$('#visual').classList.toggle('full');break
 case 'optimize':delete plan.layout;update(true);if(!packed.length)return notify('No items placed');optimize.classList.add('replaying');optimize.setAttribute('aria-busy','true');showStep(1);playing=setInterval(()=>{if(step>=packed.length){update();notify(packed.length===plan.items.length?'Packing complete':'Replay finished · Some items unplaced')}else showStep(step+1)},680);break
 case 'guide':stop();showStep(1);break
 case 'previous':case 'next':stop();showStep(Math.max(1,Math.min(packed.length,step+(a==='next'?1:-1))));break
 case 'exit':update();break
 }
})
function sync(){document.querySelectorAll('.switch button').forEach(b=>b.classList.toggle('active',b.dataset.a===(top?'Top':'3D')))}
document.addEventListener('unitschange',()=>update())
sync();update(true)
rooms({$,icons,icon,modal,dialog,nameField,dims,esc,notify,stop})
function moveBox(id){
 const boxes=structuredClone(packed),box=boxes.find(b=>b.id===id)
 const [w,d,h]=plan.space
 modal('Move '+esc(box.name),'<p>Drag the highlighted item or enter distances from the left, back and base in '+unit+'. Moving uses the current packed dimensions. Editing items or optimizing resets positions.</p>'+
 mapView(plan.space,boxes)+'<div class="dims">'+['Left','Back','Base'].map((label,i)=>'<label>'+label+'<input required type="number" min="0" step="any" max="'+displayNumber(plan.space[i]-box.d[i])+'" value="'+displayNumber(box.p[i])+'"></label>').join('')+'</div><p role="status"></p>',()=>{
 if(!check())return false
 plan.layout=boxes.sort((a,b)=>a.p[2]-b.p[2]);update()
 },'Keep position')
 const svg=dialog.querySelector('.map'),rect=svg.querySelector('[data-a="item'+id+'"]')
 svg.querySelectorAll('[data-a]').forEach(r=>r.removeAttribute('data-a'))
 svg.append(rect)
 const fields=[...dialog.querySelectorAll('input')],msg=dialog.querySelector('[role=status]')
 function check(){
 box.p=fields.map(f=>cmValue(f.valueAsNumber))
 const ok=fields.every(f=>f.validity.valid)&&layoutValid(boxes,plan.space)
 rect.setAttribute('x',box.p[0]||0);rect.setAttribute('y',box.p[1]||0)
 rect.setAttribute('stroke',ok?'#112e38':'#bf3300');rect.setAttribute('stroke-width',Math.max(w,d)*.009)
 msg.textContent=ok?'Position supported and clear.':'Check boundaries, overlap and full support for every item.'
 dialog.querySelector('.primary').disabled=!ok
 return ok
 }
 fields.forEach(f=>f.oninput=check)
 const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 rect.onpointerdown=e=>{
 const start=point(e),origin=box.p.slice()
 rect.setPointerCapture(e.pointerId)
 rect.onpointermove=e=>{
 const p=point(e)
 ;[p.x-start.x,p.y-start.y].forEach((delta,i)=>fields[i].value=displayNumber(Math.max(0,Math.min(plan.space[i]-box.d[i],Math.round(origin[i]+delta)))))
 check()
 }
 }
 rect.onlostpointercapture=()=>rect.onpointermove=null
 check()
}
if(location.protocol.startsWith('http')&&'serviceWorker' in navigator){
 navigator.serviceWorker.register('./sw.js').catch(()=>notify('Offline setup unavailable. Keep this tab open.'))
}

