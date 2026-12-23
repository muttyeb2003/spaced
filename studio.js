import {mechanism,pickPart,furnitureMotion} from './furniture-motion.js'
import {doorZone,overlaps} from './layout.js'
import {doorModel,setLeaf} from './doors.js'
import {walkRoom,previewAR} from './explore.js'
import {sunlight} from './lifestyle.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
export const palettes=[
 ['Sage','#86ae9d','#d9e6da','#cc9364','#286761','#f3dcba'],
 ['Dusk','#9688cb','#d9d6ed','#a37668','#443866','#ead5ce'],
 ['Clay','#e2825c','#f6deca','#b87b45','#854535','#ffdfac'],
 ['Coast','#659cd0','#d8e9f1','#cca677','#274668','#f7e4ca']]
const snow='#fffbf3',ink='#293440'
export function studio(el,select){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,16000)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const canvas=renderer.domElement
 el.append(canvas)
 const ctl=new OrbitControls(cam,canvas)
 ctl.enablePan=false;ctl.minZoom=.58;ctl.maxZoom=3;ctl.maxPolarAngle=1.43
 const key=new T.DirectionalLight(0xffebda,2.15)
 key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.7
 const sky=new T.HemisphereLight(0xfffbf5,0xd3c8da,1.94)
 const glow=new T.PointLight(0xffaf52,0)
 scene.add(sky,key,key.target,glow)
 let settle=()=>{},root,back,left,span,frame,objects=[],hits=[],start
 function draw(){
 if(!root||!el.clientWidth)return
 back.visible=cam.position.z>0;left.visible=cam.position.x>0
 renderer.render(scene,cam)
 }
 function resize(){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h||!span)return
 renderer.setSize(w,h)
 const unit=span/Math.min(w,h*1.22)
 Object.assign(cam,{left:-w*unit/2,right:w*unit/2,top:h*unit/2,bottom:-h*unit/2})
 cam.updateProjectionMatrix();draw()
 }
 function reset(){
 cam.position.set(2750,3200,5100);cam.zoom=1;cam.updateProjectionMatrix();ctl.update();draw()
 }
 reset()
 // A touch drag can deliver several updates between display frames.
 let orbitFrame=0
 ctl.addEventListener('change',()=>{
 if(!orbitFrame)orbitFrame=requestAnimationFrame(()=>{orbitFrame=0;draw()})
 })
 new ResizeObserver(resize).observe(el)
 const motion=furnitureMotion(draw)
 const actions=document.createElement('div')
 actions.className='pieceMotion';actions.hidden=true
 actions.innerHTML='<button type="button"></button><button type="button">Edit</button>'
 el.append(actions)
 const [toggle,edit]=actions.children
 function activate(object){
 const result=motion.toggle(object)
 if(!result)return
 const {g,open}=result
 const chair=g.userData.mechanism==='chair'
 const action=chair?(open?'Push in':'Pull out'):(open?'Close':'Open')
 toggle.textContent=action+' '+g.userData.label
 toggle.onclick=()=>activate(g)
 edit.onclick=()=>select(g.userData.id)
 actions.hidden=false
 }
 canvas.onpointerdown=e=>start=e.isPrimary?[e.clientX,e.clientY]:null
 canvas.onpointercancel=()=>start=null
 canvas.onpointerup=e=>{
 if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>6)return
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-2*(e.clientY-rect.top)/rect.height},cam)
 const hit=ray.intersectObjects(hits,false)[0]
 if(hit&&pickPart(hit.object))activate(hit.object)
 else{actions.hidden=true;if(hit)select(hit.object.userData.id)}
 }
 // miss: a piece with no place, standing in its best spot with the floor it needs.
 function show(room,list,entering=false,miss=null,proud=null){
 motion.reset();actions.hidden=true
 cancelAnimationFrame(frame)
 const old=new Map((entering?[]:objects).map(g=>[g.userData.id,[g.position.clone(),g.rotation.y]]))
 if(root){scene.remove(root);root.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})}
 objects=[];hits=[]
 const [W,D,H]=room.size,[,accent,baseWall,wood,deep,sand]=palettes[room.theme]
 const wall=room.wallColor||baseWall
 const S=Math.max(W,D),height=Math.min(H,S*.54)
 span=Math.max(W*.9+D*.48,(W*.48+D*.9)*.56+height*.87)*1.16
 sky.color.set(room.night?0xa4adff:0xfffbf5)
 sky.intensity=room.night?.85:1.94
 key.color.set(room.night?0x859efb:0xffebda)
 key.intensity=room.night?.82:2.15
 glow.position.set(W*.31,height*.72,D*.35)
 glow.intensity=room.night?S*S*.53:0
 key.position.set(S*1.1,2*S,.7*S)
 if(room.sun&&!room.night){
 const {up,right,out,lit}=sunlight(room.sun)
 key.position.set(right*S*2,Math.max(.05,up)*S*2,-out*S*2)
 key.intensity=lit?2.7:.35;sky.intensity=up<=0?.68:1.85
 }
 Object.assign(key.shadow.camera,{left:-S,right:S,top:S,bottom:-S,near:1,far:5*S})
 key.shadow.camera.updateProjectionMatrix()
 root=new T.Group();scene.add(root);root.position.set(-W/2,-height*.31,-D/2)
 const model=buildInterior(room,miss?[...list,miss.b]:list,root,{old,objects,hits})
 back=model.back;left=model.left
 const moves=model.moves
 resize()
 const start=performance.now(),instant=entering||matchMedia('(prefers-reduced-motion: reduce)').matches
 function tick(now){
 const t=instant?1:Math.min(1,(now-start)/620)
 moves.forEach(fn=>fn(t*t*(3-2*t)));draw()
 if(t<1)frame=requestAnimationFrame(tick)
 }
 settle=()=>{cancelAnimationFrame(frame);moves.forEach(fn=>fn(1));draw()}
 tick(start)
 clearTimeout(demo);cancelAnimationFrame(pulse)
 if(miss)explain(room,list,miss)
 // The piece you came to check opens once, to show it really can.
 const star=proud!=null&&!instant&&objects.find(g=>g.userData.id===proud)
 if(star&&star.userData.mechanism)demo=setTimeout(()=>{motion.toggle(star);demo=setTimeout(()=>motion.toggle(star),1500)},760)
 }
 let demo=0,pulse=0
 function explain(room,list,{b,zone,have}){
 const thing=objects.find(g=>g.userData.id===b.id)
 thing?.traverse(m=>{if(m.material){m.material.color.lerp(new T.Color('#d8452a'),.62);m.material.transparent=true;m.material.opacity=.9}})
 if(!zone)return draw()
 const slab=(x,z,w,d,tall,color,opacity)=>{
 const m=new T.Mesh(new T.BoxGeometry(w,tall,d),new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false}))
 m.position.set(x+w/2,tall/2+.8,z+d/2);root.add(m);return m
 }
 // The free part of the floor in front, then the part that is taken.
 const free=Math.max(0,Math.min(have,zone.distance)),short=zone.distance-free
 const cut=(from,to)=>b.r===0?[b.x,b.z+b.d+from,b.w,to-from]:b.r===2?[b.x,b.z-to,b.w,to-from]:b.r===1?[b.x+b.w+from,b.z,to-from,b.d]:[b.x-to,b.z,to-from,b.d]
 if(free)slab(...cut(0,free),1.5,'#ffb648',.55)
 const hot=short>0?slab(...cut(free,zone.distance),70,'#e0391b',.5):null
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return draw()
 demo=setTimeout(()=>{if(thing)motion.toggle(thing)},700)
 const born=performance.now(),beat=now=>{
 const t=(now-born)/1000
 if(hot)hot.material.opacity=.34+.22*Math.sin(t*4.2)
 draw()
 if(t<6&&root===hot?.parent)pulse=requestAnimationFrame(beat)
 }
 if(hot)pulse=requestAnimationFrame(beat)
 }
 function snapshot(){
 draw()
 const image=document.createElement('canvas')
 image.width=canvas.width;image.height=canvas.height
 const ctx=image.getContext('2d')
 ctx.fillStyle=el.closest('.night')?'#202941':'#e5eee9'
 ctx.fillRect(0,0,image.width,image.height)
 ctx.drawImage(canvas,0,0)
 return image.toDataURL('image/png')
 }
 return {show,reset,resize,snapshot,door:t=>{setLeaf(root?.getObjectByName('doorPanel'),t);draw()},
 walk:(room,list,notify)=>{settle();walkRoom(root,room,list,notify)},
 ar:(id,notify)=>previewAR(objects.find(g=>g.userData.id===id),notify)}
}


export function buildInterior(room,list,root,{old=new Map(),objects=[],hits=[],overview=false}={}){
 const [W,D,H]=room.size,[,accent,baseWall,wood,deep,sand]=palettes[room.theme]
 const wall=room.wallColor||baseWall
 const S=Math.max(W,D),height=Math.min(H,S*.54)
 function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 function box(g,c,x,y,z,w,h,d,r=0){
 const geo=r&&!overview?new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d)
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:c,roughness:.83}))
 m.position.set(x,y,z);g.add(m);m.castShadow=m.receiveShadow=true
 if(g.userData.id!=null){hits.push(m);m.userData.id=g.userData.id}
 return m
 }
 box(root,'#aa8265',W/2,-7,D/2,W+6,13,D+6,3)
 const boards=[['#ebcda8','#e4c49c','#f1d6b2'],['#946d52','#845e47','#9c7354'],['#edece9','#edece9','#edece9'],['#635951','#514942','#72685d']][room.floor||0]
 const planks=room.floor===2?10:18
 for(let i=0;i<planks;i++){
 const z=(i+.5)*D/planks
 if(room.floor===2){for(let j=0;j<10;j++)box(root,boards[0],W*(j+.5)/10,-.4,z,W/10-.7,.8,D/10-.7);continue}
 const split=W*(.21+(i*7%13)*.048)
 for(const [a,b] of [[0,split],[split,W]])box(root,boards[(i+Number(a>0))%3],(a+b)/2,-.4,z,b-a-.25,.8,D/planks-.28)
 }
 let back,left
 if(!overview){
 back=group(root);left=group(root)
 box(left,wall,-3,height/2,D/2,6,height,D+6)
 box(left,snow,1,4,D/2,2,8,D)
 box(back,wall,W/2,height/2,-3,W,height,6)
 box(back,snow,W/2,4,1,W,8,2)
 if(room.slats)for(let j=0;j<28;j++)box(left,wood,1,height/2,(j+.5)*D/28,2,height,D/38)
 if(room.led){
 const strip=box(back,room.led,W/2,height-2,1,W,3,2)
 strip.material.emissive.set(room.led)
 const glow=new T.PointLight(room.led,S*S*.48);glow.position.set(W*.5,height*.84,D*.21);root.add(glow)
 }
 const win=group(back,W*(room.center??74)/100,height*.65,2),a=W*(room.win??33)/100,b=height*.52
 if(a>0){
 box(win,snow,0,0,0,a+8,b+8,4)
 box(win,room.night?'#324b99':'#a5dcf1',0,0,2,a,b,2).material.emissive.setHex(room.night?0x080f33:0x394651)
 for(const x of [-.5,0,.5])box(win,snow,x*a,0,4,4,b,3)
 box(win,snow,0,0,4,a,3,3)
 box(win,snow,0,-b/2,6,a+12,5,13)
 for(const j of [-1,1])for(let i=0;i<4;i++)box(win,sand,j*(a*.5-i*a*.032),-3,8+i%2*2,a*.045,b+21,6,3)
 if(room.blinds)for(let k=0;k<12;k++)box(win,snow,0,(k-5.5)*b/12,9,a,b/12-.3,3)
 }
 for(const i of [0,1]){
 if(a&&Math.abs(W*(.19+i*.155)-win.position.x)<a/2+.09*W)continue
 const art=group(back,W*(.19+i*.155),height*.68,3)
 const u=Math.min(W*.13,height*.27)
 box(art,wood,0,0,0,u,u*1.25,4)
 box(art,snow,0,0,2,u*.91,u*1.16,2)
 box(art,i?accent:'#ea9065',0,u*.16,3,u*.46,u*.46,2,u*.22)
 box(art,i?deep:accent,0,-u*.22,4,u*.72,u*.25,2).rotation.z=i?.17:-.15
 }
 doorModel(room,root,group,box)
 }
 if(room.rug){
 const rug=group(root,W*.53,0,D*.55)
 box(rug,sand,0,.38,0,W*.54,.65,D*.46)
 box(rug,deep,0,.74,0,W*.51,.12,D*.43)
 box(rug,sand,0,.82,0,W*.5,.12,D*.42)
 for(let j=-4;j<=4;j++){
 const stripe=box(rug,j%2?accent:deep,j*.047*W,.93,0,W*.011,.08,D*.32)
 stripe.rotation.y=.16
 }
 }
 const moves=[]
 for(const item of room.items){
 const pos=list.find(t=>t.id===item.id)
 if(!pos)continue
 const [w,d,h]=item.size
 const g=group(root,pos.x+pos.w/2,0,pos.z+pos.d/2);g.userData.id=item.id
 objects.push(g)
 const c=item.color||accent
 // Parts in local fractional coordinates, scaled to the measured envelope.
 const piece=(color,x,y,z,s,t,u,r=0)=>box(g,color,x*w,y*h,z*d,s*w,t*h,u*d,r)
 const legs=(y,col=wood)=>{for(const i of [-1,1])for(const j of [-1,1])piece(col,i*.42,y/2,j*.42,.065,y,.075,1)}
 switch(item.kind){
 case 'stairs':
 for(let i=0;i<12;i++)piece(wood,0,(i+1)/24,.5-(i+.5)/12,1,(i+1)/12,1/12);break
 case 'column':piece(wall,0,.5,0,1,1,1);break
 case 'fridge':piece('#bbc6ce',0,.5,0,1,1,1,4);piece(ink,0,.4,.5,1,.015,.012);piece(ink,-.35,.64,.51,.04,.26,.04);break
 case 'lamp':piece(ink,0,.025,0,.88,.05,.88,3);piece(wood,0,.43,0,.07,.82,.07)
 piece('#ffdf95',0,.89,0,1,.22,1,8).material.emissive.setHex(0x704017)
 const bulb=new T.PointLight('#ffdb96',6500,260);bulb.position.y=h*.74;if(!overview)g.add(bulb);break
 case 'pet':piece(c,0,.35,0,1,.7,1,9);piece(sand,0,.7,0,.8,.36,.76,7);break
 case 'crib':case 'bunk':
 for(const i of [-1,1])for(const j of [-1,1])piece(wood,i*.46,.5,j*.47,.08,1,.06)
 for(const y of item.kind==='crib'?[.39]:[.19,.78]){
 piece(wood,0,y-.08,0,1,.1,1);piece(c,0,y,0,.92,.09,.96,3);piece(snow,0,y+.06,-.34,.7,.06,.18,3)}
 for(const j of [-1,1]){
 piece(wood,j*.46,.97,0,.07,.06,1)
 if(item.kind==='crib')for(let k=0;k<10;k++)piece(wood,j*.46,.65,(k-4.5)*.09,.04,.6,.02)
 }
 break
 case 'toilet':
 piece(snow,0,.27,.1,.92,.54,.77,16);piece(snow,0,.54,-.35,1,.92,.29,4);piece('#bed7df',0,.55,.1,.68,.03,.53,11);break
 case 'sink':
 piece(wood,0,.4,0,.95,.8,.94,2);piece(snow,0,.86,0,1,.2,1,5);piece('#bddce3',0,.97,0,.8,.045,.68,6);break
 case 'shower':
 piece(snow,0,.03,0,1,.06,1);piece('#aaddde',0,.5,-.48,1,1,.04);piece('#aaddde',-.48,.5,0,.04,1,1);break
 case 'bed':{
 const style=item.style||0
 const frameColor=[wood,c,deep,wood][style]
 // A tall headboard changes the envelope, not the height of the bedding.
 const base=Math.min(112,h)/h
 const bedding=(color,x,y,z,s,t,u,r)=>piece(color,x,y*base,z,s,t*base,u,r)
 legs(.18*base,frameColor)
 bedding(frameColor,0,.208,0,1,.16,1,3)
 bedding(snow,0,.36,.02,.96,.18,.93,6)
 bedding(c,0,.457,.17,.98,.10,.65,6)
 bedding(sand,0,.514,.29,.99,.045,.19,2)
 for(const j of w<115?[0]:[-1,1])bedding(snow,j*.235,.48,-.304,w<115?.72:.43,.115,.195,7).rotation.x=.14
 if(style===1)for(let i=0;i<8;i++)piece(c,(i-3.5)*.124,.60,-.465,.124,.8,.07,6)
 else if(style===2){
 for(let i=0;i<12;i++)piece(deep,(i-5.5)*.084,.60,-.48,.045,.8,.04,1)
 piece(deep,0,.965,-.48,1,.07,.04,2)
 }else{
 const top=style===3?.5*base:1,bottom=.14*base
 piece(wood,0,(top+bottom)/2,-.477,1,top-bottom,.046,3)
 }
 if(style===3)for(const i of [-1,1]){
 for(const j of [-1,1])piece(wood,i*.477,.49,j*.48,.04,.98,.035)
 piece(wood,i*.477,.98,0,.04,.04,1)
 piece(wood,0,.98,i*.48,1,.04,.035)
 }
 break}
 case 'gaming':case 'desk':case 'table':
 legs(.93,deep);piece(wood,0,.96,0,1,.08,1,2)
 if(item.kind==='gaming'){
 for(const i of [-1,1]){
 piece(ink,i*.22,1.14,-.25,.04,.28,.05)
 piece(ink,i*.22,1.39,-.25,.42,.42,.04,1)
 piece(room.led||'#ad80ff',i*.22,1.39,-.22,.39,.38,.02).material.emissive.setHex(0x321040)
 }
 piece(ink,0,1.02,.19,.32,.04,.22)
 }
 if(item.kind==='desk'){
 piece(ink,0,1.06,-.23,.055,.16,.05)
 piece(ink,0,1.29,-.23,.4,.35,.05,2)
 piece(c,0,1.29,-.20,.365,.30,.02)
 piece(snow,0,1.015,.11,.33,.025,.21,1)
 }
 break
 case 'sofa':
 legs(.18);piece(c,0,.29,0,1,.4,1,7)
 for(const i of [-1,1]){
 piece(c,i*.218,.77,-.39,.43,.46,.22,8)
 piece(c,i*.444,.51,0,.112,.52,1,6)
 piece(sand,i*.32,.66,-.10,.18,.36,.17,5).rotation.z=-i*.19
 }
 break
 case 'plant':
 piece(snow,0,.155,0,.62,.31,.62,6)
 for(let j=0;j<13;j++){
 const q=j*2.4,t=.48+j*.025
 const leaf=piece(j%2?'#3d8562':'#73a957',Math.sin(q)*.21,t,Math.cos(q)*.21,.17,.43,.15,5)
 leaf.rotation.z=-Math.sin(q)*.49;leaf.rotation.x=Math.cos(q)*.49
 }
 break
 case 'shelf':
 for(const i of [-1,1])piece(wood,.475*i,.5,0,.05,1,1)
 for(let i=0;i<5;i++){
 piece(wood,0,.02+i*.24,0,.95,.04,1)
 if(i<4)for(let j=0;j<6;j++)piece([c,sand,deep,snow][(i+j)%4],-.37+j*.113,.12+i*.24,0,.1,.16,.75)
 }
 break
 case 'chair':case 'counter':case 'drawers':case 'nightstand':case 'wardrobe':
 mechanism(g,item,pos,box,wood,c,deep);break
 default:piece(c,0,.5,0,1,1,1,4)
 }
 const dest=g.position.clone(),angle=pos.r*Math.PI/2,prev=old.get(item.id)
 const src=prev?.[0]||dest.clone(),from=prev?.[1]??angle
 const delta=Math.atan2(Math.sin(angle-from),Math.cos(angle-from))
 // A legal start and finish can still sweep through the leaf during a
 // layout transition. Skip only the conflicting piece's interpolation.
 const reach=Math.hypot(w,d)/2
 const halfX=delta?reach:pos.w/2,halfZ=delta?reach:pos.d/2
 const crosses=prev&&room.door&&overlaps(doorZone(room),{
 x:Math.min(src.x,dest.x)-halfX,z:Math.min(src.z,dest.z)-halfZ,
 w:Math.abs(src.x-dest.x)+2*halfX,d:Math.abs(src.z-dest.z)+2*halfZ})
 moves.push(t=>{if(crosses)t=1;g.position.lerpVectors(src,dest,t);g.rotation.y=from+delta*t})
 }
 return {back,left,moves}
}
