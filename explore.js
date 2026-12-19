import * as T from 'three'
export function walkRoom(root,room,list,notify){
 const [W,D,H]=room.size
 function fits(x,z){
 return x>=16&&z>=16&&x<=W-16&&z<=D-16&&!list.some(b=>x>b.x-16&&x<b.x+b.w+16&&z>b.z-16&&z<b.z+b.d+16)
 }
 let x=room.right?W-45:45,z=D-35
 if(!fits(x,z)){
 outer:for(let a=20;a<=W-16;a+=10)for(let b=D-20;b>=16;b-=10)if(fits(a,b)){x=a;z=b;break outer}
 }
 if(!fits(x,z))return notify('No clear place to start. Try moving furniture.')
 const stage=document.createElement('dialog')
 stage.className='explore'
 stage.innerHTML='<section><div><strong>Room walk</strong><button id="stand">Seated view</button><button id="endWalk">Exit</button></div><small>Drag to look · Hold to move · WASD</small></section><section id="pad"><button data-w="a">Left</button><button data-w="w">Forward</button><button data-w="s">Back</button><button data-w="d">Right</button></section>'
 document.body.append(stage)
 const renderer=new T.WebGLRenderer({antialias:true})
 renderer.setPixelRatio(Math.min(1.6,devicePixelRatio))
 const canvas=renderer.domElement;stage.prepend(canvas);stage.showModal()
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(72,1,1,5000)
 const clone=root.clone();clone.position.set(0,0,0);clone.children.forEach(c=>c.visible=true)
 scene.background=new T.Color(room.night?'#344160':'#e3eae6')
 scene.add(clone,new T.HemisphereLight(room.night?0x929ce9:0xffffff,0xc1b7ac,room.night?1:1.95))
 const light=new T.DirectionalLight(room.night?0xffb472:0xffefdb,room.night?1.5:1.8)
 light.position.set(2,5,3);scene.add(light)
 const mat=new T.MeshStandardMaterial({color:room.night?0x838398:0xedece6})
 const walls=[]
 for(const [w,h,d,a,b,c] of [[W,H,2,W/2,H/2,D+1],[2,H,D,W+1,H/2,D/2],[W,2,D,W/2,H+1,D/2]]){
 const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat)
 m.position.set(a,b,c);scene.add(m);walls.push(m)
 }
 let yaw=Math.atan2(x-W/2,z-D/2),pitch=-.25,eye=155,frame,last=performance.now(),look
 const keys=new Set()
 const resize=()=>{cam.aspect=stage.clientWidth/stage.clientHeight;cam.updateProjectionMatrix();renderer.setSize(stage.clientWidth,stage.clientHeight)}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize()
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);look=[e.clientX,e.clientY,yaw,pitch]}
 canvas.onpointermove=e=>{if(look){yaw=look[2]-(e.clientX-look[0])*.006;pitch=Math.max(-1.3,Math.min(1.25,look[3]-(e.clientY-look[1])*.005))}}
 canvas.onlostpointercapture=()=>look=null
 stage.querySelector('#stand').onclick=e=>{eye=eye===155?110:155;e.target.textContent=eye===155?'Seated view':'Standing view'}
 stage.onkeydown=e=>keys.add(e.key.toLowerCase());stage.onkeyup=e=>keys.delete(e.key.toLowerCase())
 for(const b of stage.querySelectorAll('[data-w]')){
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);keys.add(b.dataset.w)}
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>keys.delete(b.dataset.w)
 }
 const stop=()=>keys.clear()
 window.addEventListener('blur',stop)
 function draw(now){
 const speed=Math.min(.05,(now-last)/1000)*110;last=now
 const f=Number(keys.has('w'))-Number(keys.has('s')),s=Number(keys.has('d'))-Number(keys.has('a'))
 const a=x+speed*(-Math.sin(yaw)*f+Math.cos(yaw)*s),b=z+speed*(-Math.cos(yaw)*f-Math.sin(yaw)*s)
 if(fits(a,z))x=a
 if(fits(x,b))z=b
 cam.position.set(x,Math.min(eye,H*.9),z);cam.rotation.set(pitch,yaw,0,'YXZ')
 renderer.render(scene,cam);frame=requestAnimationFrame(draw)
 }
 draw(last)
 stage.querySelector('#endWalk').onclick=()=>stage.close()
 stage.onclose=()=>{cancelAnimationFrame(frame);observer.disconnect();window.removeEventListener('blur',stop);walls.forEach(m=>m.geometry.dispose());mat.dispose();renderer.dispose();renderer.forceContextLoss();stage.remove()}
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
 const obj=model.clone();obj.scale.setScalar(.01);obj.rotation.y=0;obj.visible=false
 const light=new T.DirectionalLight(0xfff3df,2);light.position.set(4,7,3)
 scene.add(obj,light,new T.HemisphereLight(0xffffff,0xdde4f2,1.8))
 place.onclick=()=>{locked=!locked;place.textContent=locked?'Move again':'Place here'}
 overlay.querySelector('#rotateAR').onclick=()=>obj.rotation.y+=Math.PI/4
 ref.addEventListener('reset',()=>{locked=false;place.textContent='Place here'})
 renderer.setAnimationLoop((_,frame)=>{
 if(ended||!frame)return
 try{
 if(!locked){
 const pose=frame.getHitTestResults(source)[0]?.getPose(ref)
 obj.visible=!!pose&&pose.transform.matrix[5]>.88
 if(obj.visible)obj.position.copy(pose.transform.position)
 place.disabled=!obj.visible
 }
 const msg=locked?'Position held · Check scale with a tape.':obj.visible?'Point at the floor and tap Place here.':'Find a flat surface. Move slowly.'
 if(status.textContent!==msg)status.textContent=msg
 renderer.render(scene,camera)
 }catch{leave();notify('Tracking stopped')}
 })
 }catch{await leave();notify('AR unavailable. Check Chrome camera access or use 3D.')}
}
