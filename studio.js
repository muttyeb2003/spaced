import {mechanism,pickPart,furnitureMotion} from './furniture-motion.js'
import {doorZone,overlaps} from './layout.js'
import {doorModel,setLeaf} from './doors.js'
import {walkRoom,previewAR} from './explore.js'
import {lengthText} from './units.js'
import {sunlight} from './lifestyle.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {rugSpot,windowPlace,wallArt,frame} from './design.js'
import {wood as woodMap,fabric as fabricMap,plaster,stone,contact,view,rug as rugMap,fitUV} from './textures.js'
import {palettes} from './palettes.js'
export {palettes}
const snow='#fffbf3',ink='#293440'
export function studio(el,select){
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,16000)
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 soften(renderer,scene,.42)
 const canvas=renderer.domElement
 el.append(canvas)
 const ctl=new OrbitControls(cam,canvas)
 ctl.enablePan=false;ctl.minZoom=.58;ctl.maxZoom=3;ctl.maxPolarAngle=1.43
 const key=new T.DirectionalLight(0xfff0dc,2.5)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.9;key.shadow.radius=5
 const sky=new T.HemisphereLight(0xfffbf5,0xd8c7b4,1.25)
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
 // Leave room for the buttons along the top and the line at the bottom.
 const bar=Math.min(16,h*.03),foot=Math.min(36,h*.075)
 const unit=Math.max(span[0]/w,span[1]/(h-bar-foot)),drop=Math.max(0,bar-(h-span[1]/unit)/2)*unit
 Object.assign(cam,{left:-w*unit/2,right:w*unit/2,top:h*unit/2+drop,bottom:-h*unit/2+drop})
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
 if(root){scene.remove(root);root.traverse(m=>{m.geometry?.dispose();if(m.isSprite)m.material.map?.dispose();m.material?.dispose()})}
 objects=[];hits=[]
 const [W,D,H]=room.size,[,accent,baseWall,wood,deep,sand]=palettes[room.theme]
 const wall=room.wallColor||baseWall
 const S=Math.max(W,D),height=wallHeight(room)
 span=[(W*.88+D*.475)*1.07,((W*.475+D*.88)*.486+height*.875)*1.05]
 sky.color.set(room.night?0xa4adff:0xfffbf5)
 sky.intensity=room.night?.5:1.25
 scene.environmentIntensity=room.night?.2:.42
 key.color.set(room.night?0x859efb:0xfff0dc)
 key.intensity=room.night?.7:2.5
 glow.position.set(W*.31,height*.72,D*.35)
 glow.intensity=room.night?S*S*.53:0
 key.position.set(S*1.1,2*S,.7*S)
 if(room.sun&&!room.night){
 const {up,right,out,lit}=sunlight(room.sun)
 key.position.set(right*S*2,Math.max(.05,up)*S*2,-out*S*2)
 key.intensity=lit?3:.4;sky.intensity=up<=0?.45:1.2
 }
 Object.assign(key.shadow.camera,{left:-S,right:S,top:S,bottom:-S,near:1,far:5*S})
 key.shadow.camera.updateProjectionMatrix()
 root=new T.Group();scene.add(root);root.position.set(-W/2,-height*.5,-D/2)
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
 const [W0,D0]=room.size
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
 // Say it in the picture: how much there is, and how much it needs.
 if(short>0){
 const side=b.r%2
 const at=v=>{const [x,z,w,d]=cut(v,v+.1);return side?[x,z+d+10]:[x+w+10,z]}
 const bar=(from,to,color,y)=>{
 const [x,z]=at(from),[x2,z2]=at(to),long=Math.hypot(x2-x,z2-z)
 const m=new T.Mesh(new T.BoxGeometry(side?long:3,2,side?3:long),new T.MeshBasicMaterial({color,depthTest:false,transparent:true}))
 m.position.set((x+x2)/2,y,(z+z2)/2);m.renderOrder=8;root.add(m)
 for(const [p,q] of [[x,z],[x2,z2]]){const e=new T.Mesh(new T.BoxGeometry(side?3:16,2,side?16:3),m.material);e.position.set(p,y,q);e.renderOrder=8;root.add(e)}
 }
 bar(0,free,'#ffffff',4)
 const [x,z]=at(free/2)
 root.add(note(lengthText(free)+' here','needs '+lengthText(zone.distance),x,34,z,Math.max(W0,D0)))
 }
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


// A label that always faces you and is never hidden behind furniture.
function note(big,small,x,y,z,span){
 const c=document.createElement('canvas'),g=c.getContext('2d');c.width=512;c.height=232
 g.fillStyle='#fff';g.beginPath();g.roundRect(6,6,500,196,46);g.fill()
 g.beginPath();g.moveTo(226,198);g.lineTo(286,198);g.lineTo(256,230);g.fill()
 g.textAlign='center';g.textBaseline='middle'
 const font=(w,s)=>w+' '+s+'px M,system-ui,sans-serif'
 g.fillStyle='#10231f';g.font=font(800,78);g.fillText(big,256,72,460)
 g.fillStyle='#b32c12';g.font=font(750,58);g.fillText(small,256,150,460)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const s=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,transparent:true,toneMapped:false}))
 const w=span*.5;s.scale.set(w,w*232/512,1);s.center.set(.5,0);s.position.set(x,y-24,z);s.renderOrder=9
 return s
}
export function buildInterior(room,list,root,{old=new Map(),objects=[],hits=[],overview=false}={}){
 const [W,D,H]=room.size,[,accent,baseWall,wood,deep,sand]=palettes[room.theme]
 const wall=room.wallColor||baseWall
 const S=Math.max(W,D),height=wallHeight(room)
 const textured=!overview&&!!contact()
 function group(parent,x=0,y=0,z=0){
 const g=new T.Group();parent.add(g);g.position.set(x,y,z);return g
 }
 // cloth: the piece being built is upholstered, so its main colours are fabric.
 let cloth=null,count=0
 const boards=[['#e3bd93','#d9b084','#eccaa4','#dfb78c'],['#8f6448','#7f563d','#a07355','#885d43'],['#f2f0ec','#e9e6e1','#f6f4f1','#edeae6'],['#6a5d53','#57493f','#776a5f','#61544a']][room.floor||0]
 const woods=new Set([wood,'#b88152','#ce9965','#aa8265',...room.floor===2?[]:boards])
 function paint(c,m){
 if(!textured)return
 const w=m.scaleBy
 if(woods.has(c)){m.map=woodMap();m.roughness=.58}
 else if(cloth?.has(c)){m.map=fabricMap();m.bumpMap=fabricMap();m.bumpScale=.6;m.roughness=.95}
 else if(c===wall){m.map=plaster();m.roughness=.96}
 else if(room.floor===2&&boards.includes(c)){m.map=stone();m.roughness=.28}
 else m.roughness=.55
 }
 function add(g,geo,c,x,y,z,opacity=1){
 const mat=new T.MeshStandardMaterial({color:c,roughness:.83})
 if(opacity<1)Object.assign(mat,{transparent:true,opacity,roughness:.12})
 const m=new T.Mesh(geo,mat)
 m.position.set(x,y,z);g.add(m);m.castShadow=opacity===1;m.receiveShadow=true
 if(g.userData.id!=null){hits.push(m);m.userData.id=g.userData.id}
 return m
 }
 function box(g,c,x,y,z,w,h,d,r=0,opacity=1){
 const geo=r&&!overview?new RoundedBoxGeometry(w,h,d,r>2?3:1,Math.min(r,w/2,h/2,d/2)):new T.BoxGeometry(w,h,d)
 const m=add(g,geo,c,x,y,z,opacity)
 paint(c,m.material)
 if(m.material.map)fitUV(geo,w,h,d,woods.has(c)?150:c===wall?220:room.floor===2&&boards.includes(c)?90:34,(count++*.37)%1)
 return m
 }
 // Round shapes for legs, lamps, pots and leaves. Whole-house views use boxes.
 function round(g,c,x,y,z,w,h,d,top=1,open=false){
 if(overview)return box(g,c,x,y,z,w*.86,h,d*.86)
 const geo=new T.CylinderGeometry(.5*top,.5,1,20,1,open);geo.scale(w,h,d)
 const m=add(g,geo,c,x,y,z);paint(c,m.material);if(open)m.material.side=T.DoubleSide
 return m
 }
 function ball(g,c,x,y,z,w,h,d){
 if(overview)return box(g,c,x,y,z,w*.8,h*.8,d*.8)
 const geo=new T.SphereGeometry(.5,14,10);geo.scale(w,h,d)
 return add(g,geo,c,x,y,z)
 }
 function sheet(g,map,x,y,z,w,d,opacity=1){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshStandardMaterial({map,roughness:.98,transparent:opacity<1,opacity,depthWrite:opacity===1}))
 m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;m.userData.flat=true;g.add(m);return m
 }
 box(root,'#8d6a50',W/2,-7,D/2,W+6,12.8,D+6,3)
 if(room.floor===2)for(let i=0,n=Math.round(D/60);i<n;i++)for(let j=0,k=Math.round(W/60);j<k;j++)box(root,boards[(i*3+j*5)%4],W*(j+.5)/k,-.4,(i+.5)*D/n,W/k-.8,.8,D/n-.8)
 else{
 const rows=Math.max(8,Math.round(D/(overview?24:17)))
 for(let i=0;i<rows;i++){
 const cuts=[0,W*(.2+(i*7%13)*.022),W*(.62+(i*5%11)*.026),W]
 for(let k=0;k<3;k++)box(root,boards[(i*2+k*3)%4],(cuts[k]+cuts[k+1])/2,-.4,(i+.5)*D/rows,cuts[k+1]-cuts[k]-.3,.8,D/rows-.3)
 }
 }
 let back,left
 if(!overview){
 back=group(root);left=group(root)
 box(left,wall,-3,height/2,D/2,6,height,D+6)
 box(left,snow,.7,5,D/2,1.4,10,D)
 box(back,wall,W/2,height/2,-3,W,height,6)
 box(back,snow,W/2,5,.7,W,10,1.4)
 box(left,snow,-3,height+1,D/2,7,2,D+6);box(back,snow,W/2,height+1,-3,W,2,7)
 if(textured){
 // The corner and the foot of each wall are never as bright as the middle.
 for(const [g,x,z,w,turn] of [[back,W/2,.2,W,0],[left,.2,D/2,D,Math.PI/2]]){
 const shade=new T.Mesh(new T.PlaneGeometry(w,60),new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 q;void main(){float a=pow(1.-q.y,2.2)*.2;gl_FragColor=vec4(.16,.11,.08,a);}'}))
 shade.position.set(x,30,z);shade.rotation.y=turn;shade.userData.flat=true;g.add(shade)
 }
 }
 if(room.slats)for(let j=0;j<34;j++)box(left,wood,1.4,height/2,(j+.5)*D/34,2.6,height-2,D/44,1)
 if(room.led){
 const strip=box(back,room.led,W/2,height-3,1,W,2.4,2)
 strip.material.emissive.set(room.led);strip.material.emissiveIntensity=1.6
 const glow=new T.PointLight(room.led,S*S*.42);glow.position.set(W*.5,height*.84,D*.21);root.add(glow)
 }
 const spot=windowPlace(room,list)
 // The sill sits clear above a headboard or anything else that stands under it.
 const under=spot?list.filter(q=>q.z<45&&q.x<spot.x+spot.w/2+26&&q.x+q.w>spot.x-spot.w/2-26&&['bed','sofa','crib','drawers','nightstand'].includes(q.kind)).map(q=>room.items.find(t=>t.id===q.id)?.size[2]||0):[]
 const low=Math.min(height-74,Math.max(120,...under.map(h=>h+28))),b=Math.max(52,height-low-22)
 if(spot){
 const a=spot.w,win=group(back,spot.x,low+b/2,2)
 win.userData.hang='window'
 box(win,snow,0,0,0,a+10,b+10,5)
 const pane=box(win,'#ffffff',0,0,2,a,b,2)
 if(textured){pane.material.map=view(room.night);pane.material.emissiveMap=pane.material.map;pane.material.emissive.set('#ffffff');pane.material.emissiveIntensity=room.night?.5:.62}
 else pane.material.color.set(room.night?'#324b99':'#a5dcf1')
 for(const x of [-.5,0,.5])box(win,snow,x*a,0,4,3.6,b,3)
 box(win,snow,0,b*.14,4,a,2.6,3)
 box(win,snow,0,-b/2-3,6,a+16,4,14,1)
 cloth=new Set([sand])
 const pole=box(win,wood,0,b/2+9,9,a+44,2.4,2.4,1)
 for(const j of [-1,1])for(let i=0;i<5;i++)round(win,sand,j*(a*.5+13-i*5.2),4,8+i%2*1.8,6.6,b+8,5.2)
 cloth=null
 if(room.blinds)for(let k=0;k<14;k++)box(win,snow,0,(k-6.5)*b/14,8,a,b/14-.5,1.6)
 }
 for(const [i,{wall:side,at}] of wallArt(room,list).entries()){
 const art=group(side?left:back,side?2:at,Math.min(frame.y,height-frame.h/2-8),side?at:2)
 if(side)art.rotation.y=Math.PI/2
 art.userData.hang='picture'
 const {w:u,h:v}=frame
 box(art,wood,0,0,0,u,v,3.4,1);box(art,snow,0,0,1.6,u-5,v-5,1)
 if(i%2){box(art,deep,0,-v*.17,2.4,u*.62,v*.2,.6);box(art,accent,-u*.1,v*.02,2.7,u*.36,v*.3,.6).rotation.z=.12;ball(art,'#e9a15f',u*.14,v*.22,2.4,u*.24,u*.24,1)}
 else{ball(art,accent,0,v*.1,2.4,u*.52,u*.52,1);box(art,deep,0,-v*.2,2.6,u*.66,v*.07,.6);box(art,'#e08e62',u*.06,-v*.29,2.6,u*.5,v*.05,.6)}
 }
 doorModel(room,root,group,box)
 }
 const mat=room.rug&&rugSpot(room,list)
 if(mat){
 const cx=mat.x+mat.w/2,cz=mat.z+mat.d/2,style=room.theme%3
 if(textured){
 box(root,sand,cx,.45,cz,mat.w,.7,mat.d)
 const long=mat.w>=mat.d,top=sheet(root,rugMap(style,[accent,deep,sand],long?mat.w:mat.d,long?mat.d:mat.w),cx,.86,cz,long?mat.w:mat.d,long?mat.d:mat.w)
 if(!long)top.rotation.z=Math.PI/2
 }else{
 box(root,sand,cx,.4,cz,mat.w,.7,mat.d);box(root,style===1?accent:deep,cx,.76,cz,mat.w-14,.12,mat.d-14);box(root,style===1?deep:sand,cx,.84,cz,mat.w-20,.12,mat.d-20)
 for(let j=-3;j<=3;j++)box(root,j%2?accent:deep,cx+j*mat.w*.11,.93,cz,mat.w*.03,.08,mat.d-40)
 }
 }
 const moves=[],shades=new Map()
 for(const item of room.items){
 const pos=list.find(t=>t.id===item.id)
 if(!pos)continue
 const [w,d,h]=item.size
 const g=group(root,pos.x+pos.w/2,0,pos.z+pos.d/2);g.userData.id=item.id
 objects.push(g)
 const c=item.color||accent
 // Parts in local fractional coordinates, scaled to the measured envelope.
 const piece=(color,x,y,z,s,t,u,r=0)=>box(g,color,x*w,y*h,z*d,s*w,t*h,u*d,r)
 const peg=(color,x,y,z,s,t,u,top)=>round(g,color,x*w,y*h,z*d,s*w,t*h,u*d,top)
 const lump=(color,x,y,z,s,t,u)=>ball(g,color,x*w,y*h,z*d,s*w,t*h,u*d)
 const thick=Math.min(7,Math.min(w,d)*.09)
 const legs=(y,col=wood)=>{for(const i of [-1,1])for(const j of [-1,1])round(g,col,i*(w/2-thick*1.1),y*h/2,j*(d/2-thick*1.1),thick,y*h,thick,1.35)}
 cloth=new Set(['sofa','bed','chair','pet','crib','bunk'].includes(item.kind)?[c,sand,snow]:[])
 // A soft patch of shade under the piece, so it sits on the floor.
 if(textured){
 const dark=sheet(root,contact(),pos.x+pos.w/2,1.05,pos.z+pos.d/2,pos.w*1.12+16,pos.d*1.12+16,['plant','lamp'].includes(item.kind)?.22:.4)
 dark.material.color.set('#fff');dark.renderOrder=1;shades.set(item.id,dark)
 }
 switch(item.kind){
 case 'stairs':
 for(let i=0;i<12;i++)piece(wood,0,(i+1)/24,.5-(i+.5)/12,1,(i+1)/12,1/12);break
 case 'column':piece(wall,0,.5,0,1,1,1);break
 case 'fridge':
 piece('#c9d1d6',0,.5,-.02,1,1,.96,3);piece('#dfe5e8',0,.69,.485,.98,.6,.03,1);piece('#dfe5e8',0,.2,.485,.98,.37,.03,1)
 for(const [y,t] of [[.56,.2],[.32,.12]])piece('#7f8a90',-.4,y,.49,.03,t,.02,1);break
 case 'lamp':
 peg(ink,0,.012,0,.72,.024,.72);peg(wood,0,.42,0,.07,.82,.07)
 {const shade=round(g,'#ffe6b4',0,h*.885,0,w,h*.2,d,.72,true);shade.material.emissive.set('#ffb54d');shade.material.emissiveIntensity=room.night?1.1:.42}
 const bulb=new T.PointLight('#ffdb96',room.night?16000:5200,300);bulb.position.y=h*.74;if(!overview)g.add(bulb);break
 case 'pet':piece(c,0,.4,0,1,.8,1,10);piece(sand,0,.66,0,.72,.5,.66,9);break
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
 lump(snow,0,.3,.1,.8,.56,.74);peg(snow,0,.5,.12,.9,.07,.74);peg('#d7e6ea',0,.535,.12,.62,.02,.5);piece(snow,0,.62,-.36,.96,.76,.27,5);piece('#b9c4c8',0,.995,-.36,.16,.01,.05);break
 case 'sink':
 piece(wood,0,.4,-.02,.95,.8,.92,2);piece(deep,0,.6,.45,.3,.015,.02);piece(snow,0,.86,0,1,.13,1,4);peg('#dcebee',0,.925,.06,.62,.02,.56);piece('#a9b3b8',0,.965,-.36,.05,.07,.05,1);piece('#a9b3b8',0,.99,-.25,.04,.02,.24,1);break
 case 'shower':
 piece(snow,0,.03,0,1,.06,1,2);piece('#e4ecec',0,.5,-.485,1,1,.03);for(const [x,z,s,u] of [[.485,0,.02,.97],[0,.485,.97,.02]])box(g,'#bfe3e6',x*w,.52*h,z*d,s*w,.92*h,u*d,0,overview?1:.3);piece('#97a3a8',0,.62,-.45,.03,.6,.03);peg('#97a3a8',0,.92,-.3,.26,.012,.26);break
 case 'bed':{
 const style=item.style||0
 const frameColor=[wood,c,deep,wood][style]
 // A tall headboard changes the envelope, not the height of the bedding.
 const base=Math.min(112,h)/h
 const bedding=(color,x,y,z,s,t,u,r)=>piece(color,x,y*base,z,s,t*base,u,r)
 legs(.18*base,frameColor)
 bedding(frameColor,0,.208,0,1,.16,1,3)
 bedding(snow,0,.35,.02,.96,.19,.93,8)
 bedding(c,0,.415,.155,.99,.19,.665,9)
 bedding(snow,0,.468,-.115,.985,.105,.12,5)
 bedding(sand,0,.49,.33,.995,.07,.2,4)
 for(const j of w<115?[0]:[-1,1]){
 bedding(snow,j*.235,.505,-.33,w<115?.72:.42,.15,.17,9).rotation.x=.42
 bedding(j>0?sand:c,j*.21,.55,-.235,w<115?.44:.27,.15,.09,7).rotation.x=.5
 }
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
 legs(.95,item.kind==='table'?wood:deep);box(g,wood,0,h-1.9,0,w,3.8,d,item.kind==='table'?3:1.6)
 if(item.kind==='table'&&h>60)piece(wood,0,.87,0,.84,.07,.8,1)
 if(item.kind==='table'&&!overview){peg(snow,0,1.03,0,.13,.05,.2,1.5);for(const [x,z] of [[-.02,0],[.02,.03],[0,-.04]])lump(['#d98a4a','#c9533b','#e2b04a'][Math.round((x+.02)*50)],x,1.07,z,.045,.07,.075)}
 if(item.kind==='gaming'){
 for(const i of [-1,1]){
 piece(ink,i*.22,1.09,-.25,.04,.2,.05)
 piece(ink,i*.22,1.28,-.25,.42,.38,.04,1)
 piece(room.led||'#ad80ff',i*.22,1.28,-.22,.39,.34,.02).material.emissive.setHex(0x321040)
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
 case 'sofa':{
 const seats=w>150?2:1,inner=.8/seats
 for(const i of [-1,1])for(const j of [-1,1])round(g,wood,i*(w/2-9),h*.075,j*(d/2-9),4,h*.15,4,1.4)
 piece(c,0,.25,0,1,.22,.98,4)
 piece(c,0,.6,-.42,.86,.72,.16,8)
 for(const i of [-1,1])piece(c,i*.45,.44,0,.1,.5,.99,7)
 for(let k=0;k<seats;k++){
 const x=(k-(seats-1)/2)*inner
 piece(c,x,.42,.09,inner*.985,.17,.8,7)
 piece(c,x,.7,-.27,inner*.95,.42,.17,9).rotation.x=-.16
 }
 for(const i of [-1,1])piece(i>0?sand:deep,i*.31,.64,-.1,.17,.36,.12,7).rotation.set(-.3,0,-i*.14)
 break}
 case 'plant':
 peg('#f1ebe2',0,.13,0,.56,.26,.56,1.28);peg('#5b4436',0,.255,0,.62,.02,.62)
 for(let j=0;j<16;j++){
 const q=j*2.4,lean=.32+(j%4)*.17,len=(.34+(j%5)*.07)*h
 const leaf=ball(g,['#3d7d57','#5c9a63','#2f6a4b','#78ab62'][j%4],0,0,0,Math.max(5,w*.17),len,2.4)
 leaf.rotation.set(0,-q+Math.PI/2,0);leaf.rotateX(lean)
 const reach=Math.min(Math.sin(lean)*len*.5,w*.3)
 leaf.position.set(Math.cos(q)*reach,h*.27+Math.cos(lean)*len*.5,Math.sin(q)*reach)
 }
 break
 case 'shelf':
 for(const i of [-1,1])piece(wood,.48*i,.5,0,.04,1,1,1)
 piece(wood,0,.5,-.47,.94,.98,.05)
 for(let i=0;i<5;i++){
 piece(wood,0,.015+i*.2425,0,.95,.03,1,1)
 if(i>3)continue
 const y=.03+i*.2425
 let x=-.44
 for(let j=0;j<14&&x<(i%2?.1:.36);j++){
 const t=.028+(j*7+i*5)%4*.009,tallness=.13+(j*5+i*3)%5*.014
 piece([c,sand,deep,snow,'#c9744f','#5f7f8c'][(i*2+j)%6],x+t/2,y+tallness/2,.04,t*.93,tallness,.62)
 x+=t
 }
 if(i%2){if(i===1)peg('#e9dfd0',.3,y+.07,.05,.2,.14,.42,.7);else{peg('#efe9df',.28,y+.035,.05,.16,.07,.36,1.2);lump('#5c9a63',.28,y+.12,.05,.24,.12,.5)}}
 }
 break
 case 'chair':case 'counter':case 'drawers':case 'nightstand':case 'wardrobe':
 mechanism(g,item,pos,box,wood,c,deep)
 if(item.kind==='counter'){
 // A sink in one unit, a hob in the next.
 const n=room.items.filter(t=>t.kind==='counter').indexOf(item)%3
 if(n===1){piece('#9fabb0',0,.998,.02,.62,.012,.62,1);piece('#74838a',0,1.004,.02,.52,.008,.5,1);piece('#9fabb0',0,1.09,-.34,.035,.19,.05,1);piece('#9fabb0',0,1.175,-.22,.03,.02,.26,1)}
 if(n===2){piece(ink,0,1.003,0,.66,.012,.76,1);for(const i of [-1,1])for(const j of [-1,1])peg('#5a666e',i*.16,1.012,j*.19,.2,.008,.27)}
 }
 break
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
 const dark=shades.get(item.id)
 moves.push(t=>{if(crosses)t=1;g.position.lerpVectors(src,dest,t);g.rotation.y=from+delta*t;if(dark)dark.position.set(g.position.x,1.05,g.position.z)})
 cloth=null
 }
 return {back,left,moves}
}

export const wallHeight=room=>Math.min(room.size[2],Math.max(218,Math.max(room.size[0],room.size[1])*.52))
// Even light from all around, so surfaces have highlights and soft shade.
export function soften(renderer,scene,amount){
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=.97
 try{
 const pmrem=new T.PMREMGenerator(renderer),light=new RoomEnvironment()
 scene.environment=pmrem.fromScene(light,.04).texture
 scene.environmentIntensity=amount
 light.dispose?.();pmrem.dispose()
 }catch{}
}
