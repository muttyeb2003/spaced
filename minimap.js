import {directions} from './directions.js'
// Keep the floor fixed. Only the player marker moves during a walk.
export function minimap(stage,{maps,ramps,actor},showRoute){
 const card=document.createElement('button')
 card.type='button'
 card.className='walkMap'
 card.innerHTML='<svg viewBox="0 0 160 144" aria-hidden="true"></svg><span></span>'
 const wrap=document.createElement('div')
 wrap.className='mapTools'
 const choose=document.createElement('button'),cancel=document.createElement('button')
 choose.textContent='Directions'
 cancel.textContent='End route'
 cancel.hidden=true
 wrap.append(card,choose,cancel)
 stage.querySelector('section').append(wrap)
 const svg=card.firstChild,caption=card.lastChild
 function toggle(compact){
 card.classList.toggle('compact',compact)
 card.setAttribute('aria-expanded',String(!compact))
 card.setAttribute('aria-label',compact?'Show minimap':'Tap a room for directions or the floor name to collapse')
 }
 toggle(false)
 card.onclick=e=>{
 if(svg.contains(e.target)){
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
 const x=(p.x-ox)/scale,z=(p.y-oz)/scale
 const r=maps[floor].rooms.find(r=>x>=r.x&&x<=r.x+r.size[0]&&z>=r.z&&z<=r.z+r.size[1])
 if(r)return select(floor,r)
 }
 toggle(!card.classList.contains('compact'))
 }
 function shape(parent,name,attrs){
 const el=document.createElementNS('http://www.w3.org/2000/svg',name)
 for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
 parent.append(el)
 return el
 }
 let floor,scale,ox,oz,marker,tiles,current,lastX,lastZ,lastYaw
 let target,guide,line,halo,dot
 const hint=stage.querySelector('small')
 const original=hint.textContent
 function clear(reason){
 showRoute(null,reason)
 target=guide=null
 for(const el of [line,halo,dot])el?.remove()
 cancel.hidden=true
 hint.textContent=original
 }
 cancel.onclick=clear
 function select(i,r){
 clear('select')
 toggle(false)
 target={i,r}
 guide=directions(maps,ramps,i,r)
 cancel.hidden=false
 drawRoute(lastX,lastZ)
 }
 choose.onclick=()=>{
 const panel=document.createElement('dialog')
 panel.className='destination'
 panel.innerHTML='<div><strong>Directions</strong><button type="button">Close</button></div><select aria-label="Destination floor"></select><svg class="destPlan" viewBox="0 0 320 230" aria-hidden="true"></svg><div class="destRooms"></div>'
 const selector=panel.querySelector('select'),list=panel.querySelector('.destRooms')
 maps.forEach((m,i)=>selector.add(new Option(m.label,i,false,i===floor)))
 function fill(){
 const i=selector.selectedIndex
 list.replaceChildren()
 const preview=panel.querySelector('.destPlan')
 preview.replaceChildren()
 const rooms=maps[i].rooms
 const left=Math.min(...rooms.map(r=>r.x)),back=Math.min(...rooms.map(r=>r.z))
 const width=Math.max(...rooms.map(r=>r.x+r.size[0]))-left
 const depth=Math.max(...rooms.map(r=>r.z+r.size[1]))-back
 const unit=Math.min(316/width,226/depth)
 for(const r of rooms){
 const x=160+(r.x-left-width/2)*unit,y=115+(r.z-back-depth/2)*unit
 const w=r.size[0]*unit,h=r.size[1]*unit
 const zone=shape(preview,'g',{})
 const fill=i===floor&&maps[floor].rooms[current]===r?'#9edfc6':r.use==='Stairwell'?'#ffdbad':'#e1ebe5'
 shape(zone,'rect',{x,y,width:w,height:h,fill,stroke:'#365d52','stroke-width':1.6})
 const length=Math.floor(w/7)
 if(length>2&&h>14){
 const label=shape(zone,'text',{x:x+w/2,y:y+h/2,fill:'#153d34','text-anchor':'middle','dominant-baseline':'central','font-size':12})
 label.textContent=r.name.length>length?r.name.slice(0,length-1)+'…':r.name
 }
 zone.onclick=()=>{panel.close();select(i,r)}
 const b=document.createElement('button')
 b.textContent=r.name
 b.onclick=()=>{panel.close();select(i,r)}
 list.append(b)
 }
 }
 selector.onchange=fill;fill()
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>panel.remove()
 stage.append(panel);panel.showModal()
 }
 function drawRoute(x,z){
 if(!target)return
 const {i,r}=target
 if(!actor.climbing&&floor===i&&maps[floor].rooms[current]===r){
 clear();hint.textContent='Arrived · '+r.name
 return
 }
 const route=guide(floor,x,z,actor.ramp)
 showRoute(route)
 if(!route){
 for(const el of [line,halo,dot])el?.remove()
 hint.textContent='No clear route to '+r.name
 return
 }
 if(!line?.isConnected){
 const path=(stroke,width)=>shape(svg,'path',{fill:'none',stroke,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round'})
 halo=path('white',7)
 line=path('#1659ce',4)
 line.classList.add('walkRoute')
 dot=shape(svg,'circle',{r:5,fill:'#1659ce',stroke:'white','stroke-width':2})
 svg.append(marker)
 }
 const points=route.points.map(([a,b])=>[ox+a*scale,oz+b*scale])
 const d='M'+points.join('L')
 for(const el of [line,halo])el.setAttribute('d',d)
 dot.setAttribute('cx',points.at(-1)[0]);dot.setAttribute('cy',points.at(-1)[1])
 const action=route.to===floor?'Follow blue line':route.to>floor?'Go upstairs':'Go downstairs'
 const text=action+' · '+r.name
 if(hint.textContent!==text)hint.textContent=text
 }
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
 function update(i,x,z,yaw){
 if(i!==floor)display(i)
 else if(lastX===x&&lastZ===z&&lastYaw===yaw)return
 if(lastX!==x||lastZ!==z||current===null){
 const index=maps[i].rooms.findIndex(r=>x>=r.x&&x<=r.x+r.size[0]&&z>=r.z&&z<=r.z+r.size[1])
 if(index!==current){
 tiles[current]?.setAttribute('fill','#ebe7db')
 tiles[index]?.setAttribute('fill','#9edfc6')
 current=index
 }
 drawRoute(x,z)
 }
 lastX=x;lastZ=z;lastYaw=yaw
 marker.setAttribute('transform','translate('+(ox+x*scale)+' '+(oz+z*scale)+') rotate('+(-yaw*180/Math.PI)+')')
 }
 update.replan=()=>{
 if(target){
 guide=directions(maps,ramps,target.i,target.r)
 drawRoute(lastX,lastZ)
 }
 }
 return update
}
