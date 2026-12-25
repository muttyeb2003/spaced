import {detailed,footShade} from './detail.js'
import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {buildInterior,soften} from './studio.js'
import {placed,walls} from './routes.js'

// Each floor is a static model. Batch its boxes so a camera move costs one draw.
let renderer
export function showLevel(host,home,enter,levels=null){
 renderer??=new T.WebGLRenderer({antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const canvas=renderer.domElement
 host.append(canvas)
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,1,30000)
 const controls=new OrbitControls(cam,canvas)
 controls.enablePan=false;controls.minZoom=.6;controls.maxZoom=4
 controls.maxPolarAngle=1.12;controls.minPolarAngle=.02
 const key=new T.DirectionalLight('#fff0db',2.1)
 key.position.set(1,2,.65)
 soften(renderer,scene,.4)
 scene.add(key,new T.HemisphereLight('#fffefa','#dbc9b2',1.2))
 const parts=[],tags=[],centers=[],shadeSpots=[]
 let minX=Infinity,minZ=Infinity,maxX=0,maxZ=0
 const rise=levels?Math.max(370,...levels.map(f=>Math.max(...f.rooms.map(r=>r.z+r.size[1]))*.91+245)):0
 const totalRise=levels?(levels.length-1)*rise:0
 function buildFloor(home,n){
 const rooms=home.rooms,base=rise*n,first=parts.length
 const back=Math.min(...rooms.map(r=>r.z)),left=Math.min(...rooms.map(r=>r.x))
 const block=(i,x,y,z,w,h,d,c)=>parts.push({i,matrix:new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z),color:new T.Color(c)})
 rooms.forEach((r,i)=>{
 const [w,d]=r.size,x=r.x,z=r.z
 minX=Math.min(minX,x);minZ=Math.min(minZ,z);maxX=Math.max(maxX,x+w);maxZ=Math.max(maxZ,z+d)
 const group=new T.Group()
 group.position.set(x,0,z)
 for(const b of placed(r))shadeSpots.push({x:x+b.x+b.w/2,y:base+1.3,z:z+b.z+b.d/2,w:b.w,d:b.d})
 const interior=buildInterior(r,placed(r),group,{overview:true})
 interior.moves.forEach(move=>move(1))
 group.updateMatrixWorld(true)
 group.traverse(m=>{
 if(!m.isMesh)return
 const size=m.geometry.parameters
 const matrix=m.matrixWorld.clone().scale(new T.Vector3(size.width,size.height,size.depth))
 parts.push({i,matrix,color:m.material.color})
 m.geometry.dispose();m.material.dispose()
 })
 if(!r.items.length&&r.floor==null){
 block(i,x+w/2,.35,z+d/2,w-3,.5,d-3,({Bathroom:'#86bebd',Hall:'#edbf77',Living:'#b6c7ad',Kitchen:'#ebb398',Balcony:'#91bb96'})[r.use]||'#c9d2b1')
 }
 if(!levels)centers.push(new T.Vector3(x+w/2,0,z+d/2))
 })
 const seen=new Set()
 for(const {x,z,w,d} of walls(home).segments){
 const ref=[x,z,w,d].join('/')
 if(seen.has(ref))continue
 seen.add(ref)
 const i=rooms.findIndex(r=>x>=r.x&&z>=r.z&&x+w<=r.x+r.size[0]&&z+d<=r.z+r.size[1])
 const high=(w&&z===back)||(d&&x===left)
 const h=high?135:32
 const owner=rooms[i]
 block(i,x+w/2,h/2,z+d/2,w+8,h,d+8,high?(owner?.wallColor||'#e1decb'):'#f1e5cc')
 if(high&&w&&owner&&w>=150&&(owner.win??33)>0){
 const a=Math.min(w*.76,w*(owner.win??33)/100),cx=x+Math.min(w-a/2-6,Math.max(a/2+6,w*(owner.center??74)/100))
 block(i,cx,81,z+5,a+8,84,4,'#fff7e7')
 block(i,cx,81,z+8,a,76,3,owner.blinds?'#d5b482':'#82c4e1')
 block(i,cx,81,z+10,3,76,2,'#fffee7')
 block(i,cx,81,z+10,a,3,2,'#fffee7')
 block(i,cx,41,z+10,a+15,6,14,'#fff6dc')
 }
 block(i,x+w/2,h,z+d/2,w+9,3,d+9,high?'#fff8e2':'#a78664')
 }
 if(levels){
 const box=new T.Box3()
 for(let j=first;j<parts.length;j++){
 const part=parts[j]
 part.i=n
 part.matrix.elements[13]+=base
 box.expandByPoint(new T.Vector3().setFromMatrixPosition(part.matrix))
 }
 centers.push(box.getCenter(new T.Vector3()))
 }
 }
 ;(levels||[home]).forEach(buildFloor)
 centers.forEach((_,i)=>{
 const tag=document.createElement('button')
 tag.type='button';tag.className='zoneLabel';tag.dataset.enter=i
 tag.textContent=levels?(levels[i].label||'Floor '+(i+1)):home.rooms[i].name
 tag.setAttribute('aria-label','Enter '+tag.textContent)
 tag.onclick=()=>fly(i)
 tags.push(tag);host.append(tag)
 })
 const mesh=new T.InstancedMesh(new T.BoxGeometry(),detailed(new T.MeshStandardMaterial({roughness:.8})),parts.length)
 parts.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
 scene.add(mesh)
 const under=footShade(shadeSpots)
 if(under)scene.add(under)
 const mid=new T.Vector3((minX+maxX)/2,40+totalRise/2,(minZ+maxZ)/2)
 const W=maxX-minX,D=maxZ-minZ
 let frame,disposed=false,flying=false,down
 function draw(){
 if(disposed||!host.clientWidth)return
 renderer.render(scene,cam)
 if(flying)return
 const width=host.clientWidth,height=host.clientHeight
 const occupied=[]
 tags.forEach((tag,i)=>{
 const p=centers[i].clone().project(cam)
 const x=(p.x+1)*width/2,y=(1-p.y)*height/2
 const half=tag._half??(tag._half=tag.offsetWidth/2)
 const row=[0,16,-16,33,-33,49,-49].map(d=>y+d).find(v=>
 v>15&&v<height-15&&!occupied.some(([a,b,c])=>Math.abs(x-a)<half+c+3&&Math.abs(v-b)<33))
 tag.style.visibility=row==null?'hidden':'visible'
 if(row==null)return
 tag.style.transform='translate(-50%,-50%) translate('+x+'px,'+row+'px)'
 occupied.push([x,row,half])
 })
 }
 function resize(){
 const w=host.clientWidth,h=host.clientHeight
 if(!w||!h||disposed)return
 renderer.setSize(w,h,false)
 tags.forEach(t=>t._half=null)
 const extent=levels?(W*.32+D*.95)*.58+220+totalRise*.85:W*.31+D*.94+80
 const unit=Math.max((W*.95+D*.32+22)/w,extent/h)*1.12
 Object.assign(cam,{left:-w*unit/2,right:w*unit/2,top:h*unit/2,bottom:-h*unit/2})
 cam.updateProjectionMatrix();draw()
 }
 function reset(){
 if(flying)return
 controls.target.copy(mid)
 cam.position.copy(mid).add(new T.Vector3(1400,levels?3000:7400,4100))
 cam.zoom=1;controls.update();resize()
 }
 const observer=new ResizeObserver(resize)
 observer.observe(host)
 // A touch drag can deliver several updates between display frames.
 let orbitFrame=0
 controls.addEventListener('change',()=>{
 if(!orbitFrame)orbitFrame=requestAnimationFrame(()=>{orbitFrame=0;draw()})
 })
 reset()
 function fly(i){
 if(disposed||flying||i==null||i<0)return
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return enter(i)
 flying=true;controls.enabled=false;host.classList.add('flying')
 const from=controls.target.clone(),to=centers[i].clone()
 const [w,d,h]=levels?[W,D,200]:home.rooms[i].size
 if(!levels)to.y=Math.min(h,Math.max(218,Math.max(w,d)*.52))*.5
 const startOffset=cam.position.clone().sub(from)
 const finishOffset=new T.Vector3(2750,3200,5100)
 const zoom=cam.zoom,endZoom=levels?Math.min(2,1+totalRise/(W+D)):Math.min((cam.right-cam.left)/(w*.9+d*.48),(cam.top-cam.bottom)/(.3*w+.55*d+to.y*2.5))*.87
 const start=performance.now()
 function tick(now){
 if(disposed)return
 const t=Math.min(1,(now-start)/720),s=t*t*(3-2*t)
 const focus=from.clone().lerp(to,s)
 cam.position.copy(startOffset).lerp(finishOffset,s).add(focus)
 cam.lookAt(focus);cam.zoom=zoom*(endZoom/zoom)**s
 cam.updateProjectionMatrix();draw()
 if(t<1)frame=requestAnimationFrame(tick)
 else enter(i)
 }
 frame=requestAnimationFrame(tick)
 }
 canvas.onpointerdown=e=>{down=e.isPrimary?[e.clientX,e.clientY]:null}
 canvas.onpointercancel=()=>{down=null}
 canvas.onpointerup=e=>{
 if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>7)return
 down=null
 const box=canvas.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:(e.clientX-box.left)*2/box.width-1,y:1-2*(e.clientY-box.top)/box.height},cam)
 const hit=ray.intersectObject(mesh)[0]
 if(hit)fly(parts[hit.instanceId].i)
 }
 return {reset,dispose(){
 disposed=true;cancelAnimationFrame(orbitFrame);cancelAnimationFrame(frame);observer.disconnect()
 controls.dispose();under?.geometry.dispose();under?.material.dispose();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose()
 canvas.onpointerdown=canvas.onpointerup=canvas.onpointercancel=null
 host.replaceChildren();host.classList.remove('flying')
 }}
}
