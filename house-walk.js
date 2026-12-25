import {palettes} from './palettes.js'
import {detailed,footShade} from './detail.js'
import {passage,buildPanels} from './passage.js'
import {pickPart} from './furniture-motion.js'
import * as T from 'three'
import {walls,placed} from './routes.js'
import {buildInterior} from './studio.js'
import {walkRoom} from './explore.js'

const rise=285,steps=16
const inside=(b,x,z,p=0)=>x>b.x-p&&x<b.x+b.w+p&&z>b.z-p&&z<b.z+b.d+p
export function navigation(floors){
 const maps=floors.map((f,i)=>{
 const items=f.rooms.flatMap(r=>placed(r).map(b=>({...b,x:r.x+b.x,z:r.z+b.z})))
 return {...walls(f),items,rooms:f.rooms,label:f.label||'Floor '+(i+1)}
 })
 const ramps=[]
 maps.forEach((m,i)=>{
 for(const b of m.items){
 if(b.kind!=='stairs'||!maps[i+1])continue
 const top=maps[i+1].items.find(t=>t.kind==='stairs'&&t.x===b.x&&t.z===b.z&&t.w===b.w&&t.d===b.d&&t.r===b.r)
 if(!top)continue
 const axis=b.r%2?'x':'z',len=axis==='x'?b.w:b.d
 const dir=[-1,-1,1,1][b.r]
 const start=b[axis]+(dir<0?len:0)
 const ramp={b,top,i,axis,len,start,dir,progress:(x,z)=>((axis==='x'?x:z)-start)*dir/len}
 ramps.push(ramp)
 }
 })
 for(const m of maps)m.blocks=[...m.segments,...m.items.filter(b=>!ramps.some(r=>r.b===b||r.top===b))]
 function room(i,x,z){return maps[i].rooms.find(r=>x>=r.x&&z>=r.z&&x<=r.x+r.size[0]&&z<=r.z+r.size[1])}
 function fits(i,x,z){return !!room(i,x,z)&&!maps[i].blocks.some(b=>inside(b,x,z,14))}
 // Within this much of either end you can step on or off a flight sideways.
 const ledge=34
 function player(i){
 let ramp=null,y=i*rise
 function land(level){i=level;ramp=null;y=i*rise;return true}
 function move(x,z){
 if(ramp){
 const t=ramp.progress(x,z),b=ramp.b
 const past=ramp.axis==='z'?Math.max(b.x+10-x,x-b.x-b.w+10):Math.max(b.z+10-z,z-b.z-b.d+10)
 if(t>0&&t<1){
 if(past<=0){y=(ramp.i+t)*rise;return true}
 const level=ramp.i+Number(t>.5),far=Math.min(t,1-t)*ramp.len
 if(far<=ledge&&!inside(b,x,z)&&fits(level,x,z))return land(level)
 return false
 }
 const next=ramp.i+Number(t>=1)
 return fits(next,x,z)?land(next):false
 }
 // Stairs can stand on top of each other, one flight down and one up.
 const here=ramps.filter(r=>(r.i===i||r.i+1===i)&&inside(r.b,x,z))
 if(here.length){
 const r=here.find(r=>Math.abs(r.progress(x,z)-(i-r.i))*r.len<=ledge)
 if(!r)return false
 const t=r.progress(x,z)
 // Keep to the treads, not the strings at the side.
 ramp=r;y=(r.i+t)*rise;return true
 }
 return fits(i,x,z)
 }
 return {move,save:()=>({i,ramp}),load(s){i=s.i;ramp=s.ramp},get y(){return y},get floor(){return i},get ramp(){return ramp},get climbing(){return !!ramp}}
 }
 return {maps,ramps,room,fits,player}
}

export function walkHouse(floors,level,notify){
 const {maps,ramps,player,room,fits}=navigation(floors)
 const actor=player(level)
 const doors=[]
 const parts=[],pick=[],moving=new Map(),shadeSpots=[]
 function box(x,y,z,w,h,d,color){
 if(w>0&&h>0&&d>0)parts.push([new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),new T.Color(color)])
 }
 function slab(r,y,holes,color){
 let rects=[{x:r.x,z:r.z,w:r.size[0],d:r.size[1]}]
 for(const b of holes){
 rects=rects.flatMap(a=>{
 const x=Math.max(a.x,b.x),z=Math.max(a.z,b.z),u=Math.min(a.x+a.w,b.x+b.w),v=Math.min(a.z+a.d,b.z+b.d)
 if(x>=u||z>=v)return [a]
 return [{...a,w:x-a.x},{...a,x:u,w:a.x+a.w-u},{x,z:a.z,w:u-x,d:z-a.z},{x,z:v,w:u-x,d:a.z+a.d-v}]
 })
 }
 for(const a of rects)box(a.x+a.w/2,y,a.z+a.d/2,a.w,6,a.d,color)
 }
 maps.forEach((m,i)=>{
 const base=i*rise
 const down=ramps.filter(r=>r.i+1===i).map(r=>r.b),up=ramps.filter(r=>r.i===i).map(r=>r.b)
 for(const r of m.rooms){
 const group=new T.Group()
 group.position.set(r.x,base,r.z)
 if(!m.rooms.some(q=>q.z+q.size[1]===r.z&&q.x<r.x+r.size[0]&&q.x+q.size[0]>r.x)&&(r.win??33)>0){
 const w=Math.min(r.size[0]*.7,r.size[0]*(r.win??33)/100)
 const cx=r.x+Math.max(w/2+8,Math.min(r.size[0]-w/2-8,r.size[0]*(r.center??60)/100))
 box(cx,base+155,r.z+4,w+12,129,4,'#fff6e7')
 box(cx,base+155,r.z+7,w,117,3,'#91cfea')
 box(cx,base+146,r.z+7.4,w,26,3,'#d8eef6');box(cx,base+109,r.z+7.8,w,25,3,'#9fc9a4');box(cx,base+101,r.z+8.2,w,9,3,'#7db086')
 box(cx,base+91,r.z+11,w+22,4,17,'#fff6e7');box(cx,base+229,r.z+13,w+54,3,3,'#8d5f3f')
 for(const s of [-1,1])for(let k=0;k<4;k++)box(cx+s*(w/2+19-k*7),base+158,r.z+11+k%2*2.4,6.6,140,5,palettes[r.theme??0][5])
 box(cx,base+155,r.z+10,4,118,3,'#fff6e7')
 box(cx,base+155,r.z+10,w,4,3,'#fff6e7')
 }
 const list=placed(r).filter(b=>b.kind!=='stairs'||![...up,...down].some(t=>t.x===r.x+b.x&&t.z===r.z+b.z))
 for(const b of list)shadeSpots.push({x:r.x+b.x+b.w/2,y:base+1.2,z:r.z+b.z+b.d/2,w:b.w,d:b.d})
 buildInterior(r,list,group,{overview:true}).moves.forEach(fn=>fn(1))
 group.updateMatrixWorld(true)
 const cut=down.some(b=>inside(b,r.x+r.size[0]/2,r.z+r.size[1]/2)||room(i,b.x+1,b.z+1)===r)
 group.traverse(o=>{
 if(!o.isMesh)return
 const {width,height,depth}=o.geometry.parameters
 const g=pickPart(o)
 if(g){
 if(!moving.has(g)){
 moving.set(g,[])
 const zone=g.userData.zone
 zone.x+=r.x;zone.z+=r.z;g.userData.level=i
 }
 pick[parts.length]=o
 moving.get(g).push({o,index:parts.length,size:new T.Vector3(width,height,depth)})
 }
 if(!cut||o.parent!==group||o.position.y>0)parts.push([o.matrixWorld.clone().scale(new T.Vector3(width,height,depth)),o.material.color])
 o.geometry.dispose();o.material.dispose()
 })
 if(cut)slab(r,base-3,down,'#e6be91')
 slab(r,base+273,up,'#fff9ee')
 }
 for(const s of m.segments){
 const x=s.x+s.w/2,z=s.z+s.d/2
 box(x,base+135,z,s.w+5,270,s.d+5,'#e3e2d5')
 box(x,base+5,z,s.w+7,10,s.d+7,'#906749')
 }
 for(const g of m.doors.filter(g=>g.width)){
 if(g.width<g.max){
 const door=passage(g,i)
 doors.push(door)
 buildPanels(door,base,parts,pick,box)
 }
 const jamb=parts.length
 const mid=(g.lo+g.hi)/2
 box(g.axis?mid:g.at,base+245,g.axis?g.at:mid,g.axis?g.width:6,50,g.axis?6:g.width,'#e3e2d5')
 for(const a of [g.lo,g.hi])box(g.axis?a:g.at,base+110,g.axis?g.at:a,g.axis?6:10,220,g.axis?10:6,'#976442')
 if(g.width<g.max)for(const index of [jamb+1,jamb+2])pick[index]={door:doors.at(-1)}
 box(g.axis?mid:g.at,base+218,g.axis?g.at:mid,g.axis?g.width:10,6,g.axis?10:g.width,'#976442')
 }
 })
 for(const {i,b,axis,start,dir,len} of ramps){
 for(let j=0;j<steps;j++){
 const h=(j+1)*rise/steps,t=start+dir*(j+.5)*len/steps
 box(axis==='x'?t:b.x+b.w/2,i*rise+h/2,axis==='z'?t:b.z+b.d/2,axis==='x'?len/steps:b.w,h,axis==='z'?len/steps:b.d,j%2?'#ca915e':'#dea675')
 }
 }
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),detailed(new T.MeshStandardMaterial({roughness:.72}),{rise}),parts.length)
 parts.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)})
 const under=footShade(shadeSpots)
 if(under)mesh.add(under)
 function refresh(g){
 g.updateMatrixWorld(true)
 const matrix=new T.Matrix4()
 for(const {o,index,size} of moving.get(g)){
 mesh.setMatrixAt(index,matrix.copy(o.matrixWorld).scale(size))
 }
 mesh.instanceMatrix.needsUpdate=true
 }
 function tickDoors(now){
 for(const door of doors)if(door.tick(now))door.paint(mesh)
 }
 const spawn=(r)=>{
 const x=r.x+r.size[0]/2,z=r.z+r.size[1]/2
 for(let radius=0;radius<Math.max(...r.size);radius+=10)for(let a=-radius;a<=radius;a+=10)for(const [dx,dz] of [[a,radius],[a,-radius],[radius,a],[-radius,a]]){
 if(room(level,x+dx,z+dz)===r&&fits(level,x+dx,z+dz)&&!doors.some(d=>d.level===level&&d.occupied(x+dx,z+dz))&&!ramps.some(t=>inside(t.b,x+dx,z+dz)))return {x:x+dx,z:z+dz,yaw:0}
 }
 }
 let start
 // Begin just inside the living room, looking in. Other floors begin on the landing.
 const lounge=maps[level].rooms.find(r=>r.use==='Living')
 if(lounge){
 const way=maps[level].doors.find(g=>g.width&&g.axis&&g.at===lounge.z+lounge.size[1]&&g.lo>=lounge.x&&g.hi<=lounge.x+lounge.size[0])
 const x=way?(way.lo+way.hi)/2:lounge.x+lounge.size[0]/2
 for(let z=lounge.z+lounge.size[1]-60;z>lounge.z+lounge.size[1]*.4&&!start;z-=10)if(fits(level,x,z)&&!doors.some(d=>d.level===level&&d.occupied(x,z)))start={x,z,yaw:0}
 }
 const inLounge=!!start
 if(!start)for(const r of maps[level].rooms.slice().sort((a,b)=>Number(b.use==='Hall')-Number(a.use==='Hall'))){start=spawn(r);if(start)break}
 if(start&&!inLounge){
 const hall=room(level,start.x,start.z)
 const entry=maps[level].doors.find(g=>g.width&&g.axis&&g.at===hall.z&&g.lo>=hall.x&&g.hi<=hall.x+hall.size[0])
 if(entry&&fits(level,(entry.lo+entry.hi)/2,start.z))start.x=(entry.lo+entry.hi)/2
 }
 const dispose=()=>{under?.geometry.dispose();under?.material.dispose();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()}
 if(!start){dispose();return notify('No clear space to walk here')}
 function stairs(){
 const r=ramps.find(t=>t.i===actor.floor||t.i+1===actor.floor)
 if(!r||actor.climbing)return
 const {b,axis,dir,len}=r,up=r.i===actor.floor
 const t=r.start+(up?-5:len+5)*dir
 const x=axis==='x'?t:b.x+b.w/2,z=axis==='z'?t:b.z+b.d/2
 if(!fits(actor.floor,x,z))return
 return {x,z,yaw:Math.atan2(axis==='x'?-dir:0,axis==='z'?-dir:0)+(up?0:Math.PI),pitch:up?.32:-.78}
 }
 walkRoom(mesh,{size:[1,1,270]},[],notify,{doors,tickDoors,pick,refresh,maps,ramps,rise,steps,start,actor,dispose,stairs:ramps.length?stairs:null,label:(x,z)=>actor.climbing?'Stairs':(floors[actor.floor].label||'Floor '+(actor.floor+1))+' · '+(room(actor.floor,x,z)?.name||'')})
}
