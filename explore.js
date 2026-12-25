import {palettes} from './palettes.js'
import {soften} from './studio.js'
import {furnitureMotion,pickPart,pose} from './furniture-motion.js'
import {autoWalk} from './auto-walk.js'
import {floorGuide} from './floor-guide.js'
import {minimap} from './minimap.js'
import {doorSpec} from './doors.js'
import * as T from 'three'
export function walkRoom(root,room,list,notify,world=null){
 const extra=[]
 const [W,D,H]=room.size
 const door=world?{w:0}:doorSpec(room)
 function fits(x,z){
 if(room.open&&!door.slide&&door.w&&Math.abs(x-door.x-(door.reverse?door.w:0))<20&&z>D-door.w-16)return false
 return x>=16&&z>=16&&x<=W-16&&z<=D-16&&![...list,...extra].some(b=>x>b.x-16&&x<b.x+b.w+16&&z>b.z-16&&z<b.z+b.d+16)
 }
 let x=door.w?door.x+door.w/2:W/2,z=D-35
 if(world)({x,z}=world.start)
 else if(!fits(x,z)){
 outer:for(let a=20;a<=W-16;a+=10)for(let b=D-20;b>=16;b-=10)if(fits(a,b)){x=a;z=b;break outer}
 }
 if(!world&&!fits(x,z))return notify('No clear place to start. Try moving furniture.')
 const stage=document.createElement('dialog')
 stage.className='explore'
 stage.innerHTML='<section><div><strong>Room walk</strong><button id="stand">Seated view</button><button id="endWalk">Exit</button></div><small>Left thumb to move · Drag the room to look</small></section><div id="stick" role="group" aria-label="Movement joystick"><div id="thumb"></div></div><section id="pad"><button data-w="a">Left</button><button data-w="w">Forward</button><button data-w="s">Back</button><button data-w="d">Right</button></section>'
 document.body.append(stage)
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 const canvas=renderer.domElement;stage.prepend(canvas);stage.showModal()
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,1,5000)
 const clone=world?root:root.clone();clone.position.set(0,0,0);clone.children.forEach(c=>c.visible=true)
 if(!world)clone.traverse(o=>{if(o.userData.travel!=null)pose(o,0)})
 scene.background=new T.Color(room.night?'#344160':'#e3eae6')
 soften(renderer,scene,room.night?.2:.4)
 scene.add(clone,new T.HemisphereLight(room.night?0x929ce9:0xffffff,0xcbb9a4,room.night?.8:1.35))
 const light=new T.DirectionalLight(room.night?0xffb472:0xffefdb,room.night?1.5:1.8)
 light.position.set(2,5,3);scene.add(light)
 const mat=new T.MeshStandardMaterial({color:world?0xedece6:room.wallColor||palettes[room.theme??0][2]})
 const walls=[]
 const end=door.x+door.w
 for(const [w,h,d,a,b,c] of world?[]:[[door.x,H,2,door.x/2,H/2,D+1],[W-end,H,2,(W+end)/2,H/2,D+1],[door.w,H-door.h,2,door.x+door.w/2,(H+door.h)/2,D+1],[2,H,D,W+1,H/2,D/2],[W,2,D,W/2,H+1,D/2]]){
 if(!w||!h)continue
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
 m.position.set(a,b,c);scene.add(m);walls.push(m)
 }
 let yaw=Math.atan2(x-W/2,z-D/2),pitch=-.25,eye=155,height=world?.actor.y||0,frame,last=performance.now(),look
 const pilot=world&&autoWalk(world.actor)
 let autoButton
 function syncAuto(){
 if(!pilot)return
 const label=pilot.enabled?(pilot.ready?'Pause walk':'Tap a room'):'Auto-walk'
 if(autoButton.textContent!==label){
 autoButton.textContent=label
 autoButton.setAttribute('aria-pressed',String(pilot.enabled))
 }
 }
 function manual(){
 if(pilot?.enabled){pilot.set(false);syncAuto()}
 }
 if(world){
 autoButton=document.createElement('button')
 autoButton.type='button';autoButton.id='autoWalk'
 stage.append(autoButton);syncAuto()
 autoButton.onclick=()=>{
 if(pointer!==null||keys.size)return
 pilot.set(!pilot.enabled);syncAuto()
 }
 yaw=world.start.yaw
 stage.classList.add('wholeWalk')
 stage.querySelector('small').textContent='Joystick to move · Drag to look'
 const stand=stage.querySelector('#stand')
 if(world.stairs){
 stand.textContent='Find stairs'
 stand.id='findStairs'
 stand.onclick=()=>{
 manual()
 const spot=world.stairs()
 if(spot){tilt=0;autoTilt=false;({x,z,yaw,pitch}=spot)}
 else stage.querySelector('small').textContent='Finish climbing or check stair access'
 }
 }else stand.remove()
 }
 const trail=world&&floorGuide(scene,stage,world)
 let tilt=0,autoTilt=false,guiding=false
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 const updateMap=world&&minimap(stage,world,(route,reason)=>{
 pilot.receive(route,reason);syncAuto()
 if(route&&!guiding)autoTilt=!look&&!world.actor.climbing
 guiding=!!route
 trail.update(route)
 })
 const message=document.createElement('div')
 message.className='walkAction';message.hidden=true;message.setAttribute('role','status')
 stage.append(message)
 let fade
 function feedback(text){
 message.textContent=text;message.hidden=false
 clearTimeout(fade);fade=setTimeout(()=>message.hidden=true,1700)
 }
 const doorButton=document.createElement('button')
 doorButton.id='passageDoor';doorButton.hidden=true
 const doorName=document.createElement('small'),doorAction=document.createElement('span')
 doorButton.append(doorName,doorAction)
 let nearby=null,doorTime=0
 function toggleDoor(d){
 manual()
 if(d.open&&d.occupied(x,z)){feedback('Step clear of the doorway');return}
 d.set(!d.open,performance.now(),reduce.matches)
 }
 if(world){
 stage.append(doorButton)
 doorButton.onclick=()=>{if(nearby)toggleDoor(nearby)}
 }
 function waitForDoor(a,b,tx,tz){
 if(world.actor.climbing)return false
 return world.doors.some(d=>d.level===world.actor.floor&&d.approach(a,b,tx,tz,doorTime,reduce.matches))
 }
 function clearStep(a,b){
 return !world.doors.some(d=>d.level===world.actor.floor&&d.blocks(a,b))&&world.actor.move(a,b)
 }
 function showDoor(){
 nearby=null
 let best=135
 for(const d of world.doors){
 if(d.level!==world.actor.floor||!d.facing(x,z,yaw))continue
 const distance=d.distance(x,z)
 if(distance<best){nearby=d;best=distance}
 }
 const hide=!nearby||pilot.enabled||world.actor.climbing
 if(doorButton.hidden!==hide)doorButton.hidden=hide
 if(!nearby)return
 const label=nearby.open?'Close door':'Open door'
 const g=nearby.g,rooms=world.maps[nearby.level].rooms
 const a=rooms[g.a]
 const name=(x>=a.x&&x<=a.x+a.size[0]&&z>=a.z&&z<=a.z+a.size[1]?rooms[g.b]:a).name
 if(doorName.textContent!==name)doorName.textContent=name
 if(doorAction.textContent!==label)doorAction.textContent=label
 const state=nearby.value===Number(nearby.open)?(nearby.open?'open':'closed') :'moving'
 if(doorButton.dataset.state!==state)doorButton.dataset.state=state
 }
 const motion=furnitureMotion(g=>world?.refresh(g),(g,open)=>{
 const zone=g.userData.zone
 const blocks=world?world.maps[g.userData.level].blocks:extra
 if(open){
 if(blocks.includes(zone))return true
 if(x>zone.x-14&&x<zone.x+zone.w+14&&z>zone.z-14&&z<zone.z+zone.d+14){
 feedback('Step back to make space');return false
 }
 blocks.push(zone)
 }else{
 const index=blocks.indexOf(zone)
 if(index>=0)blocks.splice(index,1)
 }
 manual();updateMap?.replan()
 return true
 })
 const title=stage.querySelector('strong')
 const keys=new Set()
 const resize=()=>{cam.aspect=stage.clientWidth/stage.clientHeight;cam.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight)}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize()
 let tap
 canvas.onpointerup=e=>{
 if(!tap||tap.id!==e.pointerId)return
 tap=null
 const rect=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-rect.left)*2/rect.width-1,y:1-(e.clientY-rect.top)*2/rect.height},cam)
 const hit=ray.intersectObject(clone,true)[0]
 if(!hit)return
 const object=world?world.pick[hit.instanceId]:hit.object
 if(object?.door&&object.door.level===world.actor.floor&&!world.actor.climbing){
 toggleDoor(object.door);return
 }
 const g=pickPart(object)
 if(!g||world&&(world.actor.climbing||g.userData.level!==world.actor.floor))return
 manual()
 const result=motion.toggle(object)
 if(result)feedback(g.userData.label+' · '+(g.userData.mechanism==='chair'?(result.open?'Pulled out':'Pushed in'):(result.open?'Opened':'Closed')))
 }
 canvas.onpointerdown=e=>{tap={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture(e.pointerId);pitch+=tilt;tilt=0;autoTilt=false;look=[e.clientX,e.clientY,yaw,pitch]}
 canvas.onpointermove=e=>{if(tap&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)>6)tap=null;if(look){yaw=look[2]-(e.clientX-look[0])*.006;pitch=Math.max(-1.3,Math.min(1.25,look[3]-(e.clientY-look[1])*.005))}}
 canvas.onlostpointercapture=()=>look=null
 if(!world)stage.querySelector('#stand').onclick=e=>{eye=eye===155?110:155;e.target.textContent=eye===155?'Seated view':'Standing view'}
 stage.onkeydown=e=>{if(['w','a','s','d'].includes(e.key.toLowerCase()))manual();keys.add(e.key.toLowerCase())};stage.onkeyup=e=>keys.delete(e.key.toLowerCase())
 for(const b of stage.querySelectorAll('[data-w]')){
 b.onpointerdown=e=>{manual();b.setPointerCapture(e.pointerId);keys.add(b.dataset.w)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.w)
 }
 const stick=stage.querySelector('#stick'),thumb=stage.querySelector('#thumb')
 let pointer=null,forward=0,strafe=0
 function drive(e){
 if(e.pointerId!==pointer)return
 const box=stick.getBoundingClientRect(),radius=box.width*.32
 const x=e.clientX-box.left-box.width/2,y=e.clientY-box.top-box.height/2
 const len=Math.hypot(x,y)||1,amount=Math.min(1,len/radius)
 const gain=Math.max(0,(amount-.1)/.9)
 forward=-y/len*gain;strafe=x/len*gain
 thumb.style.transform='translate('+x/len*amount*radius+'px,'+y/len*amount*radius+'px)'
 }
 function centre(){pointer=null;forward=strafe=0;thumb.style.transform='none';stick.classList.remove('active')}
 stick.onpointerdown=e=>{if(pointer!==null)return;manual();pointer=e.pointerId;stick.setPointerCapture(pointer);stick.classList.add('active');drive(e)}
 stick.onpointermove=drive
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(pointer===e.pointerId)centre()}
 const stop=()=>{manual();keys.clear();look=null;centre()}
 document.addEventListener('visibilitychange',stop)
 window.addEventListener('blur',stop)
 function draw(now){
 const elapsed=(now-last)/1000
 let speed=Math.min(.05,elapsed)*110;last=now
 const f=forward+Number(keys.has('w'))-Number(keys.has('s')),s=strafe+Number(keys.has('d'))-Number(keys.has('a'))
 speed/=Math.max(1,Math.hypot(f,s))
 const a=x+speed*(-Math.sin(yaw)*f+Math.cos(yaw)*s),b=z+speed*(-Math.cos(yaw)*f-Math.sin(yaw)*s)
 if(world){
 doorTime=now
 world.tickDoors(now)
 const walk=pilot.enabled&&!stage.querySelector('.destination[open]')&&pilot.advance(x,z,speed*1.45,waitForDoor)
 if(walk){
 x=walk.x;z=walk.z
 if(!look&&walk.yaw!=null){
 const delta=walk.yaw-yaw
 yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-Math.exp(-speed*.085))
 const aim=world.actor.climbing?(world.actor.ramp.i===world.actor.floor ? .20 : -.92):-.46
 pitch+=(aim-pitch)*(1-Math.exp(-speed*.06))
 autoTilt=false
 }
 if(walk.blocked)stage.querySelector('small').textContent='Path blocked. Use the joystick.'
 syncAuto()
 }else if(s||f){
 if(clearStep(a,z))x=a
 if(clearStep(x,b))z=b
 }
 showDoor()
 updateMap(world.actor.floor,x,z,yaw)
 // Ease the nearby floor into view. A manual look immediately takes priority.
 const target=guiding&&autoTilt?Math.min(0,-.66-pitch):0
 tilt+=(target-tilt)*(reduce.matches?1:1-Math.exp(-speed*.085))
 trail.tick(now,yaw)
 const text=world.label(x,z)
 if(title.textContent!==text)title.textContent=text
 }else{
 if(fits(a,z))x=a
 if(fits(x,b))z=b
 }
 height+=((world?.actor.y||0)-height)*(reduce.matches?1:1-Math.exp(-Math.min(.05,elapsed)*14))
 cam.position.set(x,height+Math.min(eye,H*.9),z);cam.rotation.set(pitch+tilt,yaw,0,'YXZ')
 renderer.render(scene,cam);frame=requestAnimationFrame(draw)
 }
 draw(last)
 stage.querySelector('#endWalk').onclick=()=>stage.close()
 stage.onclose=()=>{motion.reset();clearTimeout(fade);cancelAnimationFrame(frame);observer.disconnect();document.removeEventListener('visibilitychange',stop);window.removeEventListener('blur',stop);walls.forEach(m=>m.geometry.dispose());mat.dispose();trail?.dispose();world?.dispose();renderer.dispose();renderer.forceContextLoss();stage.remove()}
}
export async function previewAR(model,notify){
 if(!model)return notify('Select a placed item')
 const overlay=document.createElement('section');overlay.id='ar'
 overlay.innerHTML='<div class="arHead"><strong>Furniture preview</strong><button id="exitAR">Exit</button></div><div class="arPanel"><p>Move slowly over a clear floor.</p><div class="row"><button id="rotateAR">Turn 45°</button><button id="placeAR" class="primary" disabled>Place here</button></div></div>'
 document.body.append(overlay)
 const place=overlay.querySelector('#placeAR'),status=overlay.querySelector('p')
 let session,renderer,source,locked=false,ended=false
 function cleanup(){
 if(ended)return
 ended=true;overlay.remove();try{source?.cancel()}catch{}
 renderer?.setAnimationLoop(null);renderer?.dispose();renderer?.forceContextLoss()
 }
 async function leave(){try{await session?.end()}catch{}finally{cleanup()}}
 overlay.querySelector('#exitAR').onclick=leave
 overlay.addEventListener('beforexrselect',e=>e.preventDefault())
 try{
 session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root:overlay}})
 if(ended){await session.end();return}
 session.addEventListener('end',cleanup,{once:true})
 renderer=new T.WebGLRenderer({alpha:true,antialias:true})
 renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local')
 await renderer.xr.setSession(session)
 const ref=renderer.xr.getReferenceSpace(),viewer=await session.requestReferenceSpace('viewer')
 source=await session.requestHitTestSource({space:viewer})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(65,1,.01,50)
 const obj=new T.Group(),piece=model.clone()
 piece.position.set(0,0,0);piece.rotation.y=0
 piece.position.y=-new T.Box3().setFromObject(piece,true).min.y
 obj.add(piece);obj.scale.setScalar(.01);obj.visible=false
 let floor=null
 const light=new T.DirectionalLight(0xfff3df,2);light.position.set(4,7,3)
 scene.add(obj,light,new T.HemisphereLight(0xffffff,0xdde4f2,1.8))
 place.onclick=()=>{locked=!locked;place.textContent=locked?'Move again':'Place here'}
 overlay.querySelector('#rotateAR').onclick=()=>obj.rotation.y+=Math.PI/4
 ref.addEventListener('reset',()=>{floor=null;locked=false;place.textContent='Place here'})
 renderer.setAnimationLoop((_,frame)=>{
 if(ended||!frame)return
 try{
 if(!locked){
 const pose=frame.getHitTestResults(source)[0]?.getPose(ref)
 const viewer=frame.getViewerPose(ref),point=pose?.transform.position
 obj.visible=!!(viewer&&point&&pose.transform.matrix[5]>.97&&viewer.transform.position.y-point.y>.65)
 if(obj.visible){
 if(floor===null||point.y<floor-.06)floor=point.y
 obj.position.set(point.x,floor,point.z)
 }
 place.disabled=!obj.visible
 }
 const msg=locked?'Position held · Check scale with a tape.':obj.visible?'Point at the floor and tap Place here.':'Aim down at the floor, away from raised surfaces.'
 if(status.textContent!==msg)status.textContent=msg
 renderer.render(scene,camera)
 }catch{leave();notify('Tracking stopped')}
 })
 }catch{await leave();notify('AR unavailable. Check Chrome camera access or use 3D.')}
}
