import {unit,dimensions,displayNumber,cmValue,readForm,setDimension,lengthText} from './units.js'
import {stackNotice,enhanceSheet} from './interactions.js'
import {setupRuler} from './studio-tools.js'
import {mark,roll,celebrate} from './motion.js'
import {bootOf,carName,carYears,throughOpening} from './vehicles.js'
import {garage,anyCar} from './garage.js'
import {showVerdict} from './verdict.js'
import {setupPhoto} from './photo-measure.js'
import {rooms} from './rooms.js'
import {setupMeasure} from './measure.js'
import {createIcons,Search,Backpack,Baby,Snowflake,Settings,Circle,Wallet,CircleDashed,Moon,Camera,BedDouble,Monitor,Armchair,Table2,Sofa,DoorClosed,Lamp,Leaf,LibraryBig,House,Sun,Palette,Maximize2,Box,Boxes,FolderOpen,CircleHelp,Pencil,Plus,Minus,ChevronDown,ChevronRight,Check,CarFront,Luggage,Scan,ScanLine,RotateCcw,Rotate3D,Maximize,Layers,Play,Pause,ArrowLeft,ArrowRight,X,Trash2,Save,Move3d,Package,Grid2x2,Waypoints,CheckCircle2,RefreshCw,MousePointer2,Expand,Minimize,BookOpen,Share2} from 'lucide'
import {viewer} from './scene'
import {solve,vol,grams,turns,reason,clearance,layoutValid} from './pack'
const $=s=>document.querySelector(s),icon=n=>'<i data-lucide="'+n+'"></i>',btn=(a,i,l='',c='')=>'<button type="button" data-a="'+a+'" class="'+c+'" aria-label="'+(l||a)+'">'+icon(i)+l+'</button>'
const icons=()=>createIcons({icons:{Search,Backpack,Baby,Snowflake,Settings,Circle,Wallet,CircleDashed,Moon,Camera,BedDouble,Monitor,Armchair,Table2,Sofa,DoorClosed,Lamp,Leaf,LibraryBig,House,Sun,Palette,Maximize2,Box,Boxes,FolderOpen,CircleHelp,Pencil,Plus,Minus,ChevronDown,ChevronRight,Check,CarFront,Luggage,Scan,ScanLine,RotateCcw,Rotate3D,Maximize,Layers,Play,Pause,ArrowLeft,ArrowRight,X,Trash2,Save,Move3d,Package,Grid2x2,Waypoints,CheckCircle2,RefreshCw,MousePointer2,Expand,Minimize,BookOpen,Share2}})
const colors=['#22b9a0','#ff8346','#a392ef','#f6be48','#4d9ced','#fb7185']
const types=['Car boot','Suitcase','Shipping box','Custom space','Roof box'],presets=[[110,75,50],[68,42,26],[50,40,35],[100,80,60],[175,70,32]]
const quickBags=[['Large suitcase',[76,50,32],'case','luggage'],['Cabin bag',[55,38,24],'case','luggage'],['Backpack',[50,32,22],'bag','backpack'],['Pram, folded',[80,52,34],'bag','baby'],['Cool box',[58,38,40],'parcel','snowflake'],['Carton',[45,45,40],'parcel','package']]
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
const demo=()=>({name:'Weekend trip',type:0,car:'suzuki-swift-2017',seats:'up',space:[100,67,40],items:[
 ['Large suitcase',[70,45,32],'case'],['Carry-on',[55,30,25],'case'],['Travel bag',[40,40,36],'bag'],['Small box',[38,32,25],'parcel']
].map(([name,d,kind],id)=>({name,d,kind,id,color:colors[id],up:false,fragile:false}))})
let undo=[],last,pages
function snapshot(){
 const state=JSON.stringify(plan)
 if(last && state!==last){undo.push(last);if(undo.length>30)undo.shift()}
 last=state
 $('[data-a=undo]').disabled=!undo.length
}
let plan=demo(),packed=[],left=[],selected=null,step=0,playing,top=false,store=[],longer=0,thinking=0,drawn=false
try{const saved=JSON.parse(localStorage.spaced||'[]');if(Array.isArray(saved))store=saved}catch{}
document.body.innerHTML=`
<header id="packingNav"><nav><button type="button" class="houseBack" data-back>${icon('arrow-left')}Back</button><button type="button" class="logo" data-start aria-label="Spaced, start page"><b>${mark}</b>Spaced</button><div></div><button data-room="home">Rooms</button>${btn('plans','folder-open','Plans')}<button data-room="settings" aria-label="Settings">${icon('settings')}</button><button data-a="help" aria-label="Packing help">${icon('circle-help')}</button></nav></header>
<main id="packing"><section class="heading"><div><h1 id="title"></h1>${btn('rename','pencil')}</div><div>${btn('undo','rotate-ccw')}${btn('new','plus','New','light')}${btn('save','save','Save','dark')}</div></section>
<div class="layout">
<aside><article id="carCard"><button id="container" data-a="car"></button><div id="seats" role="group" aria-label="Back seats">${['Seats up','Folded'].map((l,i)=>'<button type="button" data-a="'+['seatsUp','seatsDown'][i]+'">'+l+'</button>').join('')}</div><button type="button" id="heightNote" data-a="height"></button></article>
<article class="items"><h3>Your bags <em id="count"></em></h3><p id="sampleNote">These are samples. Tap one to change it.</p><div id="list"></div>
${btn('add','plus','Add a bag','primary')}</article></aside>
<article class="stage"><div id="packVerdict" class="verdict" role="status"></div><section id="visual"><div id="scene"></div><div class="toolbar"><div class="switch">${btn('3D','box','3D')}${btn('Top','grid-2x2','Top')}</div><div>${btn('Reset','rotate-ccw')}${btn('Expand','expand')}</div></div>
<div id="hint">Drag to turn it</div>
<div class="zooms">${btn('Zoom in','plus')}${btn('Zoom out','minus')}</div>
<div id="steps" hidden></div></section><div class="packBar"><footer id="stats"></footer>${btn('optimize','play','Watch it pack','primary')}</div></article></div></main><dialog></dialog><div id="toast" hidden></div>`
let v
try{v=viewer($('#scene'),id=>edit(id))}catch(e){$('#visual').classList.add('flat')
 v={set(space,boxes){$('#scene').innerHTML=mapView(space,boxes)+'<small>Top view</small>'}}}
$('#scene').addEventListener('pointerdown',()=>$('#hint').classList.add('gone'),{once:true})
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
// Remember answers, so opening a menu never repeats a search.
const answers=new Map()
function ask(space,ms){
 // A bag that can't get through the opening never counts as packed.
 const c=boot(),able=plan.items.filter(t=>throughOpening(t.d,c))
 const key=JSON.stringify([space,plan.limit||0,able.map(t=>[t.id,t.d,t.up,t.fragile,t.lock,t.kg])])
 let a=answers.get(key)
 if(!a||!a.sure&&a.ms<ms){
 a={...solve(able,space,plan.limit,ms),ms}
 if(answers.size>60)answers.delete(answers.keys().next().value)
 answers.set(key,a)
 }
 // Names and colours can change without changing the answer.
 return {sure:a.sure,ms:a.ms,list:a.list.map(b=>({...plan.items.find(t=>t.id===b.id),d:b.d,p:b.p}))}
}
const boot=()=>anyCar(plan.car)
const shape=()=>{const c=boot();if(!c)return null;const b=bootOf(c);return {d:b.d,fold:b.fold||b.d+60}}
// Put the chosen car's boot into the plan.
function fitBoot(){
 const c=boot()
 if(!c)return
 const b=bootOf(c)
 if(!b.fold)plan.seats='up'
 plan.type=0;plan.vehicle=carName(c)
 plan.space=[b.w,plan.seats==='down'?b.fold:b.d,b.h]
}
function chooseCar(c,keep=false){
 delete plan.layout
 plan.car=c.id;if(!keep)plan.seats='up'
 pages?.go('packing')
 fitBoot();update(!keep)
}
const cars=garage({modal:(...a)=>modal(...a),get dialog(){return $('dialog')},esc,icon,icons,dims:(...a)=>dims(...a),notify,choose:chooseCar,other:()=>space()})
const sameLoad=()=>String(plan.items.map(t=>[t.name,t.d]))===String(demo().items.map(t=>[t.name,t.d]))
const listNames=list=>list.length>2?list.slice(0,-1).map(t=>t.name).join(', ')+' and '+list.at(-1).name:list.map(t=>t.name).join(' and ')
const cm=n=>lengthText(n)

const wait=()=>showVerdict($('#packVerdict'),{state:'busy',title:'Trying every way to pack it'})
function verdict(answer){
 const el=$('#packVerdict'),n=plan.items.length,c=boot(),b=c&&bootOf(c),where=plan.type?'this space':'the boot'
 if(!n)return showVerdict(el,{state:'idle',title:'What are you taking?',text:'Add a bag and we’ll see if it fits.',actions:[['Add a bag',()=>addBag()]]})
 const stuck=c?.opening?plan.items.filter(t=>!throughOpening(t.d,c)):[]
 if(stuck.length)return showVerdict(el,{state:'no',title:listNames(stuck.slice(0,2))+' won’t go through the opening',text:'The boot opening is '+dimensions([Math.floor(c.opening),Math.floor(c.h)])+'.'})
 if(!left.length){
 const spare=clearance(packed,plan.space),tight=['side to side','front to back','under the shelf'].filter((_,i)=>spare[i]<=2)
 const full=Math.round(packed.reduce((s,t)=>s+vol(t.d),0)/vol(plan.space)*100)
 return showVerdict(el,{state:'yes',title:n===1?'It fits':'Everything fits',text:tight.length?'It’s tight '+tight.join(' and ')+', so check with a tape.':full+'% of '+where+' is full.'})
 }
 const big=left.find(t=>reason(t,plan.space)==='Too large for this space')
 const names=left.length>2?left.length+' bags don’t fit':listNames(left)+(left.length>1?' don’t fit':' doesn’t fit')
 const folded=b?.fold&&plan.seats!=='down'?[b.w,b.fold,b.h]:null
 const heavy=plan.limit&&left.some(t=>Math.round(packed.reduce((s,q)=>s+grams(q),0))+grams(t)>Math.round(plan.limit*1000))
 const actions=[]
 let text=''
 if(folded){
 const all=ask(folded,220).list.length===n
 if(all){text='Fold the back seats and '+(n===2?'both':'all '+n)+' fit.';actions.push(['Fold the seats',()=>seats('down')])}
 }
 if(!actions.length&&heavy)text='That would go over your '+plan.limit+' kg limit.'
 else if(!actions.length&&big){
 const long=Math.max(...big.d),most=Math.max(...plan.space)
 text=long>most?big.name+' is '+cm(long)+' long. The longest side here is '+cm(most)+'.':big.name+' is too big, whichever way you turn it.'
 }
 const sure=answer.sure||big||heavy
 // The height is our guess, so say what height would change the answer.
 if(!actions.length&&b?.guessed&&!big&&answer.sure){
 let low=b.h+1,high=80
 const fits=h=>ask([plan.space[0],plan.space[1],h],90).list.length===n
 if(fits(high)){
 while(low<high){const mid=(low+high)>>1;if(fits(mid))high=mid;else low=mid+1}
 text='We guessed '+cm(b.h)+' of height. '+(n===1?'It fits':'They all fit')+' if yours is '+cm(high)+' or more.'
 actions.push(['Set the height',()=>cars.height(c)])
 }
 }
 if(!text)text=sure?'We tried every way to stack '+(n===2?'both':'all '+n)+'.':'There are too many ways to stack '+n+' bags to try them all.'
 if(!sure&&!actions.length)actions.push(['Keep trying',()=>{longer=6000;update()}])
 showVerdict(el,{state:sure?'no':'maybe',title:sure?names:'No way found yet for '+(left.length>2?left.length+' bags':listNames(left)),text,actions})
}

function update(reset=false){
 stop();step=0;$('#steps').hidden=true;$('#hint').hidden=false
 clearTimeout(thinking)
 fitBoot();snapshot()
 const quick=plan.layout?{list:plan.layout,sure:true}:ask(plan.space,longer||36)
 const final=quick.sure||!!longer
 longer=0
 // The quick look can miss a way. Until the full search is done, say so.
 settle(quick,reset,final,drawn&&!final)
 drawn=true
 if(!final){wait();thinking=setTimeout(()=>settle(ask(plan.space,900),reset,true),30)}
}
// hold: update the words now, but leave the bags where they are until we're sure.
function settle(answer,reset,deep,hold=false){
 packed=answer.list
 left=plan.items.filter(t=>!packed.some(b=>b.id===t.id))
 const c=boot(),kg=packed.reduce((sum,t)=>sum+grams(t),0)/1000,unknown=packed.filter(t=>!t.kg).length
 const fit=packed.length,all=plan.items.length,used=packed.reduce((s,t)=>s+vol(t.d),0),capacity=vol(plan.space),percent=Math.round(used/capacity*100)
 $('#title').textContent=plan.name
 const b=c&&bootOf(c)
 $('#container').innerHTML=`<b>${icon(['car-front','luggage','package','box','car-front'][plan.type])}</b><div><strong>${esc(plan.vehicle||types[plan.type])}</strong>${c&&c.from?carYears(c)+'<br>':''}<span class="bootSize">${c?.litres?c.litres+' L, ':''}${dimensions(plan.space)}</span></div><em>Change</em>`
 $('#seats').hidden=!b?.fold
 $('#seats').querySelectorAll('button').forEach((q,i)=>q.setAttribute('aria-pressed',String((plan.seats==='down')===!!i)))
 $('#heightNote').hidden=!c
 $('#heightNote').dataset.a=b?.guessed?'height':'bootSizes'
 $('#heightNote').classList.toggle('quiet',!b?.guessed)
 $('#heightNote').innerHTML=b?.guessed?'The '+cm(b.h)+' height is our guess. <u>Set yours</u>':(c?.noFold&&!b.fold?'The back seats don’t fold. ':'')+'<u>Change the size</u>'
 $('#count').textContent=all
 $('#sampleNote').hidden=!sameLoad()
 $('#list').innerHTML=plan.items.map(t=>`<button data-a="item${t.id}" class="entry${!hold&&left.includes(t)?' out':''}">${t.kind==='case'?thumb(t):'<b style="background:'+t.color+'1c;color:'+t.color+'">'+icon(t.kind==='bag'?'luggage':'package')+'</b>'}<div><strong>${esc(t.name)}</strong>${t.owner?esc(t.owner)+', ':''}${dimensions(t.d)}</div>${!hold&&left.includes(t)?'<em>Out</em>':icon('pencil')}</button>`).join('')||'<p>No bags yet.</p>'
 $('#stats').innerHTML=`<div class="full"><b style="--p:${percent}%"></b><strong><span id="usedVolume"></span>% full</strong></div><strong>${+((capacity-used)/1000).toFixed(0)} L free</strong>${kg||plan.limit?`<strong id="load">${kg}${plan.limit?' of '+plan.limit:''} kg${unknown?'<small>'+unknown+(unknown>1?' bags have':' bag has')+' no weight yet</small>':''}</strong>`:''}<div class="playRow">${btn('guide','layers','Step by step','light')}</div>`
 roll($('#usedVolume'),String(percent))
 $('[data-a=guide]').disabled=!fit;optimize.disabled=!fit
 if(!hold)v?.set(plan.space,packed,{selected,reset,car:shape(),out:left})
 icons()
 if(deep)verdict(answer)
}
function seats(to){delete plan.layout;plan.seats=to;update()}
const dialog=$('dialog')
 dialog.onclose=()=>{const toast=dialog.querySelector('#toast');if(toast)document.body.append(toast)}
function modal(title,content,submit,ok='Done'){
 stop()
 if(dialog.querySelector('#toast'))document.body.append($('#toast'))
 dialog.innerHTML='<form><div class="row"><h2>'+title+'</h2>'+btn('close','x')+'</div>'+content+(submit?'<button class="primary">'+ok+'</button>':'')+'</form>'
 dialog.querySelector('form').onsubmit=e=>{e.preventDefault();if(submit?.(readForm(e.target))!==false)dialog.close()}
 enhanceSheet(dialog,dialog.querySelector('form'));setupRuler(dialog);setupPhoto(dialog,setDimension);setupMeasure(dialog);icons();dialog.scrollTop=0;if(!dialog.open)dialog.showModal()
}
function nameField(n){return '<label>Name<input name="name" required maxlength="36" pattern=".*\\S.*" value="'+esc(n)+'"></label>'}
function dims(d,{labels=['Width','Depth','Height'],photo='it',axes='0,1,2'}={}){
 return '<div class="dims">'+labels.map((n,i)=>'<label>'+n+' ('+unit+')<input name="d" required type="number" min="1" max="1500" value="'+(d[i]===''?'':displayNumber(d[i]))+'"></label>').join('')+'</div>'+(photo?'<button type="button" class="light photoButton" data-a="photoMeasure" data-axes="'+axes+'" data-what="'+photo+'">'+icon('camera')+'Measure with a photo</button>':'')+'<div class="arChoices" hidden><button type="button" class="light" data-a="measure">Measure one edge</button><small></small></div>'
}
function weightField(key,title,value){
 return '<label>'+title+' (kg, optional)<input type="number" inputmode="decimal" step="0.001" min="0.001" max="100000" name="'+key+'" value="'+(value||'')+'"></label>'
}
// One question at a time: a common bag, or your own size.
function addBag(){
 modal('Add a bag','<div class="bagPick">'+quickBags.map((q,i)=>'<button type="button" data-a="quick'+i+'">'+icon(q[3])+'<strong>'+q[0]+'</strong>'+dimensions(q[1])+'</button>').join('')+'</div>'+btn('own','ruler','Type my own size','primary'))
}
function edit(id,preset){
 let t=plan.items.find(t=>t.id===id),a=t||{d:[55,38,24],name:'',color:colors[plan.items.length%6],kind:'case',...preset}
 if(!t&&plan.items.length>=18)return notify('Up to 18 bags per plan')
 modal(t?'Change this bag':'Add a bag', nameField(a.name)+dims(a.d,{photo:'the bag'})+
 '<details class="more"><summary>Weight, colour and rules</summary><label>Whose is it, or where is it going?<input name="owner" maxlength="32" value="'+esc(a.owner||'')+'"></label>'+weightField('kg','Weight',a.kg)+
 '<label>Looks like a<select name="kind">'+[['case','Suitcase'],['bag','Soft bag'],['parcel','Box']].map(([k,l])=>'<option value="'+k+'" '+(a.kind===k?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'+
 '<div class="palette">'+colors.map(c=>'<input type="radio" aria-label="'+c+'" style="background:'+c+'" name="color" value="'+c+'" '+(a.color===c?'checked':'')+'>').join('')+'</div>'+
 [['up','Keep it upright'],['fragile','Nothing on top'],['lock','Don’t turn it']].map(([k,l])=>'<label class="check"><input name="'+k+'" type="checkbox" '+(a[k]?'checked':'')+'>'+l+'</label>').join('')+'</details>'+
 (t?'<div class="row bagActions">'+btn('remove','trash-2','Delete','warn')+btn('duplicate','plus','Copy')+btn('rotate','rotate-3d','Turn')+'</div>':''),
 f=>{let o={...Object.fromEntries(f),kg:+f.get('kg'),d:f.getAll('d').map(Number),id:t?.id??Date.now(),up:f.has('up'),fragile:f.has('fragile'),lock:f.has('lock')}
 delete plan.layout;if(t)Object.assign(t,o);else plan.items.push(o);update()},t?'Save':'Add bag')
 if(t){
 if(packed.some(b=>b.id===id)){
 const move=document.createElement('button')
 move.type='button';move.className='light';move.textContent='Move it by hand'
 move.onclick=()=>moveBox(id)
 dialog.querySelector('.primary').before(move)
 }
 $('[data-a=remove]').onclick=()=>{delete plan.layout;plan.items=plan.items.filter(i=>i!==t);dialog.close();update()}
 $('[data-a=duplicate]').onclick=()=>{if(plan.items.length>=18)return notify('Up to 18 bags per plan');delete plan.layout;plan.items.push({...t,id:Date.now()});dialog.close();update()}
 $('[data-a=rotate]').onclick=()=>{
 let fields=[...dialog.querySelectorAll('[name=d]')],d=fields.map(f=>cmValue(f.value))
 const options=turns(d,$('[name=up]').checked).sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const next=options[(options.findIndex(o=>String(o)===String(d))+1)%options.length]
 fields.forEach((f,i)=>setDimension(f,next[i]));$('[name=lock]').checked=true;dialog.querySelector('.more').open=true
 }
 }
}
// Anything that isn't a car from the list.
function space(){
 const type=plan.car?1:plan.type
 modal('What are you packing?','<label>Type<select name="type">'+types.map((s,i)=>'<option value="'+i+'" '+(i===type?'selected':'')+'>'+s+'</option>').join('')+'</select></label>'+dims(plan.car?presets[type]:plan.space,{photo:'the bottom of it',axes:'0,1'})+weightField('limit','Most it can carry',plan.limit)+'<p>Use the clear inside sizes. A roof box also has a weight limit from the car and the rack.</p>',f=>{
 delete plan.layout;delete plan.car;plan.seats='up';plan.limit=+f.get('limit');plan.type=+f.get('type');plan.vehicle='';plan.space=f.getAll('d').map(Number);pages?.go('packing');update(true)
 },'Use this space')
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
 v?.set(plan.space,packed.slice(0,n),{selected:b.id,car:shape(),drop:true})
 $('#steps').hidden=false;$('#hint').hidden=true
 const spot=[b.p[0]?cm(b.p[0])+' from the left':'against the left side',b.p[1]?cm(b.p[1])+' from the back':'against the back',b.p[2]?'on top, '+cm(b.p[2])+' up':'on the floor']
 $('#steps').innerHTML=btn('previous','arrow-left','','step')+'<div><strong>'+n+' of '+packed.length+', '+esc(b.name)+'</strong>'+spot.join(', ')+'</div>'+btn('next','arrow-right','','step')+btn('exit','x','','step')
 icons()
}
document.addEventListener('click',e=>{
 let a=e.target.closest('[data-a]')?.dataset.a;if(!a)return
 if(a.startsWith('item'))return edit(+a.slice(4))
 if(a.startsWith('load')){plan=structuredClone(store[+a.slice(4)]);dialog.close();update(true)}
 if(a.startsWith('quick')){
 if(plan.items.length>=18)return notify('Up to 18 bags per plan')
 const [name,d,kind]=quickBags[+a.slice(5)],same=plan.items.filter(t=>t.name.replace(/ \d+$/,'')===name).length
 if(dialog.open)dialog.close()
 delete plan.layout
 plan.items.push({id:Date.now(),name:same?name+' '+(same+1):name,d:d.slice(),kind,color:colors[plan.items.length%6],up:false,fragile:false})
 return update()
 }
 switch(a){
 case 'undo':if(undo.length){last=undo.pop();plan=JSON.parse(last);update(true)}break
 case 'close':dialog.close();break
 case 'save':
 let copy=[structuredClone(plan),...store.filter(t=>t.name!==plan.name)]
 try{localStorage.spaced=JSON.stringify(copy);store=copy;celebrate(document.querySelector('[data-a=save]'));notify('Saved on this device')}catch{notify('This browser won’t let us save')}break
 case 'plans':modal('My plans',(store.length?'':'<p>Nothing saved yet.</p>')+store.map((t,i)=>btn('load'+i,'folder-open',esc(t.name),'light')).join('')+btn('example','luggage','Open the sample trip','light')+'<h3>Moving day</h3><button type="button" class="light" data-room="moving">Checklist and box labels</button><button type="button" class="light" data-a="manifest">Who owns which bag</button>');break
 case 'example':plan=demo();dialog.close();update(true);break
 case 'rename':case 'new':modal(a==='new'?'New plan':'Rename plan',nameField(a==='new'?'':plan.name)+(a==='new'?'<p>Save the one you have first if you want to keep it.</p>':''),f=>{if(a==='new')plan={...plan,items:[],layout:undefined};plan.name=f.get('name').trim();update(true)});break
 case 'help':modal('How packing works','<p><strong>Pick your car.</strong> We load its boot size. Where only the litres are known, you measure it once.</p><p><strong>Add your bags.</strong> Include handles and wheels.</p><p><strong>Read the answer at the top.</strong> For a normal load we try every way to stack it before saying no. With lots of bags we say when we haven’t tried them all.</p><p>Bags are treated as hard boxes, so a soft bag can do better than we say. We don’t work out balance or axle load, and you still need to tie things down.</p>');break
 case 'manifest':{
 const names=[...new Set(plan.items.map(t=>t.owner||'No name yet'))]
 modal('Who owns what','<p>Add a name to a bag under Weight, colour and rules.</p>'+names.map(name=>{
 const items=plan.items.filter(t=>(t.owner||'No name yet')===name)
 return '<div class="parcel"><strong>'+esc(name)+'</strong><small>'+items.filter(t=>packed.some(p=>p.id===t.id)).length+' of '+items.length+' packed, '+items.reduce((a,b)=>a+grams(b),0)/1000+' kg</small><p>'+items.map(t=>esc(t.name)).join(', ')+'</p></div>'
 }).join(''))
 break}
 case 'space':space();break
 case 'car':cars.pick();break
 case 'height':cars.height(boot());break
 case 'bootSizes':cars.sizes(boot());break
 case 'seatsUp':seats('up');break
 case 'seatsDown':seats('down');break
 case 'add':addBag();break
 case 'own':edit();break
 case 'Reset':v?.view(top);break
 case 'Top':case '3D':top=a==='Top';v?.view(top);sync();break
 case 'Zoom in':case 'Zoom out':v?.zoom(a==='Zoom in'?1.2:1/1.2);break
 case 'Expand':$('#visual').classList.toggle('full');break
 case 'optimize':delete plan.layout;update();if(!packed.length)return;v?.set(plan.space,[],{car:shape()});optimize.classList.add('replaying');optimize.setAttribute('aria-busy','true');showStep(1);playing=setInterval(()=>{if(step>=packed.length)update();else showStep(step+1)},680);break
 case 'guide':stop();showStep(1);break
 case 'previous':case 'next':stop();showStep(Math.max(1,Math.min(packed.length,step+(a==='next'?1:-1))));break
 case 'exit':update();break
 }
})
function sync(){document.querySelectorAll('.switch button').forEach(b=>b.classList.toggle('active',b.dataset.a===(top?'Top':'3D')))}
document.addEventListener('unitschange',()=>update())
sync();update(true)
if('scrollRestoration' in history)history.scrollRestoration='manual'
addEventListener('load',()=>scrollTo(0,0))
pages=rooms({$,icons,icon,modal,dialog,nameField,dims,esc,notify,stop,pickCar:()=>cars.pick()})
function moveBox(id){
 const boxes=structuredClone(packed),box=boxes.find(b=>b.id===id)
 const [w,d,h]=plan.space
 modal('Move '+esc(box.name),'<p>Drag it, or type how far it is from the left, the back and the floor.</p>'+
 mapView(plan.space,boxes)+'<div class="dims">'+['Left','Back','Floor'].map((label,i)=>'<label>'+label+' ('+unit+')<input required type="number" min="0" step="any" max="'+displayNumber(plan.space[i]-box.d[i])+'" value="'+displayNumber(box.p[i])+'"></label>').join('')+'</div><p role="status"></p>',()=>{
 if(!check())return false
 plan.layout=boxes.sort((a,b)=>a.p[2]-b.p[2]);update()
 },'Keep it here')
 const svg=dialog.querySelector('.map'),rect=svg.querySelector('[data-a="item'+id+'"]')
 svg.querySelectorAll('[data-a]').forEach(r=>r.removeAttribute('data-a'))
 svg.append(rect)
 const fields=[...dialog.querySelectorAll('input')],msg=dialog.querySelector('[role=status]')
 function check(){
 box.p=fields.map(f=>cmValue(f.valueAsNumber))
 const ok=fields.every(f=>f.validity.valid)&&layoutValid(boxes,plan.space)
 rect.setAttribute('x',box.p[0]||0);rect.setAttribute('y',box.p[1]||0)
 rect.setAttribute('stroke',ok?'#112e38':'#bf3300');rect.setAttribute('stroke-width',Math.max(w,d)*.009)
 msg.textContent=ok?'That works.':'It has to stay inside, clear of the others and fully supported.'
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
 navigator.serviceWorker.register('./sw.js').catch(()=>{})
}

