export const mark='<svg viewBox="0 0 48 48" fill="none" stroke-width="4" stroke-linejoin="miter" aria-hidden="true"><path pathLength="1" stroke="currentColor" d="M4 42V17L24 5L44 17V42H32V24L16 15V42Z"/><path pathLength="1" stroke="#c96840" d="M22 42V26L26 28V42"/></svg>'
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
window.opening=()=>{
 if(reduce.matches)return
 const intro=document.createElement('button')
 intro.id='opening'
 intro.ariaLabel='Skip opening'
 intro.innerHTML='<i class="planSketch"></i>'+mark+'<strong>Spaced</strong><small>ROOM STUDIO</small>'
 ;(document.querySelector('dialog[open]:has(.landing)')||document.body).append(intro)
 const label=intro.querySelector('small')
 label.setAttribute('aria-hidden','true')
 const final=label.textContent
 let tick=0
 const reveal=setInterval(()=>{
  if(!intro.isConnected||tick>=final.length){clearInterval(reveal);return}
  tick++
  label.textContent=final.slice(0,tick)+final.slice(tick).replace(/[A-Z]/g,()=>String(Math.floor(Math.random()*10)))
 },60)
 intro.onclick=()=>intro.remove()
 setTimeout(()=>intro.remove(),1320)
}
try{if(!location.hash&&!sessionStorage.seenStudio){sessionStorage.seenStudio=1;queueMicrotask(window.opening)}}catch{}
document.addEventListener('pointerdown',e=>{
 const b=e.target.closest('button')
 if(!b||reduce.matches||b.disabled||b.id==='opening')return
 if(getComputedStyle(b).position==='static')b.style.position='relative'
 b.style.overflow='hidden'
 const rect=b.getBoundingClientRect()
 const r=document.createElement('i')
 r.className='ripple'
 Object.assign(r.style,{left:e.clientX-rect.left+'px',top:e.clientY-rect.top+'px'})
 b.append(r)
 setTimeout(()=>r.remove(),450)
 document.documentElement.style.setProperty('--press',e.clientX+'px '+e.clientY+'px')
},{passive:true})

export function roll(node,value){
 if(node.dataset.value===value)return
 const old=node.dataset.value||''
 node.dataset.value=value
 node.replaceChildren()
 Array.from(value).forEach((char,i)=>{
  const digit=document.createElement('span')
  digit.textContent=char
  node.append(digit)
  if(!reduce.matches&&char!==old[i]&&char!=='.')digit.animate([{transform:'translateY(.65em)',opacity:0},{transform:'translateY(-.05em)',opacity:1,offset:.78},{transform:'translateY(0)'}],{duration:330,delay:i*48,easing:'ease-out',fill:'backwards'})
 })
}
export function celebrate(target){
 if(reduce.matches||!target)return
 const {x,y,width,height}=target.getBoundingClientRect()
 for(let j=0;j<9;j++){
  const particle=document.createElement('span')
  particle.textContent='✦'
  particle.className='spark'
  particle.style.left=x+width/2+'px';particle.style.top=y+height/2+'px'
  particle.style.color=['#a8532f','#e9b376','#398571'][j%3]
  document.body.append(particle)
  const angle=j*Math.PI*2/9
  particle.animate([{transform:'scale(.2)'},{transform:'translate('+Math.cos(angle)*32+'px,'+Math.sin(angle)*28+'px) scale(1.1)',offset:.35},{transform:'translate('+Math.cos(angle)*62+'px,'+(Math.sin(angle)*52+10)+'px) scale(0)',opacity:0}],{duration:660,easing:'ease-out'}).onfinish=()=>particle.remove()
 }
}
queueMicrotask(()=>{
 const dialog=document.querySelector('dialog')
 if(!dialog)return
 let start
 const handle=document.createElement('div')
 handle.className='grip'
 handle.ariaHidden='true'
 handle.onpointerdown=e=>{start=e.clientY;handle.setPointerCapture(e.pointerId)}
 handle.onpointermove=e=>{
 if(start==null||reduce.matches)return
 const d=e.clientY-start
 dialog.style.translate='0 '+(d>0?d*.8:d*.15)+'px'
 }
 handle.onpointerup=e=>{
 const dismiss=start!=null&&e.clientY-start>92
 handle.onpointercancel()
 if(dismiss)dialog.querySelector('[data-a=close]')?.click()
 }
 handle.onpointercancel=()=>{
 start=null
 const from=dialog.style.translate
 dialog.style.translate=''
 if(from&&!reduce.matches)dialog.animate([{translate:from},{translate:'0 0'}],{duration:240,easing:'cubic-bezier(.16,1.45,.48,1)'})
 }
 new MutationObserver(()=>{
 if(!dialog.contains(handle)&&dialog.querySelector('form')){
 dialog.prepend(handle)
 if(!reduce.matches){
 const form=dialog.querySelector('form')
 form.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],{duration:200,easing:'ease-out'})
 }
 }
 }).observe(dialog,{childList:true})
 document.addEventListener('invalid',e=>{if(!reduce.matches)e.target.animate([0,-5,4,-3,2,0].map(x=>({translate:x+'px 0'})),260)},true)
 document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||reduce.matches)return
 if(b.closest('#variants,#themes,#bedStyles,.switch,#studioTabs,#workbench,.rtools')){
 const target=b.closest('#themes,#bedStyles,#studioTabs,#variants,.rtools')?'#viewport':'#scene'
 if(!dialog.open)document.querySelector(target)?.animate([{opacity:.76},{opacity:1}],230)
 }
 })
})

// Move one selection highlight between adjacent options, including controls
// that rebuild their buttons when the underlying design changes.
document.addEventListener('click',e=>{
 if(reduce.matches)return
 const b=e.target.closest('button')
 const bar=b?.parentElement
 if(!bar?.matches('.pieceGroups,.axes,.levelSwitch,.rtools>div:first-child,#variants,#bedStyles,.toolbar .switch,.houseTabs,#woods,#themes'))return
 const active=()=>bar.querySelector('button:is(.chosen,.active,[aria-pressed=true],[aria-expanded=true])')
 const prev=active()
 if(!prev||prev===b)return
 const from=prev.getBoundingClientRect()
 requestAnimationFrame(()=>{
 const next=active()
 if(!bar.isConnected||!next||next===prev||!next.offsetWidth)return
 const to=next.getBoundingClientRect()
 if(Math.hypot(from.left-to.left,from.top-to.top)<2||Math.abs(from.top-to.top)>15&&!bar.matches('.pieceGroups'))return
 bar.querySelector('.glider')?.remove()
 const pill=document.createElement('i')
 pill.className='glider'
 pill.setAttribute('aria-hidden','true')
 if(getComputedStyle(bar).position==='static')bar.style.position='relative'
 const style=getComputedStyle(next)
 const outline=bar.matches('#woods,#themes,.houseTabs')
 Object.assign(pill.style,{left:next.offsetLeft+'px',top:next.offsetTop+'px',width:next.offsetWidth+'px',height:next.offsetHeight+'px',borderRadius:style.borderRadius,background:outline?'transparent':'var(--brand)',boxShadow:outline?'inset 0 0 0 2px var(--accent)':'none'})
 bar.append(pill)
 bar.classList.add('gliding')
 const anim=pill.animate([{transform:'translate('+(from.left-to.left)+'px,'+(from.top-to.top)+'px) scaleX('+from.width/to.width+')'},{transform:'none'}],{duration:285,easing:'cubic-bezier(.18,.8,.25,1.07)'})
 anim.onfinish=anim.oncancel=()=>{pill.remove();if(!bar.querySelector('.glider'))bar.classList.remove('gliding')}
 })
},true)
