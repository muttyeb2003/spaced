import {lengthText} from './units.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'

const calm=matchMedia('(prefers-reduced-motion: reduce)')
const smooth=t=>t*t*(3-2*t)
const settle=t=>1-(1-t)**3
const mix=(a,b,t)=>a+(b-a)*t
const free=o=>o.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})

// Everything here is in centimetres. The boot keeps its opening towards the
// viewer (+z) and its seats at the back (-z).
export function viewer(el,pick){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,10000)
 const render=new T.WebGLRenderer({alpha:true,antialias:true})
 render.setPixelRatio(Math.min(2,devicePixelRatio))
 el.append(render.domElement)
 const controls=new OrbitControls(camera,render.domElement)
 controls.enablePan=false;controls.minZoom=.55;controls.maxZoom=3;controls.maxPolarAngle=Math.PI*.49
 scene.add(new T.HemisphereLight(0xffffff,0xc9d8ef,1.85))
 const light=new T.DirectionalLight(0xfffafa,2.25);light.position.set(-3,8,4);scene.add(light)
 const world=new T.Group(),shell=new T.Group(),load=new T.Group()
 world.add(shell,load);scene.add(world)
 let top=false,need=[1,1],shown=null,shaping=null,labels=[],update=()=>{}
 const things=new Map(),moves=new Set()

 const draw=()=>{
 render.render(scene,camera)
 for(const {node,at} of labels){
 const p=at.clone().applyMatrix4(world.matrixWorld).project(camera)
 node.style.visibility=top&&node===labels[2].node?'hidden':''
 node.style.left=(p.x+1)*50+'%';node.style.top=(1-p.y)*50+'%'
 }
 }
 // One clock for everything that moves.
 let clock=0
 function tick(now){
 clock=0
 for(const m of moves){
 const t=Math.min(1,Math.max(0,(now-m.start)/m.ms))
 if(now>=m.start)m.step(t)
 if(t===1){moves.delete(m);m.done?.()}
 }
 draw()
 if(moves.size)clock=requestAnimationFrame(tick)
 }
 function move(ms,step,delay=0,done){
 if(calm.matches){step(1);done?.();return}
 const m={start:performance.now()+delay,ms,step,done}
 moves.add(m)
 if(!clock)clock=requestAnimationFrame(tick)
 return m
 }
 // A touch drag can deliver several updates between display frames.
 let orbitFrame=0
 controls.addEventListener('change',()=>{
 if(!orbitFrame&&!clock)orbitFrame=requestAnimationFrame(()=>{orbitFrame=0;draw()})
 })
 function resize(){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 render.setSize(w,h)
 const scale=Math.max(need[0]/(w-34),need[1]/(h-26))
 Object.assign(camera,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2})
 camera.updateProjectionMatrix();draw()
 }
 new ResizeObserver(resize).observe(el)
 // Size of a set of boxes as the camera sees them.
 function frame(boxes){
 camera.updateMatrixWorld()
 const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1)
 let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity
 for(const [lo,hi] of boxes)for(let i=0;i<8;i++){
 const p=new T.Vector3(i&1?hi[0]:lo[0],i&2?hi[1]:lo[1],i&4?hi[2]:lo[2])
 const x=p.dot(right),y=p.dot(up)
 a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)
 }
 return {w:b-a,h:d-c,shift:right.multiplyScalar(-(a+b)/2).add(up.multiplyScalar(-(c+d)/2))}
 }
 let subject=[]
 function aim(ms=0){
 if(!subject.length)return
 const f=frame(subject),from={w:need[0],h:need[1],p:world.position.clone()}
 const go=t=>{
 const k=smooth(t)
 need=[mix(from.w,f.w,k),mix(from.h,f.h,k)]
 world.position.lerpVectors(from.p,f.shift,k)
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 const scale=Math.max(need[0]/(w-34),need[1]/(h-26))
 Object.assign(camera,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2})
 camera.updateProjectionMatrix();world.updateMatrixWorld()
 }
 if(ms)move(ms,go);else{go(1);resize()}
 }
 function view(v=false){
 top=v;controls.enableRotate=!v;camera.position.set(...(v?[0,3500,.001]:[1650,1775,3200]));camera.zoom=1
 camera.updateProjectionMatrix();controls.update();aim()
 }
 let start
 render.domElement.onpointerdown=e=>start=[e.clientX,e.clientY]
 render.domElement.onpointerup=e=>{
 if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
 const r=el.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 const hit=ray.intersectObjects([...things.values()].map(t=>t.shell))[0]
 if(hit)pick(hit.object.userData.id)
 }
 function box(parent,size,pos,color,r=0,opacity=1){
 const m=new T.Mesh(r?new RoundedBoxGeometry(...size,3,r):new T.BoxGeometry(...size),new T.MeshStandardMaterial({color,roughness:.54,opacity,transparent:opacity<1,depthWrite:opacity===1}))
 m.position.set(...pos);parent.add(m);return m
 }

 // The boot: floor, dashed outline, and for a car the seat backs, sill and lamps.
 // k runs from 0 (seats up) to 1 (folded flat).
 function buildShell(car){
 for(const l of labels)l.node.remove()
 free(shell);shell.clear();labels=[]
 const unit=(color,opacity=1,r=0)=>box(shell,[1,1,1],[0,0,0],color,r,opacity)
 const floor=unit(car?0x5c6e6c:0xd2e1e6),air=unit(0x94b8cc,.075)
 const wire=(n,color,dash)=>{
 const l=new T.LineSegments(new T.BufferGeometry(),dash?new T.LineDashedMaterial({color,dashSize:2,gapSize:1.6}):new T.LineBasicMaterial({color}))
 l.geometry.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));l.frustumCulled=false
 shell.add(l);return l
 }
 const solid=wire(4,0x64818b),dashed=wire(8,0x64818b,true),grid=wire(18,car?0x71837f:0xacc5cc)
 const put=(l,pairs)=>{
 const a=l.geometry.attributes.position
 pairs.flat(2).forEach((v,i)=>a.array[i]=v);a.needsUpdate=true
 if(l.material.isLineDashedMaterial)l.computeLineDistances()
 }
 for(let i=0;i<3;i++){
 const node=document.createElement('small');el.append(node)
 labels.push({node,at:new T.Vector3()})
 }
 let seat,parts=[]
 if(car){
 seat=new T.Group();shell.add(seat)
 const back=box(seat,[1,1,1],[0,0,0],0x3d4f4d)
 const cushions=[-1,0,1].map(i=>[box(seat,[1,1,1],[0,0,0],0x4d625f),box(seat,[1,1,1],[0,0,0],0x2f3f3d),i])
 seat.lay=(w,length,thick)=>{
 back.scale.set(w,length,thick);back.position.set(0,length/2,-thick/2)
 for(const [pad,head,i] of cushions){
 const s=w/3
 pad.scale.set(s-3,length-5,thick*.5);pad.position.set(i*s,length/2,-thick-.1)
 head.scale.set(s*.55,13,thick*.8);head.position.set(i*s,length+8.5,-thick*.55)
 }
 }
 const sill=box(shell,[1,1,1],[0,0,0],0xf4f7f5),lip=box(shell,[1,1,1],[0,0,0],0x24433d)
 const lamps=[-1,1].map(i=>[box(shell,[1,1,1],[0,0,0],0xf4f7f5),box(shell,[1,1,1],[0,0,0],0xd9422e),i])
 parts=(w,d,h)=>{
 sill.scale.set(w+30,15,9);sill.position.set(0,-9,d/2+5)
 lip.scale.set(w,2.2,10);lip.position.set(0,-1.1,d/2+4.6)
 for(const [post,lamp,i] of lamps){
 const tall=Math.min(h*.86,40)
 post.scale.set(15,tall,8);post.position.set(i*(w/2+7.5),tall/2-1.5,d/2+4.4)
 lamp.scale.set(8,tall*.62,2);lamp.position.set(i*(w/2+8),tall*.55,d/2+8.6)
 }
 }
 }
 return (w,d,h,k)=>{
 const u=Math.max(w,d,h)/110,x=w/2,z=d/2
 const ground=car?Math.min(d,car.d):d
 floor.scale.set(w,1.4*u,ground);floor.position.set(0,-.7*u-.05,z-ground/2)
 air.scale.set(w,h,d);air.position.set(0,h/2,0)
 put(solid,[[[-x,0,-z],[x,0,-z]],[[-x,0,z],[x,0,z]],[[-x,0,-z],[-x,0,z]],[[x,0,-z],[x,0,z]]])
 put(dashed,[...[-1,1].flatMap(i=>[[[-x,h,i*z],[x,h,i*z]],[[i*x,h,-z],[i*x,h,z]]]),...[-1,1].flatMap(i=>[-1,1].map(j=>[[i*x,0,j*z],[i*x,h,j*z]]))])
 put(grid,Array.from({length:9},(_,i)=>(i+1)/10-.5).flatMap(i=>[[[i*w,.12,-z],[i*w,.12,z]],[[-x,.12,i*d],[x,.12,i*d]]]))
 const text=[w,d,h],spots=[[0,-5*u-(car?12:0),z+(car?14:6*u)],[x+(car?20:9*u),-3*u,0],car?[-x-8,h+9,z+4]:[-x-7*u,h/2,z]]
 labels.forEach((l,i)=>{l.node.textContent=lengthText(Math.round(text[i]));l.at.set(...spots[i])})
 if(seat){
 // Folded, the seat back lies level with the boot floor and becomes part of it.
 const span=Math.max(20,car.fold-car.d),tall=Math.min(span,60)
 seat.lay(w,mix(tall,span,smooth(k)),9)
 seat.position.set(0,-.05,z-ground)
 seat.rotation.x=-Math.PI/2*smooth(k)
 parts(w,d,h)
 }
 }
 }

 // One bag. The group's origin is the middle of its base.
 function build(t,size){
 const [a,b,c]=size,k=Math.min(a,b,c)/25
 const g=new T.Group(),body=new T.Group();g.add(body);body.position.y=c/2
 const col=new T.Color(t.color),dark=col.clone().multiplyScalar(.48)
 const shape=box(body,[a-.6*k,c-.65*k,b-.6*k],[0,0,0],col,2.5*k)
 shape.userData.id=t.id
 if(t.kind==='case'){
 box(body,[a-.4*k,.78*k,b-.4*k],[0,0,0],0x283744,.35*k)
 for(let j=1;j<=9;j++)box(body,[a*.038,k,b*.75],[(j-5)*a*.09,c/2-.52*k,0],col,.5*k)
 box(body,[a*.22,k,k],[0,1.7*k,b/2-.45*k],0x243745,.4*k)
 for(let j of [-1,1])box(body,[a*.025,2*k,k],[j*a*.1,.9*k,b/2-.45*k],0x293441,.25*k)
 }else if(t.kind==='parcel'){
 box(body,[a*.14,c-.4*k,b-.37*k],[0,0,0],col.clone().lerp(new T.Color('white'),.32),.4*k)
 box(body,[a*.26,.4*k,b*.25],[a*.22,c/2-.28*k,b*.18],0xfffbea)
 for(let j=0;j<6;j++)box(body,[a*.012,.15*k,b*.12],[a*(.145+j*.03),c/2-.05*k,b*.18],0x383939)
 }else{
 for(let j of [-1,1])box(body,[a*.075,c-.35*k,b-.32*k],[j*a*.26,0,0],dark,.65*k)
 box(body,[a*.29,.9*k,b*.065],[0,c/2-.4*k,0],dark,.42*k)
 }
 const glow=box(body,[a+1.6*k,c+1.6*k,b+1.6*k],[0,0,0],0xffffff,2*k,.31);glow.visible=false
 g.userData.glow=glow
 return {g,shell:shape,key:look(t,size)}
 }
 const look=(t,size)=>size.join()+t.color+t.kind

 // space: [width, depth, height]. boxes: placed bags. out: bags with no place.
 // car: {d, fold} when the space is a car boot whose seats can fold.
 function set(space,boxes,{selected=null,reset=false,car=null,out=[],drop=false}={}){
 const [w,d,h]=space
 const folded=car?Math.min(1,Math.max(0,(d-car.d)/Math.max(1,car.fold-car.d))):0
 const next={w,d,h,k:folded,car:car?[car.d,car.fold].join():''}
 const first=!shown||reset&&shown.car!==next.car
 if(!shown||shown.car!==next.car){update=buildShell(car);if(shown)Object.assign(shown,{car:next.car})}
 const changed=!shown||['w','d','h','k'].some(q=>shown[q]!==next[q])
 const from=shown||{w:w*.9,d:d*.9,h:2,k:folded}
 if(changed){
 const a=shaping?{...shaping.now}:{...from}
 if(shaping)moves.delete(shaping.move)
 shown=next
 const state=shaping={now:a}
 state.move=move(720,t=>{
 const e=settle(t)
 const now={};for(const q of ['w','d','h'])now[q]=mix(a[q],next[q],e)
 now.k=mix(a.k,next.k,t)
 state.now=now
 update(now.w,now.d,now.h,now.k)
 },0,()=>{if(shaping===state)shaping=null})
 }else if(!shaping)update(w,d,h,folded)

 // Bags with no place wait beside the boot, on the ground.
 const ground=car?-14:0,waiting=[]
 let z=d/2,x=w/2+(car?38:26)
 let wide=0
 for(const t of out){
 const size=t.d.slice().sort((p,q)=>q-p)
 const [a,b,c]=[size[1],size[0],size[2]]
 if(z-b<-d/2-4&&wide){z=d/2;x+=wide+12;wide=0}
 waiting.push({...t,size:[a,b,c],at:[x+a/2,ground,z-b/2]})
 z-=b+9;wide=Math.max(wide,a)
 }
 const wanted=[...boxes.map(b=>({...b,size:b.d,at:[b.p[0]+b.d[0]/2-w/2,b.p[2],b.p[1]+b.d[1]/2-d/2],placed:true})),...waiting]
 for(const [id,thing] of things)if(!wanted.some(t=>t.id===id)){
 things.delete(id);moves.delete(thing.move)
 const s=thing.g.scale.x
 move(200,t=>thing.g.scale.setScalar(Math.max(.01,s*(1-t))),0,()=>{load.remove(thing.g);free(thing.g)})
 }
 let turn=0
 for(const t of wanted){
 const old=things.get(t.id)
 let thing=old
 const to=new T.Vector3(...t.at)
 let begin
 if(old)moves.delete(old.move)
 if(!old||old.key!==look(t,t.size)){
 thing={...build(t,t.size),placed:old?old.placed:t.placed}
 if(old){begin=old.g.position.clone();load.remove(old.g);free(old.g)}
 // New bags come in over the sill.
 else begin=first?to.clone().add(new T.Vector3(0,h*.5+18,0)):new T.Vector3(to.x,to.y+h*.75+26,to.z+(t.placed?d*.35:0))
 thing.g.position.copy(begin)
 load.add(thing.g);things.set(t.id,thing)
 if(!old&&!calm.matches)thing.g.scale.setScalar(.01)
 }else begin=old.g.position.clone()
 thing.g.userData.glow.visible=t.id===selected
 const far=begin.distanceTo(to)
 if(far<.5){thing.g.position.copy(to);thing.g.scale.setScalar(1);thing.placed=t.placed;continue}
 if(old)thing.g.scale.setScalar(1)
 const lift=old?Math.min(46,8+far*.22)+(old.placed!==t.placed?h*.55:0):0
 const fresh=!old,was=thing.placed
 thing.move=move(drop?460:560,q=>{
 const e=smooth(q)
 thing.g.position.lerpVectors(begin,to,e)
 thing.g.position.y+=Math.sin(Math.PI*e)*lift
 if(fresh)thing.g.scale.setScalar(Math.min(1,.2+q*2.4))
 },changed&&!first?260+turn*70:turn*(drop?0:75),()=>{
 // A bag that has just lost its place shakes once, like a head.
 if(!t.placed&&(fresh||was))thing.move=move(420,q=>{thing.g.position.x=to.x+Math.sin(q*Math.PI*5)*(1-q)*3.4})
 })
 thing.placed=t.placed
 turn++
 }
 subject=[[[-w/2-(car?16:0),car?-16:-2,-d/2-(car?6+folded*8:0)],[w/2+(car?16:0),Math.max(h,car&&folded<.5?80:0),d/2+(car?12:0)]]]
 for(const t of waiting)subject.push([[t.at[0]-t.size[0]/2,ground,t.at[2]-t.size[1]/2],[t.at[0]+t.size[0]/2,ground+t.size[2],t.at[2]+t.size[1]/2]])
 if(first||reset)view(top);else aim(changed||waiting.length?680:320)
 if(!moves.size)draw()
 }
 view()
 return {view,set,zoom:q=>{camera.zoom=T.MathUtils.clamp(camera.zoom*q,.55,3);camera.updateProjectionMatrix();draw()},
 // For drawing the pictures on the start page.
 parts:{shell,load,things},picture:()=>{draw();return render.domElement.toDataURL('image/png')}}
}
