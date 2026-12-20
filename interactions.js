const reduce=matchMedia('(prefers-reduced-motion: reduce)')

export function savedRow(row,remove,download,copy){
 const track=row.querySelector('.savedTrack')
 const actions=track.lastElementChild
 const more=row.querySelector('.revealActions')
 function reveal(open){
  track.scrollTo({left:open?track.scrollWidth:0,behavior:reduce.matches?'instant':'smooth'})
 }
 more.onclick=()=>reveal(track.scrollLeft<10)
 actions.querySelector('.returnRow').onclick=()=>reveal(false)
 actions.querySelector('.downloadRow').onclick=download
 actions.querySelector('.duplicateRow').onclick=copy
 track.onscroll=()=>more.setAttribute('aria-expanded',track.scrollLeft>track.clientWidth/2)
 const hold=actions.querySelector('.holdRemove')
 let start=null
 function reset(){
  start=null
  hold.classList.remove('holding')
 }
 hold.oncontextmenu=e=>e.preventDefault()
 hold.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return
  start=e
  hold.setPointerCapture(e.pointerId)
  hold.classList.add('holding')
 }
 hold.onpointermove=e=>{
  if(start&&Math.hypot(e.clientX-start.clientX,e.clientY-start.clientY)>14)reset()
 }
 hold.onpointercancel=hold.onlostpointercapture=reset
 hold.onpointerup=e=>{
  const ok=start&&e.pointerId===start.pointerId&&e.timeStamp-start.timeStamp>=850
  reset()
  if(ok)remove()
 }
 // Keyboard and assistive activation use the ordinary confirmation.
 hold.onclick=e=>{if(!e.detail)row.querySelector('[data-pro^=del]').click()}
}

let shakeActive=false,lastPeak=0,lastPrompt=-Infinity
export function shakeOption(input,notify){
 input.checked=shakeActive
 input.onchange=async()=>{
  if(!input.checked){
   shakeActive=false
   window.removeEventListener('devicemotion',onMotion)
   return
  }
  try{
   if(!window.DeviceMotionEvent)throw Error()
   if(DeviceMotionEvent.requestPermission&&await DeviceMotionEvent.requestPermission()!=='granted')throw Error()
   if(!input.checked||!input.isConnected)return
   shakeActive=true
   window.addEventListener('devicemotion',onMotion)
   notify('Shake to undo enabled for this tab')
  }catch{
   input.checked=false
   notify('Motion unavailable. Use the Undo arrow in the studio.')
  }
 }
}
function onMotion(e){
 const back=document.querySelector('#rtitle [data-room=back]')
 if(document.hidden||document.querySelector('dialog[open]')||!back?.offsetWidth||back.disabled)return
 const a=e.acceleration
 if(!a||Math.hypot(a.x,a.y,a.z)<16)return
 const now=performance.now()
 if(now-lastPrompt<3000||now-lastPeak<120)return
 if(lastPeak&&now-lastPeak<650){
  lastPeak=0
  if(confirm('Undo the last room change?'))back.click()
  lastPrompt=performance.now()
 }else lastPeak=now
}

export function checkmark(button){
 clearTimeout(button.resetCheck)
 button.classList.add('checkedSave')
 button.resetCheck=setTimeout(()=>button.classList.remove('checkedSave'),1250)
}

export function stackNotice(toast,text){
 toast.setAttribute('role','status')
 if(toast.lastElementChild?.textContent===text)toast.lastElementChild.remove()
 const note=document.createElement('div')
 note.textContent=text
 toast.append(note)
 if(toast.childElementCount>3)toast.firstElementChild.remove()
 toast.hidden=false
 setTimeout(()=>{
  note.remove()
  if(!toast.childElementCount)toast.hidden=true
 },3000)
}

export function enhanceSheet(dialog,form){
 if(form.querySelector('.house'))return
 const header=form.querySelector(':scope > .row')
 if(!header)return
 const title=header.querySelector('h2')
 if(!title)return
 title.title='Scroll to top'
 title.onclick=()=>dialog.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'})
 let start
 title.onpointerdown=e=>{
  if(!e.isPrimary)return
  start=e
  title.setPointerCapture(e.pointerId)
 }
 title.onpointermove=e=>{
  if(start&&!reduce.matches)form.style.translate=Math.max(0,e.clientX-start.clientX)*.55+'px 0'
 }
 title.onpointercancel=()=>{
  start=null
  const from=form.style.translate
  form.style.translate=''
  if(from&&!reduce.matches)form.animate([{translate:from},{translate:'none'}],200)
 }
 title.onpointerup=e=>{
  const dismiss=start&&e.clientX-start.clientX>90
  title.onpointercancel()
  if(dismiss)header.querySelector('[data-a=close]')?.click()
 }
}

// Pointer-only depth cues. Keep touch targets stationary.
document.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||reduce.matches)return
 const card=e.target.closest('.layouts .toolTile,.projectHero,.quickTour .primary,.tourDock .walkAll')
 if(!card)return
 const box=card.getBoundingClientRect()
 const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5
 card.style.transform=card.matches('.primary,.walkAll')?'translate('+x*7+'px,'+y*6+'px)':'perspective(500px) rotateX('+(-y*9)+'deg) rotateY('+x*9+'deg)'
 card.onpointerleave=()=>{card.style.transform=''}
},{passive:true})

export function floatingTools(room,icon,icons){
 const menu=document.createElement('details')
 menu.className='floatingTools'
 menu.hidden=true
 menu.innerHTML='<summary aria-label="Quick tools">'+icon('plus')+'</summary><div>'+
  [['quickPiece','armchair','Furniture'],['quickScan','scan-line','Measure'],['saveRoom','save','Save room'],['top','arrow-left','Back to top']].map(([key,glyph,label])=>'<button type="button" data-shortcut="'+key+'">'+label+icon(glyph)+'</button>').join('')+'</div>'
 room.append(menu)
 icons()
 const dock=room.querySelector('#workbench')
 function sync(){
  const offscreen=room.querySelector('#viewport').getBoundingClientRect().bottom<0
  menu.hidden=!offscreen||!room.offsetWidth||innerWidth>860
  if(menu.hidden)menu.open=false
  else menu.style.bottom=(dock.offsetHeight+14)+'px'
 }
 window.addEventListener('scroll',sync,{passive:true})
 window.addEventListener('resize',sync)
 window.addEventListener('hashchange',sync)
 document.addEventListener('pointerdown',e=>{if(menu.open&&!menu.contains(e.target))menu.open=false})
 menu.onkeydown=e=>{if(e.key==='Escape'){menu.open=false;menu.firstElementChild.focus()}}
 menu.onclick=e=>{
  const b=e.target.closest('[data-shortcut]')
  if(!b)return
  const key=b.dataset.shortcut
  menu.open=false
  menu.firstElementChild.focus({preventScroll:true})
  if(key==='top')window.scrollTo({top:0,behavior:reduce.matches?'instant':'smooth'})
  else room.querySelector('[data-room="'+key+'"]').click()
 }
}
