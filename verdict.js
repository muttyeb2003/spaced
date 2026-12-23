// The answer, in one place, at the top of both pages.
const calm=matchMedia('(prefers-reduced-motion: reduce)')
const marks={
 yes:'<path pathLength="1" d="M13 25.5 21 33 36 16"/>',
 no:'<path pathLength="1" d="M16 16 33 33"/><path pathLength="1" d="M33 16 16 33"/>',
 maybe:'<path pathLength="1" d="M24.500 13V27"/><path pathLength="1" d="M24.500 34.500V35"/>',
 busy:'<path pathLength="1" d="M24.500 10A14.500 14.500 0 1 1 10 24.500"/>',
 idle:'<path pathLength="1" d="M24.500 14V35"/><path pathLength="1" d="M14 24.500H35"/>'
}
export function showVerdict(el,{state,title,text='',actions=[]}){
 const key=[state,title,text,...actions.map(a=>a[0])].join('|')
 if(el.dataset.key===key){
 el.querySelectorAll('button').forEach((b,i)=>b.onclick=actions[i][1])
 return
 }
 const changed=el.dataset.state!==state
 const before=el.offsetHeight
 el.dataset.key=key;el.dataset.state=state
 el.className='verdict '+state
 el.innerHTML='<svg viewBox="0 0 49 49" aria-hidden="true" class="'+(changed?'fresh':'')+'">'+marks[state]+'</svg><div><strong></strong><p></p></div><div class="fixes"></div>'
 el.querySelector('strong').textContent=title
 const p=el.querySelector('p')
 if(text)p.textContent=text;else p.remove()
 const row=el.querySelector('.fixes')
 for(const [label,act,main] of actions){
 const b=document.createElement('button')
 b.type='button';b.textContent=label;if(main!==false)b.className='fix'
 b.onclick=act;row.append(b)
 }
 if(!actions.length)row.remove()
 if(calm.matches)return
 if(before&&el.offsetHeight!==before)el.animate([{height:before+'px'},{height:el.offsetHeight+'px'}],{duration:260,easing:'cubic-bezier(.2,.8,.25,1)'})
 el.querySelectorAll('strong,p,.fixes').forEach((n,i)=>n.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,delay:60+i*45,easing:'ease-out',fill:'backwards'}))
}
