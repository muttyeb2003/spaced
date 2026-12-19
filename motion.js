const reduce=matchMedia('(prefers-reduced-motion: reduce)')
window.opening=()=>{
 if(reduce.matches)return
 const intro=document.createElement('button')
 intro.id='opening'
 intro.ariaLabel='Skip opening'
 intro.innerHTML='<svg viewBox="0 0 100 110" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"><path stroke="#c5baff" pathLength="1" d="M8 31 50 8 92 31 92 78 50 101 8 78Z"/><path stroke="#85edda" pathLength="1" d="M8 31 50 54 92 31 M50 54V101 M30 43 71 20"/></svg><strong>Spaced<span>.</span></strong>'
 intro.prepend(landscape());document.body.append(intro)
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
  particle.style.color=['#ffe6a8','#ccaaff','#85f9e1'][j%3]
  document.body.append(particle)
  const angle=j*Math.PI*2/9
  particle.animate([{transform:'scale(.2)'},{transform:'translate('+Math.cos(angle)*32+'px,'+Math.sin(angle)*28+'px) scale(1.1)',offset:.35},{transform:'translate('+Math.cos(angle)*62+'px,'+(Math.sin(angle)*52+10)+'px) scale(0)',opacity:0}],{duration:660,easing:'ease-out'}).onfinish=()=>particle.remove()
 }
}
function landscape(){
 const sky=document.createElement('div')
 sky.className='valley';sky.ariaHidden='true'
 let art='<svg viewBox="0 0 400 340" preserveAspectRatio="none">'
 for(let i=1;i<=64;i++){
 const x=(i*137)%400,y=(i*i*47)%270
 art+='<circle cx="'+x+'" cy="'+y+'" r="'+(.45+i%4*.21)+'" fill="#fff9e7" opacity="'+(.3+i%6*.1)+'"/>'
 }
 art+='<path d="M8 134 29 118 49 150 20 178 M361 99 388 120 366 148" fill="none" stroke="#e4d6ff" opacity=".38"/>'
 for(const [x,y] of [[8,134],[29,118],[49,150],[20,178],[361,99],[388,120],[366,148],[70,66],[340,212]]){
 art+='<path transform="translate('+x+' '+y+')" fill="#ffdf96" d="M0-6Q.5-.5 4 0Q.5.5 0 6Q-.5.5-4 0Q-.5-.5 0-6"/>'
 }
 art+='<path fill="#36345d" d="M0 227Q70 243 174 308Q295 245 400 229V340H0"/><path fill="#212042" d="M0 245Q170 258 258 308Q330 249 400 247V340H0"/>'
 for(let i=0;i<=49;i++){
 const x=i*8.3,y=277+32*Math.sin(i/49*Math.PI),h=9+(i*17)%24
 art+='<path fill="#101124" d="M'+x+' '+(y-h)+'l-6 '+(h+6)+'h12Z"/>'
 }
 sky.innerHTML=art+'<path fill="#101124" d="M0 275Q200 341 400 275V340H0"/><path fill="#101124" d="M36 289V266L49 256 62 266V290Z"/><path fill="#ffdc8f" d="M42 269h5v7h-5zm9 0h5v7h-5z"/></svg>'
 return sky
}
queueMicrotask(()=>{
 for(const id of ['viewport','visual']){
 const el=document.getElementById(id)
 if(el)el.prepend(landscape())
 }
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
