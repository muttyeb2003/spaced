import {unit,lengthText,displayNumber,cmValue,configureField} from './units.js'
import {roll} from './motion.js'

const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const goals=[
 ['move-3d','Explore the house','Drag to look around. Tap a room on the minimap and choose Auto walk to follow the blue arrows.','Walk house','.walkAll'],
 ['armchair','Furnish a room','Pick a piece, check its dimensions and add it to your current room. Tap it in 3D to make changes.','Choose furniture','[data-room=catalog]'],
 ['car-front','Pack a car','Choose your boot size, then add your bags. Check the opening and wheel arches before you load.','Open packing','[data-room=pack]'],
 ['house','Design a new room','Name your room and adjust the measurements. Start with an empty floor and add your first piece of furniture.','Set room size','#panel [data-room=empty]']
]
export function quickTour(row,close,icon,icons){
 const help=document.createElement('button')
 help.type='button'
 help.title=help.ariaLabel='Quick tour'
 help.innerHTML=icon('circle-help')
 row.insertBefore(help,row.children[1])
 help.onclick=()=>{
  const sheet=document.createElement('dialog')
  sheet.className='quickTour'
  sheet.ariaLabel='Quick tour'
  sheet.innerHTML='<div class="row"><h2>What would you like to do?</h2><button aria-label="Close tour">'+icon('x')+'</button></div>'+
   '<div class="goalPages">'+goals.map(([glyph,title,copy])=>'<article>'+icon(glyph)+'<h3>'+title+'</h3><p>'+copy+'</p></article>').join('')+'</div>'+
   '<div class="pageDots">'+goals.map(([,name])=>'<button aria-label="'+name+'"></button>').join('')+'</div><button class="primary"></button>'
  document.body.append(sheet)
  icons()
  const pages=sheet.querySelector('.goalPages'),action=sheet.querySelector('.primary')
  const dots=[...sheet.querySelectorAll('.pageDots button')]
  let index=-1
  function select(i){
   if(index===i||!goals[i])return
   index=i
   dots.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
   action.textContent=goals[i][3]
   if(!reduced.matches)action.animate([{opacity:.6,translate:'0 4px'},{opacity:1,translate:'none'}],180)
  }
  dots.forEach((b,i)=>b.onclick=()=>pages.scrollTo({left:i*pages.clientWidth,behavior:reduced.matches?'instant':'smooth'}))
  pages.onscroll=()=>{
   const page=pages.scrollLeft/pages.clientWidth
   select(Math.round(page))
   if(!reduced.matches)Array.from(pages.children).forEach((card,i)=>{
    const delta=Math.max(-1,Math.min(1,page-i))
    card.style.setProperty('--lean',delta*12+'deg')
    card.style.setProperty('--depth',1-Math.abs(delta)*.08)
   })
  }
  sheet.querySelector('.row button').onclick=()=>sheet.close()
  sheet.onclose=()=>sheet.remove()
  action.onclick=()=>{
   sheet.close()
   if(index)close.click()
   document.querySelector(goals[index][4]).click()
  }
  select(0)
  sheet.showModal()
  if(!reduced.matches){
   const from=help.getBoundingClientRect(),to=sheet.getBoundingClientRect()
   sheet.style.transformOrigin=(from.left+from.width/2-to.left)+'px '+(from.top+from.height/2-to.top)+'px'
   sheet.animate([{opacity:0,transform:'scale(.82)'},{opacity:1,transform:'none'}],{duration:260,easing:'cubic-bezier(.2,.85,.3,1)'})
  }
 }
}

// Native momentum scrolling keeps long measurements cheap, even at 15 metres.
export function setupRuler(dialog){
 const fields=[...dialog.querySelectorAll('.dims input[name=d]')]
 if(fields.length!==3)return
 fields.forEach(configureField)
 const panel=document.createElement('details')
 panel.className='ruler'
 panel.innerHTML='<summary>Adjust with ruler</summary><div class="axes">'+['Width','Depth','Height'].map(name=>'<button type="button">'+name+'</button>').join('')+'</div><div class="readout"><button type="button" aria-label="Decrease by one centimetre">−</button><strong></strong><button type="button" aria-label="Increase by one centimetre">+</button></div><div class="scaleTrack" tabindex="0" role="slider" aria-valuemin="1" aria-valuemax="1500"><div></div></div>'
 fields[0].closest('.dims').after(panel)
 const track=panel.querySelector('.scaleTrack'),digits=panel.querySelector('strong')
 const axes=[...panel.querySelectorAll('.axes button')]
 let axis=0,timer,buzz=false,aligned=0,lastTime=0,lastLeft=0
 try{buzz=JSON.parse(localStorage.prefs2||'{}').buzz}catch{}
 const clamp=n=>Math.min(1500,Math.max(1,Math.round(n)||1))
 function draw(n){
  track.setAttribute('aria-valuenow',n)
  track.setAttribute('aria-valuetext',lengthText(n))
  if(aligned===null){
   // Keep rapid changes readable while the track coasts.
   digits.textContent=lengthText(n)
   digits.dataset.value=digits.textContent
  }else roll(digits,lengthText(n))
 }
 function sync(){
  clearTimeout(timer)
  const n=clamp(cmValue(fields[axis].value,!!dialog.querySelector('[name=type]')))
  draw(n)
  if(!fields[axis].validity.valid)roll(digits,'- '+unit)
  track.scrollLeft=(n-1)*12
  aligned=lastLeft=track.scrollLeft
  digits.style.rotate='0deg'
 }
 function update(n){
  const f=fields[axis]
  if(+f.value===displayNumber(n))return
  f.value=displayNumber(n)
  f.dispatchEvent(new Event('input',{bubbles:true}))
  draw(n)
  if(buzz&&n%5===0)navigator.vibrate?.(6)
 }
 function choose(i){
  axis=i
  axes.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  track.setAttribute('aria-label',axes[i].textContent+' in '+unit)
  sync()
 }
 axes.forEach((b,i)=>{
  b.onclick=()=>choose(i)
  fields[i].addEventListener('change',()=>{if(panel.open&&i===axis)sync()})
  fields[i].addEventListener('focus',()=>{if(panel.open)choose(i)})
  fields[i].addEventListener('input',e=>{if(panel.open&&e.isTrusted)choose(i)})
 })
 panel.ontoggle=()=>{if(panel.open)choose(axis)}
 dialog.querySelector('[name=type]')?.addEventListener('change',()=>queueMicrotask(sync))
 track.onscroll=()=>{
  if(!panel.open||track.scrollLeft===aligned)return
  const now=performance.now()
  if(!reduced.matches)digits.style.rotate=Math.max(-7,Math.min(7,(track.scrollLeft-lastLeft)*3/Math.max(1,now-lastTime)))+'deg'
  lastTime=now
  lastLeft=track.scrollLeft
  aligned=null
  update(clamp(1+track.scrollLeft/12))
  clearTimeout(timer)
  timer=setTimeout(sync,130)
 }
 function step(delta){update(clamp(cmValue(fields[axis].value,!!dialog.querySelector('[name=type]'))+delta));sync()}
 panel.querySelectorAll('.readout button').forEach((b,i)=>b.onclick=()=>step(i?1:-1))
 track.onkeydown=e=>{
  const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1,Home:-1500,End:1500}[e.key]
  if(delta){e.preventDefault();step(delta)}
 }
}
