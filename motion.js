const reduce=matchMedia('(prefers-reduced-motion: reduce)')
window.opening=()=>{
 if(reduce.matches)return
 const intro=document.createElement('button')
 intro.id='opening'
 intro.ariaLabel='Skip opening'
 intro.innerHTML='<svg viewBox="0 0 100 110" fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="5"><path stroke="#c5baff" pathLength="1" d="M8 31 50 8 92 31 92 78 50 101 8 78Z"/><path stroke="#85edda" pathLength="1" d="M8 31 50 54 92 31 M50 54V101 M30 43 71 20"/></svg><strong>Spaced<span>.</span></strong>'
 document.body.append(intro)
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

