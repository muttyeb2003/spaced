import {palettes} from './palettes.js'
import {unit,units,setUnit,areaText,dimensions} from './units.js'
import {savedRow,shakeOption} from './interactions.js'
import {kinds,templateRoom} from './templates.js'
import {catalog,bounds,placements,entrance,overlaps} from './layout.js'
import {planSVG} from './plan-view.js'
import QRCode from 'qrcode'

const currency=v=>'Rs '+v.toLocaleString('en-PK')
const cost=r=>r.items.reduce((a,b)=>a+(b.cost||0),0)
const local=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}}
const integer=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
const validSize=d=>Array.isArray(d)&&d.length===3&&d.every(v=>integer(v,1,1500))
const color=c=>/^#[a-f0-9]{6}$/i.test(c)?c:''
const name=n=>{if(typeof n!=='string'||!n.trim()||n.length>65)throw Error();return n.trim()}
export function readDesign(r){
 if(!validSize(r.size)||!Array.isArray(r.items)||r.items.length>16||!integer(r.theme,0,palettes.length-1)||!integer(r.mode,0,2)||!integer(r.door,0,Math.min(...r.size.slice(0,2))))throw Error()
 const q={name:name(r.name),size:r.size,theme:r.theme,mode:r.mode,door:r.door,items:[],wallColor:color(r.wallColor),led:color(r.led)}
 for(const k of ['right','hinge','open','rug','night','blinds','slats'])if(typeof r[k]==='boolean')q[k]=r[k]
 for(const [k,max] of Object.entries({offset:r.size[0]-r.door,doorHeight:1500,finish:3,pref:4,floor:3,win:85,center:100,budget:999999999}))if(integer(r[k],0,max))q[k]=r[k]
 if(r.sun&&[r.sun.hour,r.sun.month,r.sun.facing,r.sun.latitude].every(Number.isFinite))q.sun={hour:r.sun.hour,month:r.sun.month,facing:r.sun.facing,latitude:r.sun.latitude}
 r.items.forEach(t=>{
 if(typeof t.kind!=='string'||!Object.hasOwn(catalog,t.kind)||!validSize(t.size)||!Number.isSafeInteger(t.id)||t.id<0||q.items.some(o=>o.id===t.id))throw Error()
 q.items.push({id:t.id,name:name(t.name),kind:t.kind,size:t.size,style:integer(t.style,0,3)?t.style:0,color:color(t.color),cost:integer(t.cost,0,999999999)?t.cost:null,...integer(t.doors,0,4)&&{doors:t.doors}})
 })
 if(Array.isArray(r.manual)){
 q.manual=[]
 for(const b of r.manual){
 const t=q.items.find(t=>t.id===b.id)
 if(!t||!integer(b.r,0,3)||!integer(b.x,0,1500)||!integer(b.z,0,1500)||t.size[2]>q.size[2]||q.manual.some(v=>v.id===b.id))throw Error()
 const obj={...bounds(t,b.x,b.z,b.r),kind:t.kind}
 if(obj.x+obj.w>q.size[0]||obj.z+obj.d>q.size[1]||q.manual.some(v=>overlaps(v,obj))||(q.door&&overlaps(obj,entrance(q))))throw Error()
 q.manual.push(obj)
 }
 q.manual=placements(q)
 }
 return q
}
function saveFile(filename,data,type){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([data],{type}));link.download=filename;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
export function workspace({modal,dialog,esc,notify,icons,B,item,load,get,change,getSaved,setSaved}){
 const btn=(a,s,c='light')=>'<button type="button" class="'+c+'" data-pro="'+a+'">'+s+'</button>'
 const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));return true}catch{notify('Storage full or disabled');return false}}
 const prefs={dark:false,...local('prefs2',{})}
 prefs.mode??=prefs.dark?'dark':'light'
 const theme=()=>{
 prefs.dark=prefs.mode==='dark'
 document.documentElement.classList.toggle('grey',prefs.mode==='grey')
 document.documentElement.classList.toggle('dusk',!!prefs.dark)
 document.querySelector('meta[name=theme-color]').content=prefs.dark?'#1b201d':prefs.mode==='grey'?'#bfc1bd':'#faf8f3'
 }
 theme()
 const title=s=>'<div class="sectionTitle">'+s+'</div>'
 const menu=(a,i,s)=>btn(a,'<i data-lucide="'+i+'"></i>'+s,'toolTile')
 const show=(s,html)=>{modal(s,'<div class="hub">'+html+'</div>');dialog.scrollTop=0}
 const report=r=>{
 const l=placements(r)
 return '<div class="tinyPlan">'+planSVG(r,l,null,esc)+'</div><strong>'+esc(r.name)+'</strong><small>'+l.length+' / '+r.items.length+' placed · '+currency(cost(r))+' priced</small>'
 }
 function settings(){
 show('Settings','<fieldset class="modes"><legend>Appearance</legend><div class="modeRail"><i aria-hidden="true"></i>'+['Light','Grey','Dark'].map((label,i)=>'<label><input type="radio" name="interface" id="'+['lightUi','greyUi','nightUi'][i]+'" value="'+label.toLowerCase()+'" '+(prefs.mode===label.toLowerCase()?'checked':'')+'><span><i data-lucide="'+['sun','circle','moon'][i]+'"></i></span>'+label+'</label>').join('')+'</div></fieldset><label>Measurement units<select id="lengthUnit">'+Object.entries(units).map(([key,[name]])=>'<option value="'+key+'" '+(unit===key?'selected':'')+'>'+name+' ('+key+')</option>').join('')+'</select></label><small>Applies to camera measurements, rulers and sizes. Plans use 1 cm increments.</small><label><input id="buzz"  type="checkbox" '+(prefs.buzz?'checked':'')+'> Touch feedback</label><details class="moreSettings"><summary>Help &amp; extras</summary><label><input type="checkbox" id="shakeUndo"> Shake to undo in this tab</label><p>Set room size, then add furniture. Tap a piece to edit it. Check 3D and Walk before moving real furniture. Verify measurements and access in person.</p>'+B('tips','circle-help','Room help','light')+btn('replay','Replay opening')+btn('projects','Projects')+'</details>')
 dialog.querySelector('#lengthUnit').onchange=e=>{
 try{setUnit(e.target.value)}catch{e.target.value=unit;notify('Could not save units in this browser')}
 }
 for(const input of dialog.querySelectorAll('[name=interface]'))input.onchange=()=>{
 prefs.mode=input.value
 put('prefs2',prefs)
 if(!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches){theme();return}
 const thumb=dialog.querySelector('.modeRail>i')
 thumb.animate([{scale:'1'},{scale:'1.22 .86'},{scale:'.94 1.05'},{scale:'1'}],350)
 const rect=input.parentElement.getBoundingClientRect()
 const x=rect.left+rect.width/2,y=rect.top+rect.height/2
 const transition=document.startViewTransition(theme)
 transition.ready.then(()=>document.documentElement.animate({
 clipPath:['circle(0px at '+x+'px '+y+'px)','circle('+Math.hypot(innerWidth,innerHeight)+'px at '+x+'px '+y+'px)']
 },{duration:220,easing:'ease-out',pseudoElement:'::view-transition-new(root)'})).catch(()=>{})
 }
 const rail=dialog.querySelector('.modeRail'),thumb=rail.firstElementChild
 let drag=null
 rail.onpointerdown=e=>{
 if(!e.isPrimary)return
 drag={x:e.clientX,id:e.pointerId}
 }
 rail.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId||Math.abs(drag.x-e.clientX)<5&&!drag.moved)return
 drag.moved=true;rail.setPointerCapture(e.pointerId)
 const rect=rail.getBoundingClientRect()
 drag.part=Math.max(0,Math.min(2,3*(e.clientX-rect.left)/rect.width-.5))
 thumb.style.transition='none';thumb.style.left=(drag.part+.5)*100/3+'%'
 }
 rail.onpointercancel=()=>{drag=null;thumb.style.cssText=''}
 rail.onpointerup=e=>{
 if(drag?.moved&&drag.id===e.pointerId){
 const target=rail.querySelectorAll('input')[Math.round(drag.part)]
 rail.onpointercancel();target.click()
 }else drag=null
 }
 shakeOption(dialog.querySelector('#shakeUndo'),notify)
 dialog.querySelector('#buzz').onchange=e=>{prefs.buzz=e.target.checked;put('prefs2',prefs)}
 }
 async function removeRoom(n,row){
 const next=getSaved().slice()
 const [room]=next.splice(n,1)
 if(!setSaved(next))return
 removed={room,n}

 if(row&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const list=row.parentElement
 list.inert=true
 await row.animate([{height:row.offsetHeight+'px'},{height:'0px',opacity:0,translate:'-25% 0'}],220).finished.catch(()=>{})
 if(!row.isConnected||!dialog.open)return
 }
 dashboard(true)
 }
 function copyRoom(source){
 const q=structuredClone(source),s=getSaved()
 let i=1
 do{q.name=source.name.slice(0,23)+' copy '+i++}while(s.some(t=>t.name===q.name))
 if(setSaved([q,...s]))dashboard(true)
 }
 let removed=null
 function dashboard(library=false){
 const r=get(),saved=getSaved(),draft=local('spacedDraft',null)
 show('Projects',`<div class="projectHero"><div><small>IN THE EDITOR</small><h3>${esc(r.name)}</h3><span>${areaText(r.size[0]*r.size[1]/10000)} · ${r.items.length} pieces</span></div>${btn('resume','Continue')}</div>
 <button type="button" class="libraryToggle" aria-expanded="false" aria-controls="myRooms"><i data-lucide="folder-open"></i>My rooms · ${saved.length}<i data-lucide="chevron-down"></i></button>
 <div id="projectTools"><div class="toolsGrid">${menu('ideas','layers','Templates')}${menu('share','share-2','Share')}${menu('compare','grid-2x2','Compare')}${menu('moving','boxes','Moving')}${menu('shop','package','Shopping')}${menu('setup','settings','Settings')}${B('photo','camera','Photo scan','toolTile')}${B('blueprint','grid-2x2','Blueprint','toolTile')}${B('sync','refresh-cw','Live sync','toolTile')}</div>
 ${btn('challenge','Design challenges & badges')}</div>
 <section id="myRooms" hidden>
 ${removed?'<div class="undoRoom" role="status"><span>Removed '+esc(removed.room.name)+'</span>'+btn('restoreRoom','Undo')+'</div>':''}
 ${!saved.length?'<small>Save a room in the studio to find it here.</small>':''}
 ${draft?btn('recover','Recover last edit · '+esc(draft.name)):''}
 <div class="pair">${B('empty','plus','New room','dark')}${btn('copy','Save a copy')}</div>
 ${saved.length?'<small>Swipe left or tap the dots for more actions.</small>':''}
 ${saved.map((q,i)=>'<div class="projectItem"><div class="savedTrack"><div>'+B('loadRoom'+i,'house',esc(q.name),'light',q.name)+btn('del'+i,'Remove','text')+'<button type="button" class="revealActions" aria-expanded="false" aria-label="More room actions">...</button></div><div class="savedActions"><button type="button" class="returnRow" aria-label="Back to room">&larr;</button><button type="button" class="duplicateRow">Copy</button><button type="button" class="downloadRow">Export</button><button type="button" class="holdRemove">Hold to remove</button></div></div></div>').join('')}
 ${B('sample','bed-double','Example bedroom','light')}
 ${title('Import a room')}<input aria-label="Import a Spaced room" id="importRoom" type="file" accept=".json,application/json"><small>Rooms stay in this browser. Export a backup from Share before clearing browser data.</small></section>`)
 dialog.querySelectorAll('.projectItem').forEach((row,i)=>{
 const q=saved[i]
 savedRow(row,()=>removeRoom(i,row),()=>saveFile('Spaced-room.json',JSON.stringify(q),'application/json'),()=>copyRoom(q))
 })
 const toggle=dialog.querySelector('.libraryToggle')
 const view=expanded=>{
 toggle.setAttribute('aria-expanded',String(expanded))
 dialog.querySelector('#myRooms').hidden=!expanded
 dialog.querySelector('#projectTools').hidden=expanded
 dialog.scrollTop=0
 }
 toggle.onclick=()=>view(toggle.getAttribute('aria-expanded')!=='true')
 view(library)
 dialog.querySelector('#importRoom').onchange=async e=>{
 try{const file=e.target.files[0];if(!file)return;if(file.size>100000)throw Error()
 const data=JSON.parse(await file.text());load(readDesign(data));dialog.close();notify('Imported a copy')}
 catch{notify('Choose a valid Spaced room file')}
 }
 }
 function compare(){
 const r=get(),s=getSaved()
 show('Compare designs','<p>Compare this room with a saved version. Totals exclude unpriced pieces.</p><select id="alternative" aria-label="Alternative">'+['Open floor','Window desk','Bed access',...s.map(t=>t.name)].map((v,i)=>'<option value="'+i+'">'+esc(v)+'</option>').join('')+'</select><div class="pair compare"><div>'+report(r)+'</div><div id="other"></div></div>'+btn('useAlt','Use alternative','primary'))
 const select=dialog.querySelector('#alternative')
 const update=()=>{
 const n=+select.value,other=n<3?{...r,manual:null,mode:n}:s[n-3]
 dialog.querySelector('#other').innerHTML=report(other)
 dialog.querySelector('[data-pro=useAlt]').onclick=()=>{dialog.close();if(n<3)change(()=>r.mode=n,true);else load(structuredClone(other))}
 }
 select.value=String((r.mode+1)%3);select.onchange=update;update()
 }
 function moving(){
 const r=get(),boxes=local('moveBoxes2',[])
 const id=boxes.length
 show('Moving day','<p>Build an inventory and download QR labels. Anyone who scans a label can read its contents.</p><label>Box and destination<input id="boxName" maxlength="48" value="Box '+(id+1)+' · '+esc(r.name)+'"></label><label>Contents<input id="contents" maxlength="220" placeholder="Books, cables, chargers"></label>'+btn('make','Add box','primary')+title('Inventory · '+boxes.filter(t=>t.done).length+' / '+id+' unpacked')+boxes.map((t,i)=>'<section class="parcel"><label><input type="checkbox" data-done="'+i+'" '+(t.done?'checked':'')+'> '+esc(t.name)+'</label><small>'+esc(t.text)+'</small><div class="row">'+btn('qr'+i,'QR label')+btn('drop'+i,'Remove','text')+'</div></section>').join('')+title('Moving checklist')+['Measure the doorways','Photograph fragile items','Pack a first-night bag','Label every box','Check the bathroom route'].map((v,i)=>'<label><input type="checkbox" data-task="'+i+'" '+(prefs['task'+i]?'checked':'')+'> '+v+'</label>').join(''))
 dialog.querySelector('[data-pro=make]').onclick=()=>{
 const n=dialog.querySelector('#boxName').value.trim(),text=dialog.querySelector('#contents').value.trim()
 if(!n||!text)return notify('Name the box and add contents')
 boxes.push({name:n,text,done:false});if(put('moveBoxes2',boxes))moving()
 }
 dialog.querySelectorAll('[data-done]').forEach(b=>b.onchange=()=>{boxes[b.dataset.done].done=b.checked;put('moveBoxes2',boxes);moving()})
 dialog.querySelectorAll('[data-task]').forEach(b=>b.onchange=()=>{prefs['task'+b.dataset.task]=b.checked;put('prefs2',prefs)})
 }
 function shopping(){
 const r=get(),prices=local('suppliers2',{})
 show('Shopping list','<p>Compare your Budget prices against a second quote. Search stores by category. Enter prices in PKR manually.</p>'+r.items.map((t,i)=>'<label>'+esc(t.name)+' · '+(t.cost==null?'No first price':currency(t.cost))+'<span class="stores">'+[['IKEA','https://www.ikea.com/us/en/search/?q='],['Daraz','https://www.daraz.pk/catalog/?q=']].map(([label,url])=>'<a target="_blank" rel="noopener noreferrer" href="'+url+encodeURIComponent(catalog[t.kind][0])+'">'+label+' ↗</a>').join('')+'</span><input data-quote="'+i+'" type="number" min="0" max="999999999" placeholder="Alternative price" value="'+(prices[r.name+':'+t.id]??'')+'"></label>').join('')+'<div id="shopTotal" class="good"></div>'+btn('csv','Export list and prices'))
 const update=()=>{
 let total=0,missing=0
 const lines=[['Piece','Width','Depth','Height','Price PKR','Alternative PKR']]
 dialog.querySelectorAll('[data-quote]').forEach(f=>{
 const t=r.items[+f.dataset.quote],n=f.value!==''&&f.validity.valid?+f.value:null
 prices[r.name+':'+t.id]=n
 const selected=[n,t.cost].filter(Number.isFinite)
 if(selected.length)total+=Math.min(...selected);else missing++
 lines.push([t.name,...t.size,t.cost,n])
 })
 put('suppliers2',prices)
 dialog.querySelector('#shopTotal').textContent='Lowest combined total · '+currency(total)+' · '+missing+' unpriced'
 dialog.querySelector('[data-pro=csv]').onclick=()=>saveFile('Spaced-shopping.csv',lines.map(row=>row.map(x=>'"'+String(x??'').replace(/^\s*[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv')
 }
 dialog.querySelectorAll('[data-quote]').forEach(f=>f.oninput=update);update()
 }
 function share(){
 const r=get()
 show('Share a copy','<p>Send an editable snapshot. Changes stay separate. The file includes room and furniture names and prices. It does not include other projects.</p>'+report(r)+B('sync','refresh-cw','Sync & collaborate','light')+btn('invite','Create review link','primary')+btn('backup','Download room file')+btn('send','Share via phone')+'<details><summary>Proposal details</summary><label>Business name<input id="brand" maxlength="60"></label><label>Prepared for<input id="client" maxlength="60"></label><label>Delivery and installation (PKR)<input id="delivery" type="number" min="0" max="99999999" value="0"></label><small>Only included in your printout.</small></details>'+btn('print','Print or save PDF')+'<small>Open files in Projects → Import a room.</small>')
 const data=JSON.stringify(r),file=new File([data],'Spaced-room.json',{type:'application/json'})
 dialog.querySelector('[data-pro=backup]').onclick=()=>saveFile(file.name,data,file.type)
 dialog.querySelector('[data-pro=send]').onclick=async()=>{
 try{if(!navigator.canShare?.({files:[file]}))return notify('Download the room file and attach it in your messaging app')
 await navigator.share({files:[file],title:'Spaced room'})}catch(e){if(e.name!=='AbortError')notify('Use Download room file instead')}
 }
 dialog.querySelector('[data-pro=print]').onclick=()=>{
 const sheet=document.createElement('div');sheet.id='printSheet'
 const delivery=dialog.querySelector('#delivery')
 if(!delivery.reportValidity())return
 const brand=dialog.querySelector('#brand').value||'Spaced',client=dialog.querySelector('#client').value
 sheet.innerHTML='<h1>'+esc(brand)+'</h1><p>'+esc(client)+' · '+new Date().toLocaleDateString()+'</p>'+report(r)+r.items.map(t=>'<p>'+esc(t.name)+' · '+dimensions(t.size)+' · '+(t.cost==null?'Unpriced':currency(t.cost))+'</p>').join('')
 sheet.innerHTML+='<hr><p>Delivery and installation · '+currency(+delivery.value)+'</p><h3>Estimate · '+currency(cost(r)+Number(delivery.value))+'</h3><p>'+r.items.filter(t=>t.cost==null).length+' unpriced items excluded. Confirm dimensions and final prices.</p>'
 dialog.close();document.body.append(sheet);window.addEventListener('afterprint',()=>sheet.remove(),{once:true});window.print()
 }
 }
 function reviewLink(){
 const r=readDesign(get())
 if(location.protocol==='file:')return notify('Use Download room file in offline mode')
 const link=location.origin+location.pathname+'#review='+encodeURIComponent(JSON.stringify(r))
 show('Invite feedback','<p>Anyone with this link can view and copy this snapshot, including item names and prices. Ask them to send their vote back to you. Links do not update when you edit.</p><label>Review link<input readonly id="reviewLink" value="'+esc(link)+'"></label>'+btn('copyLink','Copy link','primary')+btn('shareLink','Send with phone')+'<small>If your messaging app shortens long links, share the room file instead.</small>')
 dialog.querySelector('#reviewLink').onclick=e=>e.target.select()
 dialog.querySelector('[data-pro=copyLink]').onclick=async()=>{
 try{await navigator.clipboard.writeText(link);notify('Review link copied')}catch{dialog.querySelector('#reviewLink').select();notify('Copy the selected link')}
 }
 dialog.querySelector('[data-pro=shareLink]').onclick=async()=>{
 try{if(!navigator.share)return notify('Use Copy link instead');await navigator.share({title:'Spaced',url:link})}catch(e){if(e.name!=='AbortError')notify('Use Copy link instead')}
 }
 }
 function receive(){
 if(!location.hash.startsWith('#review='))return
 try{
 if(location.hash.length>50000)throw Error()
 const r=readDesign(JSON.parse(decodeURIComponent(location.hash.slice(8))))
 let response='I like it'
 show('Review a room',report(r)+'<p>Send your preference and comments back to the person who shared this plan.</p><select id="vote" aria-label="Preference"><option>I like it</option><option>Try another layout</option><option>Needs more space</option></select><label>Feedback<input id="remark" maxlength="250"></label>'+btn('respond','Send my vote','primary')+btn('keep','Open an editable copy'))
 dialog.querySelector('[data-pro=respond]').onclick=async()=>{
 response=r.name+' · '+dialog.querySelector('#vote').value+' · '+dialog.querySelector('#remark').value
 try{if(navigator.share)await navigator.share({text:response});else{await navigator.clipboard.writeText(response);notify('Vote copied. Paste it in a message.')}}catch(e){if(e.name!=='AbortError')notify('Send your comments by message')}
 }
 dialog.querySelector('[data-pro=keep]').onclick=()=>{history.replaceState(null,'',location.pathname);dialog.close();load(r)}
 }catch{notify('This review link is incomplete')}
 }
 window.addEventListener('hashchange',receive)
 if(location.hash.startsWith('#review='))queueMicrotask(receive)
 function challenge(){
 const r=get(),list=placements(r)
 const unused=1-list.reduce((s,t)=>s+t.w*t.d,0)/(r.size[0]*r.size[1])
 const goals=[['Room to move',list.length>=4&&list.length===r.items.length&&unused>=.5,'Place four or more pieces and leave at least half the floor open.'],['Price check',r.items.length>0&&r.items.every(t=>t.cost!=null)&&r.budget>0&&cost(r)<=r.budget,'Price every item and stay within a budget.'],['Daylight study',!!r.sun&&!r.blinds&&r.win!==0&&list.some(b=>b.kind==='desk'||b.kind==='gaming'),'Set solar time and place a desk with an uncovered window.'],['Ready to move',local('moveBoxes2',[]).length>0&&Array.from({length:5},(_,i)=>prefs['task'+i]).every(Boolean),'Label a box and finish your moving checklist.']]
 const badges=local('badges2',[])
 for(const [title,ok] of goals)if(ok&&!badges.includes(title))badges.push(title)
 put('badges2',badges)
 show('Design challenges','<div class="badgeSummary"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18"/><circle cx="22" cy="22" r="18" pathLength="100" stroke-dasharray="100" stroke-dashoffset="'+(100-100*badges.length/goals.length)+'"/></svg><strong>'+badges.length+' / '+goals.length+' badges earned on this device</strong></div>'+goals.map(([t,ok,s])=>'<div class="'+(badges.includes(t)?'good':'parcel')+'"><strong>'+esc(t)+(badges.includes(t)?' · Earned':'')+'</strong><small>'+s+'</small></div>').join('')+btn('projects','Projects'))
 }

 function ideas(){
 const stored=local('favoriteLayouts',[])
 const favorites=new Set(Array.isArray(stored)?stored:[])
 const glyphs=['monitor','grid-2x2','bed-double','leaf','lamp','box','sofa','house']
 const cards=kinds.map((k,i)=>({k,i})).sort((a,b)=>Number(favorites.has(b.k))-Number(favorites.has(a.k)))
 show('Start from a layout','<p>Choose a furnished example. Tap a heart to put it first next time.</p><div class="toolsGrid layouts">'+cards.map(({k,i})=>
 '<div>'+menu('idea'+i,glyphs[i],k)+'<button type="button" class="favorite" aria-label="Favorite '+k+'" aria-pressed="'+favorites.has(k)+'" data-kind="'+i+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z"/></svg></button></div>').join('')+'</div><small>Use Undo to return to the previous design.</small>')
 for(const heart of dialog.querySelectorAll('.favorite'))heart.onclick=()=>{
 const key=kinds[heart.dataset.kind],next=new Set(favorites)
 if(next.has(key))next.delete(key);else next.add(key)
 if(!put('favoriteLayouts',[...next]))return
 if(next.has(key))favorites.add(key);else favorites.delete(key)
 heart.setAttribute('aria-pressed',favorites.has(key))
 }
 }
  dialog.addEventListener('click',async e=>{
 const a=e.target.closest('[data-pro]')?.dataset.pro
 if(!a)return
 const n=Number(a.match(/\d+$/)?.[0])
 if(a.startsWith('idea')&&a!=='ideas'){
 const r=templateRoom(n,item)
 dialog.close();load(r);return
 }
 if(a.startsWith('del')){
 const row=e.target.closest('.projectItem')
 if(confirm('Remove '+getSaved()[n].name+' from saved rooms?'))await removeRoom(n,row)
 return
 }
 if(a==='restoreRoom'&&removed){
 const next=getSaved().slice()
 if(next.some(r=>r.name===removed.room.name)){notify('A room already has this name');return}
 next.splice(removed.n,0,removed.room)
 if(setSaved(next)){removed=null;dashboard(true);notify('Room restored')}
 }
 if(a.startsWith('qr')||a.startsWith('drop')){
 const boxes=local('moveBoxes2',[]),box=boxes[n]
 if(a.startsWith('drop')){boxes.splice(n,1);put('moveBoxes2',boxes);moving();return}
 const url=await QRCode.toDataURL(box.name+'\n'+box.text,{width:512,margin:4})
 show('Box label','<h3>'+esc(box.name)+'</h3><img style="width:100%" alt="QR for this box" src="'+url+'"><p>'+esc(box.text)+'</p><a class="downloadRoom" download="Spaced-box.png" href="'+url+'">Save QR</a>'+btn('moving','Back to boxes'));return
 }
 switch(a){
 case 'recover':try{const d=readDesign(local('spacedDraft',null));dialog.close();load(d)}catch{notify('No valid recovery copy')}break
 case 'resume':dialog.close();break
 case 'copy':copyRoom(get());break
 case 'ideas':ideas();break
 case 'compare':compare();break
 case 'share':share();break
 case 'moving':moving();break
 case 'shop':shopping();break
 case 'setup':
 settings()
 break
 case 'replay':dialog.close();window.opening();break
 case 'invite':reviewLink();break
 case 'challenge':challenge();break
 case 'projects':dashboard();break
 }
 })
 document.addEventListener('click',e=>{if(prefs.buzz&&e.isTrusted&&e.target.closest('button'))navigator.vibrate?.(9)})
 return {dashboard,ideas,moving,share,compare,settings}
}
