import {lengthText} from './units.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
export function viewer(el,pick){
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.01,10000)
 const render=new T.WebGLRenderer({alpha:true,antialias:true})
 render.setPixelRatio(Math.min(2,devicePixelRatio))
 el.append(render.domElement)
 const controls=new OrbitControls(camera,render.domElement)
 controls.enablePan=false;controls.minZoom=.55;controls.maxZoom=3;controls.maxPolarAngle=Math.PI*.49
 scene.add(new T.HemisphereLight(0xffffff,0xc9d8ef,1.85))
 const light=new T.DirectionalLight(0xfffafa,2.25);light.position.set(-3,8,4);scene.add(light)
 let group,footprint=1,span=1,meshes=[],labels=[],top=false
 const draw=()=>{
 render.render(scene,camera)
 labels.forEach(([node,pos])=>{
 const p=pos.clone().project(camera)
 node.style.left=(p.x+1)*50+'%';node.style.top=(1-p.y)*50+'%'
 })
 }
 // A touch drag can deliver several updates between display frames.
 let orbitFrame=0
 controls.addEventListener('change',()=>{
 if(!orbitFrame)orbitFrame=requestAnimationFrame(()=>{orbitFrame=0;draw()})
 })
 function resize(){
 const w=el.clientWidth,h=el.clientHeight
 if(!w||!h)return
 render.setSize(w,h)
 let scale=(top?footprint:span)/Math.min(w/1.43,h)
 Object.assign(camera,{left:-w*scale/2,right:w*scale/2,top:h*scale/2,bottom:-h*scale/2})
 camera.updateProjectionMatrix();draw()
 }
 new ResizeObserver(resize).observe(el)
 function view(v=false){
 top=v;controls.enableRotate=!v;camera.position.set(...(v?[0,3500,.001]:[1650,1775,3200]));camera.zoom=1
 camera.updateProjectionMatrix();controls.update();resize()
 }
 let start
 render.domElement.onpointerdown=e=>start=[e.clientX,e.clientY]
 render.domElement.onpointerup=e=>{
 if(!start||Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>5)return
 const r=el.getBoundingClientRect(),ray=new T.Raycaster()
 ray.setFromCamera({x:2*(e.clientX-r.left)/r.width-1,y:1-2*(e.clientY-r.top)/r.height},camera)
 let hit=ray.intersectObjects(meshes)[0]
 if(hit)pick(hit.object.userData.id)
 }
 let animation
 function set(space,boxes,selected,reset,animate=false){
 cancelAnimationFrame(animation)
 if(group){scene.remove(group);group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})}
 labels.forEach(([n])=>n.remove());labels=[];meshes=[]
 group=new T.Group();scene.add(group)
 const [w,d,h]=space,u=Math.max(...space)/110
 footprint=Math.max(w*.85,d)*1.24
 span=Math.max((w*.89+d*.46)*.88,(w*.46+d*.89)*.45+h*.9)*1.26
 group.position.set(-w/2,-h/2,-d/2)
 function box(parent,size,pos,color,r=0,opacity=1){
 const m=new T.Mesh(r?new RoundedBoxGeometry(...size,3,r):new T.BoxGeometry(...size),new T.MeshStandardMaterial({color,roughness:.54,opacity,transparent:opacity<1,depthWrite:opacity===1}))
 m.position.set(...pos);parent.add(m);return m
 }
 function line(a,b,dash=false,color=0x64818b){
 let l=new T.Line(new T.BufferGeometry().setFromPoints([a,b].map(p=>new T.Vector3(...p))),dash?new T.LineDashedMaterial({color,dashSize:1.4*u,gapSize:u}):new T.LineBasicMaterial({color}))
 l.computeLineDistances();group.add(l)
 }
 box(group,[w,1.4*u,d],[w/2,-.7*u,d/2],0xd2e1e6,.6*u)
 box(group,[w,h,d],[w/2,h/2,d/2],0x94b8cc,0,.075)
 for(let y of [0,h])for(let i of [0,1]){
 line([0,y,d*i],[w,y,d*i],!!y);line([w*i,y,0],[w*i,y,d],!!y)
 if(!y)for(let j of [0,1])line([w*i,0,d*j],[w*i,h,d*j],true)
 }
 for(let i=1;i<10;i++){
 line([w*i/10,.02,0],[w*i/10,.02,d],false,0xacc5cc)
 line([0,.02,d*i/10],[w,.02,d*i/10],false,0xacc5cc)
 }
 for(let [n,x,y,z] of [[w,w/2,-3*u,d+6*u],[d,w+7*u,-3*u,d/2],[h,-7*u,h/2,d]]){
 let node=document.createElement('small');node.textContent=lengthText(n);el.append(node)
 labels.push([node,new T.Vector3(x-w/2,y-h/2,z-d/2)])
 }
 for(let t of boxes){
 const [x,z,y]=t.p,[a,b,c]=t.d,m=Math.min(a,b,c),k=m/25
 const g=new T.Group();group.add(g);g.position.set(x+a/2,y+c/2,z+b/2)
 const col=new T.Color(t.color),dark=col.clone().multiplyScalar(.48)
 let shell=box(g,[a-.6*k,c-.65*k,b-.6*k],[0,0,0],col,2.5*k)
 shell.userData.id=t.id;meshes.push(shell)
 if(animate&&t.id===selected&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const target=g.position.y,start=performance.now()
 const tick=now=>{
 const left=Math.max(0,1-(now-start)/380)
 g.position.y=target+left**3*Math.min(h*.45,span*.18)
 draw()
 if(left)animation=requestAnimationFrame(tick)
 }
 tick(start)
 }
 if(t.id===selected)box(g,[a+.35*u,c+.35*u,b+.35*u],[0,0,0],0xffffff,2*k,.31)
 if(t.kind==='case'){
 box(g,[a-.4*k,.78*k,b-.4*k],[0,0,0],0x283744,.35*k)
 for(let j=1;j<=9;j++)box(g,[a*.038,k,b*.75],[(j-5)*a*.09,c/2-.52*k,0],col,.5*k)
 box(g,[a*.22,k,k],[0,1.7*k,b/2-.45*k],0x243745,.4*k)
 for(let j of [-1,1])box(g,[a*.025,2*k,k],[j*a*.1,.9*k,b/2-.45*k],0x293441,.25*k)
 }else if(t.kind==='parcel'){
 box(g,[a*.14,c-.4*k,b-.37*k],[0,0,0],col.clone().lerp(new T.Color('white'),.32),.4*k)
 box(g,[a*.26,.4*k,b*.25],[a*.22,c/2-.28*k,b*.18],0xfffbea)
 for(let j=0;j<6;j++)box(g,[a*.012,.15*k,b*.12],[a*(.145+j*.03),c/2-.05*k,b*.18],0x383939)
 }else{
 for(let j of [-1,1])box(g,[a*.075,c-.35*k,b-.32*k],[j*a*.26,0,0],dark,.65*k)
 box(g,[a*.29,.9*k,b*.065],[0,c/2-.4*k,0],dark,.42*k)
 }
 }
 resize();if(reset)view(top);draw()
 }
 view()
 return{view,set,zoom:q=>{camera.zoom=T.MathUtils.clamp(camera.zoom*q,.55,3);camera.updateProjectionMatrix();draw()}}
}
