import {lengthText,lengthField,cmValue} from './units.js'
import {quickTour} from './studio-tools.js'
import {walkHouse} from './house-walk.js'
import {starterHouse} from './starter.js'
import {mark} from './motion.js'
import {showLevel} from './level-view.js'
import {footprint,route,walls,placed,improve} from './routes.js'
import {overlaps,catalog,bounds} from './layout.js'
const uses=['Bedroom','Bathroom','Living','Kitchen','Hall','Study','Other','Balcony','Stairwell','Nursery']
const colors=['#e1f3e9','#daedf8','#fff0db','#f6e8da','#eeeef2','#eae5fb','#ebf1ee','#ceeadd','#f8e7d3','#f8dfea']
const empty=(name,x,z,w,d,uid)=>({name,use:name,x,z,uid,items:[],size:[w,d,270],theme:0,mode:0,door:0})
export function homeEditor({$,icons,esc,dialog,modal,notify,icon,openRoom}){
 let perspective=true,viewer,overview=false,landing=false
 function closeView(){viewer?.dispose();viewer=null}
 dialog.addEventListener('close',()=>{if(!dialog.open)closeView()})
 let active="",wall=0
 let home,index=0,undo=[],image=null,drawing=false,notice=''
 let floors=[],level=0
 let target=null,openDesign,replaceDrawing=false
 const button=(a,label,c='light')=>'<button class="'+c+'" type="button" data-house="'+a+'">'+label+'</button>'
 // The sample house and your own house are kept apart. Making a small house from
 // one room must never replace the two-floor sample.
 let demo=new URLSearchParams(location.search).get('house')==='demo'
 const storageKey=()=>demo?'spacedDemoLevels':'spacedLevels'
 function use(sample){
 if(demo===sample)return
 if(home)persist()
 demo=sample;home=null;floors=[];level=index=0;undo=[];target=image=null
 }
 function persist(){
 try{floors[level]=home;localStorage[storageKey()]=JSON.stringify({floors,level});if(!demo)localStorage.spacedHouse=JSON.stringify(floors[0])}catch{notify('Browser storage unavailable. Keep this page open.')}
 }
 function initialize(room,start){
 if(home)return
 try{const saved=JSON.parse(localStorage[storageKey()]||'null');if(saved?.floors?.[saved.level]&&(!demo||saved.floors.length>1)){level=saved.level;floors=saved.floors;home=floors[level];return}}catch{}
 if(!demo)try{home=JSON.parse(localStorage.spacedHouse||'null')}catch{}
 if(!home&&(start||demo)){floors=starterHouse();home=floors[0]}
 if(!home){
 const bedroom={...structuredClone(room),x:0,z:0,uid:1,use:'Bedroom'}
 const [w,d]=room.size
 home={rooms:[bedroom,empty('Bathroom',0,d,Math.min(200,w),180,2)],doors:{},width:75,side:'either',start:1}
 if(w>=360){
 const bath=home.rooms[1]
 const hall=empty('Hall',200,d,w-200,180,3)
 home.rooms.push(hall)
 const furnish=(q,specs)=>{
 q.manual=[]
 for(const [kind,x,z,rotation] of specs){
 const [name,w,d,h]=catalog[kind],item={name,kind,id:q.items.length,style:0,size:[w,d,h]}
 q.items.push(item);q.manual.push({...bounds(item,x,z,rotation),kind})
 }
 }
 bath.floor=2;bath.wallColor='#a7cfc7'
 furnish(bath,[['shower',0,90,2],['sink',105,131,2]])
 hall.rug=true
 furnish(hall,[['plant',w-250,115,0]])
 }
 }
 }
 function remember(){
 undo.push(structuredClone(home));if(undo.length>15)undo.shift()
 }
 function valid(r,i){
 return r.x>=0&&r.z>=0&&r.x+r.size[0]<=3000&&r.z+r.size[1]<=3000&&!home.rooms.some((q,j)=>i!==j&&overlaps(footprint(q),footprint(r)))
 }
 function syncRoom(current){
 if(target!=null){
 const i=home.rooms.findIndex(r=>r.uid===target)
 const r=home.rooms[i]
 if(r){
 const copy={...structuredClone(current),uid:r.uid,use:r.use,x:r.x,z:r.z}
 if(!valid(copy,i))return false
 if(JSON.stringify(copy)===JSON.stringify(r))return true
 remember();home.rooms[i]=copy;index=i;persist()
 }
 }
 return true
 }
 function enter(current,start=false){
 active="";wall=0;perspective=true;drawing=replaceDrawing=false
 initialize(current,start)
 openDesign=structuredClone(current)
 if(!syncRoom(current))return notify('Room overlaps its neighbour. Adjust its size before returning.')
 landing=start||target!=null
 overview=start&&floors.length>1
 target=null
 persist();show()
 }
 function show(){
 closeView()
 const r=home.rooms[index],path=route(home),{segments,doors}=walls(home)
 const W=Math.max(...home.rooms.map(r=>r.x+r.size[0]),image?.w||0),D=Math.max(...home.rooms.map(r=>r.z+r.size[1]),image?.d||0)
 const w=W+(drawing?350:0),d=D+(drawing?300:0),u=Math.max(w,d)/390
 const tag=(x,y,t,f)=>`<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${f}" font-weight="800" fill="#153e3e" stroke="#fff" stroke-width="${u*3}" paint-order="stroke">${esc(t)}</text>`
 const art=home.rooms.map((s,i)=>{
 const [a,b]=s.size
 const f=Math.min(16*u,a/Math.max(4,s.name.length*.7+1),b*.2)
 return `<g data-zone="${i}" transform="translate(${s.x} ${s.z})"><rect width="${a}" height="${b}" opacity="${image?.45:1}" fill="${colors[uses.indexOf(s.use)]}"/>${placed(s).map(p=>`<rect x="${p.x}" y="${p.z}" width="${p.w}" height="${p.d}" rx="4" stroke="#466565" stroke-width="${u}" fill="${p.kind==='bed'?'#81b39e':'#c0d1c9'}"/>`).join('')}${i===index?`<rect x="4" y="4" width="${Math.max(0,a-8)}" height="${Math.max(0,b-8)}" fill="none" stroke="#25a984" stroke-width="${u*4}"/>`:''}${tag(a/2,b/2-f*.42,s.name,f)}${tag(a/2,b/2+f*.87,a+' × '+b,Math.min(f*.84,a/8))}</g>`
 }).join('')
 const incomplete=home.rooms.some(s=>placed(s).length!==s.items.length)
 const line=path.points?.map(p=>p.join(',')).join(' ')
 const shape=`<svg id="building" xmlns="http://www.w3.org/2000/svg" viewBox="-10 -10 ${w+20} ${d+20}">${image?`<image href="${image.src}" width="${image.w}" height="${image.d}"/>`:''}${art}
 <g pointer-events="none">${segments.map(s=>`<path stroke="#214440" stroke-width="${u*3.5}" d="M${s.x} ${s.z}l${s.w} ${s.d}"/>`).join('')}
 ${line?`<polyline points="${line}" fill="none" stroke="#09af88" stroke-width="${home.width}" opacity=".19" stroke-linecap="square" stroke-linejoin="miter"/><polyline points="${line}" fill="none" stroke="#046c5b" stroke-width="${u*4}" stroke-linecap="round" stroke-linejoin="round"/>${[path.points[0],path.points.at(-1)].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${7*u}" fill="#007961" stroke="white" stroke-width="${2*u}"/>`).join('')}`:''}</g></svg>`
 const opts=uses.map(v=>'<option '+(r.use===v?'selected':'')+'>'+v+'</option>').join('')
 const input=(name,val,title,min=0,max=3000)=>title.includes('(cm)')?lengthField(name,val,title,min,max):'<label>'+title+'<input name="'+name+'" type="number" min="'+min+'" max="'+max+'" required value="'+val+'"></label>'
 wall=Math.min(wall,Math.max(0,doors.length-1))
 const tools=[['rooms','Rooms','house'],['doors','Doors','door-closed'],['access','Access','waypoints'],['levels','Floors','layers'],['files','Plans','grid-2x2']]
 modal('House plan',`<div class="house${landing?" landing":""}${overview?" overview":""}"><div class="levelBar"><select id="level" aria-label="Floor">${floors.length>1?'<option value="-1" '+(overview?"selected":"")+'>All floors</option>':""}${floors.map((v,i)=>'<option value="'+i+'" '+(!overview&&i===level?'selected':'')+'>'+esc(v.label||('Floor '+(i+1)))+'</option>').join('')}</select>${button('undo','Undo')}<button type="button" class="light floorAdd" data-house="levelAdd">${icon('plus')}Add floor</button>${!overview&&floors.length>1?'<button type="button" class="light floorDrop" data-house="levelDelete">'+icon('trash-2')+'<span>Delete floor</span></button>':''}<div class="levelSwitch">${button('perspective','3D')}${button('plan','Plan')}</div></div>${!demo&&floors.length<2?'<button type="button" class="light sampleHouse" data-house="sample">'+icon('layers')+'See the 2-floor sample house</button>':''}<div class="mapStage">${shape}<div id="levelScene" hidden></div><button type="button" class="walkAll" data-house="walkAll">Walk house</button><button type="button" class="labelToggle" data-house="labels" aria-pressed="true">Hide labels</button><div class="levelNote" hidden>Tap a room to open it</div></div><div class="homeTools">${button('draw',drawing?'Cancel draw':'Draw room')}${button('add','Add room')}</div>
 <button type="button" class="routeStatus" data-fold="access"><span>Bathroom access</span><b>${line?lengthText(path.length)+' · '+lengthText(home.width):esc(path.message)}</b></button>
 <div class="houseTabs">${tools.map(([k,label,i])=>'<button type="button" aria-expanded="false" aria-controls="fold-'+k+'" data-fold="'+k+'">'+icon(i)+label+'</button>').join('')}</div>
 <div class="houseBody">
 <section hidden id="fold-access" class="routePanel"><h3>Bed to bathroom</h3>
 <div class="${line?'good':'bad'}" role="status"><strong>${line?'Route found · '+(path.length/100).toFixed(2)+' m':path.message}</strong><small>${incomplete?'Some items are unplaced and excluded. ':''}Estimate only. Check doors, turns and fixtures.</small></div>
 <label>Clear width</label><div class="homeTools">${[60,75,90].map(n=>button('width'+n,lengthText(n),home.width===n?'dark':'light')).join('')}</div>
 <label><input type="checkbox" id="guard" ${home.guard!==false?'checked':''}> Protect the route while furnishing</label>
 
 <details><summary>Bed &amp; route settings</summary><small>Protection blocks furniture edits that remove a route. Walls and doors can still affect access.</small><label>Starting room<select id="fromRoom">${home.rooms.map((s,i)=>placed(s).some(v=>v.kind==='bed')?'<option value="'+s.uid+'" '+(s.uid===home.start?'selected':'')+'>'+esc(s.name)+'</option>':'').join('')}</select></label>
 <label>Bedside<select id="side">${['Either side','Left or top','Right or bottom'].map((s,i)=>'<option value="'+['either','low','high'][i]+'" '+(home.side===['either','low','high'][i]?'selected':'')+'>'+s+'</option>').join('')}</select></label></details>
 ${button('improve','Try a shorter route','primary')}${notice?'<small>'+esc(notice)+'</small>':''}</section>
 <section hidden id="fold-levels">${button(demo?'mine':'sample',demo?'Go to my own house':'See the 2-floor sample house')}${button('levelAdd','Add floor','primary')}<label>Name<input id="levelLabel" maxlength="32" value="${esc(home.label||('Floor '+(level+1)))}"></label>${button('renameFloor','Rename')}${button('levelDelete','Delete this floor')}<p>Each level has an independent map and route check. Align matching stairs on two adjacent levels to walk between them. Routes stay on one level.</p></section>
 <section hidden id="fold-rooms"><div class="houseRooms">${home.rooms.map((q,i)=>button('room'+i,esc(q.name),index===i?'dark':'light')).join('')}</div>
 ${button('furnish','Furnish '+esc(r.name),'primary')}
 <details><summary>Copy furniture</summary>${button('bring','Copy furniture from '+esc(openDesign.name))}<small>Copying replaces the selected room’s furniture. Use Undo to restore it.</small></details>
 <details id="roomMetrics"><summary>Size, position &amp; name</summary><label>Name<input maxlength="32" name="rname" value="${esc(r.name)}" required></label><label>Room type<select name="use">${opts}</select></label>
 <div class="pair">${input('rx',r.x,'Left (cm)')}${input('rz',r.z,'Top (cm)')}${input('rw',r.size[0],'Width (cm)',50,1500)}${input('rd',r.size[1],'Depth (cm)',50,1500)}</div>
 <div class="homeTools">${button('update','Apply room','dark')}${button('remove','Remove')}</div></details>
 </section><section hidden id="fold-doors"><details><summary>How openings work</summary><small>Touching rooms get a centred opening. Set width to zero for a solid wall. For an L-shaped space, draw two adjoining rectangles and use Open wall to connect them. Furniture stays within each rectangle.</small></details>
 ${doors.length?'<label>Shared wall<select id="sharedWall">'+doors.map((g,i)=>'<option value="'+i+'" '+(i===wall?'selected':'')+'>'+esc(home.rooms[g.a].name)+' / '+esc(home.rooms[g.b].name)+'</option>').join('')+'</select></label>':''}
 ${doors.map((g,i)=>'<div class="wallFields" '+(i===wall?'':'hidden')+'>'+'<div class="pair">'+input('door'+i,g.width,'Width (cm)',0,g.max)+input('offset'+i,g.offset,'Offset (%)',0,100)+'</div>'+button('merge'+i,'Open wall · '+lengthText(g.max))+'</div>').join('')}
 ${doors.length?button('doors','Apply openings','primary'):'<p>No shared walls yet.</p>'}
 </section><section hidden id="fold-files">${button('export','Export floor plan','primary')}<h3>Trace a blueprint</h3><small>Draw over an image. Reloading clears it.</small>
 ${input('scale',image?.w||W,'Image width (cm)',50,3000)}<input type="file" id="trace" accept="image/png,image/jpeg">
 <div class="homeTools">${button('scale','Set scale')}${button('hide','Hide image')}</div>
 ${button('traceNew','Trace a fresh house')}<small>First rectangle replaces this floor. Undo to restore.</small>
 </section></div></div>`)
 dialog.scrollTop=0
 const root=dialog.querySelector('.house'),svg=$('#building'),form=dialog.querySelector('form')
 const row=form.querySelector('.row')
 if(landing){
 row.querySelector('h2').innerHTML=mark+'Spaced'
 row.querySelector('h2').tabIndex=-1
 row.querySelector('h2').focus({preventScroll:true})
 const close=row.querySelector('[data-a=close]')
 close.innerHTML='Studio';close.setAttribute('aria-label','Open room studio')
 for(const [key,label,glyph] of [['pack','Packing','boxes'],['library','Projects','folder-open'],['settings','Settings','settings']]){
 const b=document.createElement('button')
 b.type='button';b.title=label;b.setAttribute('aria-label',label);b.innerHTML=icon(glyph)
 b.onclick=()=>{closeView();dialog.close();document.querySelector('#roomNav [data-room='+key+']').click()}
 close.before(b)
 }
 if(overview){
 quickTour(row,close,icon,icons)
 const dock=document.createElement('div')
 dock.className='tourDock'
 const walk=root.querySelector('.walkAll')
 walk.innerHTML=icon('move-3d')+'Walk house'
 close.innerHTML=icon('bed-double')+'Room studio'
 dock.append(walk,close)
 root.append(dock)
 root.querySelector('.levelBar').append(root.querySelector('.labelToggle'))
 }
 icons()
 }
 if(!overview&&floors.length>1){
 const back=document.createElement('button')
 back.type='button'
 back.className='houseBack'
 back.setAttribute('aria-label','Back to all floors')
 back.innerHTML=icon('arrow-left')+'Back'
 back.onclick=()=>{landing=true;switchFloor(-1)}
 if(landing)row.querySelector('h2').replaceWith(back)
 else row.prepend(back)
 icons()
 }
 form.onsubmit=e=>e.preventDefault()
 const controls=root.querySelector('.houseTabs'),body=root.querySelector('.houseBody')
 const host=$('#levelScene'),note=root.querySelector('.levelNote')
 function visit(i,fly){
 if(!dialog.open||!root.isConnected)return
 index=i
 const q=home.rooms[i]
 target=q.uid
 closeView()
 dialog.close()
 openRoom(structuredClone(q),fly)
 if(fly&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const model=$('#model')
 model.animate([{transform:'scale(.91)',opacity:.72},{transform:'none',opacity:1}],{duration:240,easing:'ease-out'})
 }
 }
 function syncView(){
 const want=perspective&&!active&&!drawing
 if(want&&!viewer){
 try{
 host.hidden=false
 note.textContent=overview?'Tap a floor to look inside':'Tap a room to open it'
 viewer=showLevel(host,home,i=>overview?switchFloor(i):visit(i,true),overview?floors:null)
 }catch(err){
 if(overview){overview=false;show();return}
 closeView();perspective=false;notify('3D unavailable. Use the floor plan.')
 }
 }else if(!want)closeView()
 svg.hidden=!!viewer
 svg.style.display=viewer?'none':''
 host.hidden=note.hidden=!viewer
 for(const b of root.querySelectorAll('.levelSwitch button')){
 b.setAttribute('aria-pressed',String((b.dataset.house==='perspective')===!!viewer))
 }
 }
 function fold(key,animate=true){
 const stage=svg.parentElement
 const old=stage.getBoundingClientRect(),before=controls.getBoundingClientRect()
 active=key
 root.classList.toggle('expanded',!!active)
 if(animate)body.scrollTop=0
 root.classList.toggle('drawing',drawing)
 for(const b of root.querySelectorAll('[data-fold]'))b.setAttribute('aria-expanded',String(b.dataset.fold===active))
 for(const section of body.children)section.hidden=section.id!=='fold-'+active
 if(active==='rooms'){
 const list=body.querySelector('.houseRooms'),chosen=list.querySelector('.dark')
 if(chosen)list.scrollLeft=chosen.offsetLeft-list.offsetLeft-10
 }
 syncView()
 if(!animate||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const now=stage.getBoundingClientRect()
 const opts={duration:250,easing:'cubic-bezier(.2,.8,.25,1)'}
 const dy=before.top-controls.getBoundingClientRect().top
 const scale=Math.min(old.width,old.height)/Math.max(1,Math.min(now.width,now.height))
 svg.getAnimations().forEach(a=>a.cancel())
 stage.style.overflow='visible'
 const motion=(viewer?host:svg).animate([{transform:'translateY('+(old.top+old.height/2-now.top-now.height/2)+'px) scale('+scale+')'},{transform:'none'}],opts)
 motion.onfinish=()=>{stage.style.overflow=''}
 for(const el of [controls,root.querySelector('.homeTools'),root.querySelector('.routeStatus')]){
 el.getAnimations().forEach(a=>a.cancel())
 if(dy)el.animate([{transform:'translateY('+dy+'px)'},{transform:'none'}],opts)
 }
 body.getAnimations().forEach(a=>a.cancel())
 if(active)body.animate([{transform:'translateY('+Math.max(14,dy)+'px)',opacity:0},{transform:'none',opacity:1}],opts)
 }
 fold(active,false)
 
 const field=n=>form.elements.namedItem(n)
 function selectWall(i){
 wall=i
 $('#sharedWall').value=String(i)
 root.querySelectorAll('.wallFields').forEach((el,j)=>el.hidden=j!==i)
 }
 if(doors.length)$('#sharedWall').onchange=e=>selectWall(+e.target.value)
 function commit(fn){remember();notice='';fn();persist();show()}
 function add(q){
 if(replaceDrawing){
 if(q.x+q.size[0]>3000||q.z+q.size[1]>3000)return notify('Stay within 30 m')
 active='rooms';return commit(()=>{home.rooms=[q];home.doors={};home.start=q.uid;index=0;replaceDrawing=drawing=false})
 }
 if(home.rooms.length>=12)return notify('12 rooms maximum')
 if(!valid(q,-1))return notify('Keep rooms separate and inside 30 m')
 active='rooms';commit(()=>{index=home.rooms.push(q)-1;drawing=false})
 $('#roomMetrics').open=true
 body.scrollTop=$('#roomMetrics').offsetTop-body.offsetTop
 }
 function next(x,z,a,b){const q=empty('Other',x,z,a,b,Date.now());q.name='Room '+(home.rooms.length+1);return q}
 if(drawing){
 $('#building').insertAdjacentHTML('beforebegin','<p>Drag from corner to corner · Min '+lengthText(50)+'</p>')
 if(replaceDrawing){
 svg.querySelectorAll('g').forEach(g=>g.remove())
 svg.previousElementSibling.textContent='Trace the first room. This will replace the house. Undo restores it.'
 }
 const coord=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 function snap(v,k){
 const edges=home.rooms.flatMap(r=>k?[r.z,r.z+r.size[1]]:[r.x,r.x+r.size[0]])
 const edge=edges.sort((a,b)=>Math.abs(v-a)-Math.abs(v-b))[0]
 return Math.abs(v-edge)<12*u?edge:Math.max(0,Math.round(v/5)*5)
 }
 svg.style.touchAction='none'
 svg.onpointerdown=e=>{
 const p=coord(e),x=snap(p.x,0),z=snap(p.y,1)
 const rect=document.createElementNS(svg.namespaceURI,'rect');svg.append(rect);rect.setAttribute('fill','#14b89d66')
 svg.setPointerCapture(e.pointerId)
 let q
 svg.onpointermove=e=>{
 const end=coord(e),a=snap(end.x,0),b=snap(end.y,1)
 q=next(Math.min(x,a),Math.min(z,b),Math.abs(a-x),Math.abs(b-z))
 for(const [name,n] of Object.entries({x:q.x,y:q.z,width:q.size[0],height:q.size[1]}))rect.setAttribute(name,n)
 }
 svg.onpointerup=()=>{svg.onpointermove=null;rect.remove();if(q&&Math.min(...q.size)>=50&&Math.max(...q.size)<=1500)add(q);else notify('Draw a room between 50 and 1500 cm per side')}
 svg.onpointercancel=()=>{svg.onpointermove=null;svg.onpointerup=null;rect.remove()}
 }
 }
 $('#guard').onchange=e=>{home.guard=e.target.checked;persist()}
 function switchFloor(n){
 overview=n===-1
 if(overview){active='';perspective=true;drawing=false;show();return}
 level=n;active="";wall=0;perspective=true;home=floors[n];index=0;image=null;replaceDrawing=drawing=false;undo=[];notice='';persist();show()
 }
 $('#level').onchange=e=>switchFloor(+e.target.value)
 $('#side').onchange=e=>commit(()=>home.side=e.target.value)
 $('#fromRoom').onchange=e=>commit(()=>home.start=+e.target.value)
 $('#trace').onchange=async e=>{
 const file=e.target.files[0];if(!file||!field('scale').reportValidity())return
 try{
 if(!['image/jpeg','image/png'].includes(file.type)||file.size>12000000)throw Error()
 const bmp=await createImageBitmap(file),canvas=document.createElement('canvas')
 canvas.width=Math.min(1440,bmp.width);canvas.height=Math.round(canvas.width*bmp.height/bmp.width)
 if(canvas.height>4000)throw Error()
 canvas.getContext('2d').drawImage(bmp,0,0,canvas.width,canvas.height);bmp.close()
 const w=cmValue(field('scale').value)
 image={w,d:w*canvas.height/canvas.width,src:canvas.toDataURL('image/jpeg',.8)};drawing=true;active='';show()
 }catch{notify('Use a smaller PNG or JPEG under 12 MB')}
 }
 root.onclick=e=>{
 if(host.classList.contains('flying'))return
 const tab=e.target.closest('[data-fold]')
 if(tab){fold(active===tab.dataset.fold?'':tab.dataset.fold);return}
 const zone=e.target.closest('[data-zone]')
 if(zone&&!drawing){index=+zone.dataset.zone;active='rooms';show();return}
 const a=e.target.closest('[data-house]')?.dataset.house
 if(!a)return
 if(a.startsWith('merge')){
 const g=doors[+a.slice(5)]
 return commit(()=>home.doors[g.key]={width:g.max,offset:0})
 }
 if(a.startsWith('room')){index=+a.slice(4);show();return}
 if(a.startsWith('width'))return commit(()=>home.width=+a.slice(5))
 switch(a){
 case 'sample':case 'mine':{const q=openDesign;use(a==='sample');enter(q,a==='sample');break}
 case 'walkAll':walkHouse(floors,overview?0:level,notify);break
 case 'labels':{
 const hidden=host.classList.toggle('noLabels')
 const toggle=root.querySelector('.labelToggle')
 toggle.setAttribute('aria-pressed',String(!hidden))
 toggle.textContent=hidden?'Show labels':'Hide labels'
 break}
 case 'perspective':
 if(viewer){viewer.reset();break}
 perspective=true;drawing=replaceDrawing=false;active='';show();break
 case 'plan':perspective=false;fold('');break
 case 'levelAdd':{
 if(floors.length>=8)return notify('Eight floors maximum')
 // Same walls as the floor below, with empty rooms. Stairs carry on up.
 const below=floors.at(-1),uid=Date.now(),stairs=q=>q.items.filter(t=>t.kind==='stairs')
 floors.push({label:'Floor '+(floors.length+1),width:below.width,side:'either',start:uid,doors:structuredClone(below.doors||{}),rooms:below.rooms.map((q,i)=>{
 const keep=stairs(q),spots=placed(q).filter(b=>keep.some(t=>t.id===b.id))
 return {...structuredClone(q),items:structuredClone(keep),manual:structuredClone(spots),door:0}
 })})
 overview=false
 switchFloor(floors.length-1);notify('Floor '+floors.length+' added. Tap a room to furnish it.');break}
 case 'levelDelete':{
 if(floors.length===1){notify('A house needs one floor');break}
 // A second tap deletes, so one slip can't.
 const b=e.target.closest('[data-house]')
 if(!b.classList.contains('sure')){
 b.classList.add('sure');(b.querySelector('span')||b).textContent='Tap again to delete'
 setTimeout(()=>{if(b.isConnected){b.classList.remove('sure');(b.querySelector('span')||b).textContent=b.classList.contains('floorDrop')?'Delete floor':'Delete this floor'}},4000)
 break
 }
 floors.splice(level,1);level=0;home=floors[0];overview=floors.length>1;switchFloor(overview?-1:0);persist();notify('Floor deleted');break}
 case 'renameFloor':commit(()=>home.label=$('#levelLabel').value.trim());break
 case 'add':add(next(Math.max(...home.rooms.map(s=>s.x+s.size[0])),0,250,300));break
 case 'traceNew':drawing=replaceDrawing=true;show();break
 case 'draw':replaceDrawing=false;drawing=!drawing;active='';show();break
 case 'bring':commit(()=>{r.items=structuredClone(openDesign.items);r.mode=openDesign.mode;r.theme=openDesign.theme;delete r.manual});break
 case 'undo':if(undo.length){home=undo.pop();index=0;notice='';persist();show()}else notify('No changes yet');break
 case 'improve':{
 const better=improve(home)
 if(better)commit(()=>{home.rooms=better;notice='Changed furniture placement. Use Undo to restore.'})
 else{notice='No shorter route found. Try another door position or move furniture.';show()}
 break}
 case 'remove':if(home.rooms.length>1)commit(()=>{home.rooms.splice(index,1);index=0});else notify('Keep one room');break
 case 'doors':
 for(let i=0;i<doors.length;i++){
 const invalid=['door','offset'].map(k=>field(k+i)).find(input=>!input.validity.valid)
 if(invalid){selectWall(i);invalid.reportValidity();return}
 }
 commit(()=>doors.forEach((g,i)=>home.doors[g.key]={width:cmValue(field('door'+i).value),offset:+field('offset'+i).value}))
 break
 case 'update':{
 if(!['rx','rz','rw','rd','rname'].every(k=>field(k).reportValidity()))return
 const q={...r,name:field('rname').value.trim()||'Room',use:field('use').value,x:cmValue(field('rx').value),z:cmValue(field('rz').value),size:[cmValue(field('rw').value),cmValue(field('rd').value),r.size[2]]}
 if(!valid(q,index))return notify('Check overlap or outside wall limits')
 if(String(q.size)!==String(r.size)){delete q.manual;q.door=Math.min(q.door,...q.size)}
 commit(()=>home.rooms[index]=q);break}
 case 'furnish':visit(index,false);break
 case 'hide':image=null;replaceDrawing=drawing=false;show();break
 case 'scale':if(image&&field('scale').reportValidity()){image.d*=cmValue(field('scale').value)/image.w;image.w=cmValue(field('scale').value);show()}break
 case 'export':{
 const clone=svg.cloneNode(true);clone.querySelector('image')?.remove()
 const url=URL.createObjectURL(new Blob([clone.outerHTML],{type:'image/svg+xml'}))
 const l=document.createElement('a');l.href=url;l.download='Spaced-house.svg';l.click();setTimeout(()=>URL.revokeObjectURL(url),30000);break}
 }
 }
 }
 function evaluate(room){
 if(target==null)return null
 const original=home.rooms.find(r=>r.uid===target)
 if(!original)return null
 const copy={...room,uid:target,use:original.use,x:original.x,z:original.z}
 const candidate={...home,rooms:home.rooms.map(r=>r===original?copy:r)}
 const result=route(candidate)
 const openings=walls(candidate).doors.filter(g=>g.width&&[g.a,g.b].some(i=>candidate.rooms[i].uid===target)).map(g=>g.axis?[g.lo-copy.x,g.at-copy.z,g.width,0]:[g.at-copy.x,g.lo-copy.z,0,g.width])
 return {...result,openings,locked:home.guard!==false,width:home.width,local:result.points?.map(([x,z])=>[x-copy.x,z-copy.z])}
 }
 return {enter,use,syncRoom,evaluate,detach(){target=null},isEditing:()=>target!=null}
}

