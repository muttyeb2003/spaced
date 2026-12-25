import * as T from 'three'
import {workingZone} from './layout.js'

// The stationary parent is the saved placement. All travel is local to it.
export function mechanism(g,item,pos,box,wood,accent,deep){
 const [w,d,h]=item.size
 const kind=item.kind
 g.userData.mechanism=kind
 g.userData.label=item.name
 g.userData.zone=workingZone({...pos,doors:item.doors})
 const part=(parent,color,x,y,z,a,b,c)=>box(parent,color,x*w,y*h,z*d,a*w,b*h,c*d,1)
 function joint(travel,turn=0){
 const child=new T.Group()
 child.userData={id:item.id,travel,turn}
 g.add(child)
 return child
 }
 if(kind==='chair'){
 const seat=joint(-Math.min(d*.96,g.userData.zone.distance-3))
 for(const i of [-1,1])for(const j of [-1,1])part(seat,deep,i*.42,.235,j*.42,.065,.47,.075)
 part(seat,accent,0,.5,0,1,.1,1)
 part(seat,accent,0,.75,-.43,1,.5,.14)
 return
 }
 const top=kind==='counter'?'#fffaf1':wood
 part(g,wood,0,.5,-.48,1,1,.04)
 for(const s of [-1,1])part(g,wood,s*.478,.5,-.015,.044,.96,.91)
 part(g,wood,0,.023,0,1,.046,1)
 part(g,top,0,.977,0,1,.046,1)
 if(kind==='wardrobe'){
 for(const y of [.24,.76])part(g,wood,0,y,0,.93,.024,.88)
 const count=item.doors??2,row=y=>{
 for(const s of [-1,1])for(let i=0;i<3;i++)part(g,[deep,'#fff5db',accent][i],s*.217,y+i*.046,0,.33,.044,.52)
 }
 row(.27)
 if(!count){
 // Two panels that pass in front of each other.
 for(const s of [-1,1]){
 const door=joint(0)
 if(s>0)door.userData.slide=-.45*w
 part(door,accent,s*.234,.5,s<0?.44:.49,.474,.896,.035)
 part(door,'#30403c',s*.42,.52,s<0?.465:.515,.014,.2,.016)
 }
 return
 }
 const leaf=.934/count
 for(let i=0;i<count;i++){
 // Doors open in pairs. An odd one at the end hangs from the right.
 const s=i%2||i===count-1&&count%2?1:-1
 const door=joint(0,s*Math.PI/2)
 door.position.set((-.467+(s<0?i:i+1)*leaf)*w,0,.457*d)
 part(door,accent,-s*leaf/2,.5,0,leaf-.008,.896,.04)
 part(door,'#30403c',-s*(leaf-.054),.52,.033,.019,.14,.026)
 }
 return
 }
 const count=kind==='nightstand'?2:3
 for(let i=0;i<count;i++){
 const drawer=joint(d*.77),y=.05+(i+.5)*.9/count
 part(drawer,kind==='nightstand'?'#fff9ed':accent,0,y,.455,.91,.88/count,.04)
 part(drawer,deep,0,y+.12/count,.487,.27,.05/count,.025)
 part(drawer,wood,0,y-.33/count,.04,.87,.07/count,.8)
 part(drawer,wood,0,y,-.35,.87,.63/count,.035)
 for(const s of [-1,1])part(drawer,wood,s*.425,y,.04,.026,.63/count,.8)
 }
}

export function pickPart(object){
 let node=object
 while(node&&!node.userData.mechanism)node=node.parent
 return node
}
export function pose(part,value){
 part.rotation.y=part.userData.turn*value
 if(part.userData.travel)part.position.z=part.userData.travel*value
 if(part.userData.slide)part.position.x=part.userData.slide*value
}
export function furnitureMotion(redraw,occupy=()=>true){
 const states=new Map(),active=new Set()
 let frame
 function tick(now){
 frame=null
 for(const state of active){
 const t=Math.max(0,Math.min(1,(now-state.start)/state.duration))
 const p=t*t*(3-2*t)
 state.parts.forEach((part,i)=>{
 const value=state.from[i]+(state.to[i]-state.from[i])*p
 state.values[i]=value;pose(part,value)
 })
 if(t===1){
 active.delete(state)
 if(!state.open)occupy(state.g,false)
 }
 redraw(state.g)
 }
 if(active.size)frame=requestAnimationFrame(tick)
 }
 function toggle(object){
 const g=pickPart(object)
 if(!g)return
 const parts=g.children.filter(c=>c.userData.travel!=null)
 let state=states.get(g)
 if(!state){
 state={g,parts,values:parts.map(()=>0),index:parts.length-1}
 states.set(g,state)
 }
 const hit=parts.indexOf(object.parent)
 const wardrobe=g.userData.mechanism==='wardrobe'
 const index=hit<0||wardrobe?state.index:hit
 const open=!state.open||index!==state.index
 if(open&&occupy(g,true)===false)return
 state.index=index;state.open=open
 state.start=performance.now()
 state.from=state.values.slice()
 state.to=parts.map((_,i)=>Number(open&&(wardrobe||i===index)))
 state.duration=matchMedia('(prefers-reduced-motion: reduce)').matches?0:wardrobe?540:420
 active.add(state)
 if(state.duration===0){state.duration=1;state.start-=2}
 if(frame==null)frame=requestAnimationFrame(tick)
 return state
 }
 function reset(){
 cancelAnimationFrame(frame);frame=null
 active.clear();states.clear()
 }
 return {toggle,reset}
}
