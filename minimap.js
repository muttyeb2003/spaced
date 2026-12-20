// Keep the floor fixed. Only the player marker moves during a walk.
export function minimap(stage,maps){
 const card=document.createElement('button')
 card.type='button'
 card.className='walkMap'
 card.innerHTML='<svg viewBox="0 0 160 144" aria-hidden="true"></svg><span></span>'
 stage.querySelector('section').append(card)
 const svg=card.firstChild,caption=card.lastChild
 function toggle(compact){
 card.classList.toggle('compact',compact)
 card.setAttribute('aria-expanded',String(!compact))
 card.setAttribute('aria-label',compact?'Show minimap':'Collapse minimap')
 }
 toggle(false)
 card.onclick=()=>toggle(!card.classList.contains('compact'))
 function shape(parent,name,attrs){
 const el=document.createElementNS('http://www.w3.org/2000/svg',name)
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
 parent.append(el)
 return el
 }
 let floor,scale,ox,oz,marker,tiles,current,lastX,lastZ,lastYaw
 function display(i){
 floor=i
 card.dataset.floor=i
 const {rooms,items,segments,label}=maps[i]
 caption.textContent=label
 svg.replaceChildren()
 const left=Math.min(...rooms.map(r=>r.x)),back=Math.min(...rooms.map(r=>r.z))
 const w=Math.max(...rooms.map(r=>r.x+r.size[0]))-left
 const d=Math.max(...rooms.map(r=>r.z+r.size[1]))-back
 scale=Math.min(138/w,122/d)
 ox=80-(left+w/2)*scale
 oz=72-(back+d/2)*scale
 const plan=shape(svg,'g',{transform:'translate('+ox+' '+oz+') scale('+scale+')'})
 const rect=(x,y,width,height,fill)=>shape(plan,'rect',{x,y,width,height,fill})
 tiles=rooms.map(r=>rect(r.x,r.z,r.size[0],r.size[1],'#ebe7db'))
 for(const b of items){
 const stairs=b.kind==='stairs'
 rect(b.x,b.z,b.w,b.d,stairs?'#eb9955':'#a6b4a9')
 if(stairs)for(let j=1;j<6;j++){
 const horizontal=b.w>b.d
 rect(b.x+(horizontal?b.w*j/6:0),b.z+(horizontal?0:b.d*j/6),horizontal?1/scale:b.w,horizontal?b.d:1/scale,'#fff2d6')
 }
 }
 const path=segments.map(s=>'M'+s.x+' '+s.z+'l'+s.w+' '+s.d).join('')
 shape(plan,'path',{d:path,fill:'none',stroke:'#284842','stroke-width':2.3/scale,'stroke-linecap':'square'})
 marker=shape(svg,'g',{class:'walkPin'})
 shape(marker,'path',{d:'M0 0L-15 -22Q0 -31 15 -22Z',fill:'#00785d',opacity:.24})
 shape(marker,'path',{d:'M0 -11L8 8L0 5L-8 8Z',fill:'#00614e',stroke:'white','stroke-width':2,'stroke-linejoin':'round'})
 current=null
 }
 return (i,x,z,yaw)=>{
 if(i!==floor)display(i)
 else if(lastX===x&&lastZ===z&&lastYaw===yaw)return
 if(lastX!==x||lastZ!==z||current===null){
 const index=maps[i].rooms.findIndex(r=>x>=r.x&&x<=r.x+r.size[0]&&z>=r.z&&z<=r.z+r.size[1])
 if(index!==current){
 tiles[current]?.setAttribute('fill','#ebe7db')
 tiles[index]?.setAttribute('fill','#9edfc6')
 current=index
 }
 }
 lastX=x;lastZ=z;lastYaw=yaw
 marker.setAttribute('transform','translate('+(ox+x*scale)+' '+(oz+z*scale)+') rotate('+(-yaw*180/Math.PI)+')')
 }
}
