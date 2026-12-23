// Draws the start page pictures and the sample photo with the app's own 3D parts.
import * as T from 'three'
import {viewer} from '../scene.js'
import {buildInterior} from '../studio.js'
import {solve} from '../pack.js'
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const lights=(scene,S)=>{
 const key=new T.DirectionalLight(0xffebda,2.15);key.position.set(S*1.1,2*S,.7*S);key.castShadow=true
 key.shadow.mapSize.set(2048,2048);key.shadow.normalBias=.7
 Object.assign(key.shadow.camera,{left:-S,right:S,top:S,bottom:-S,near:1,far:5*S});key.shadow.camera.updateProjectionMatrix()
 scene.add(new T.HemisphereLight(0xfffbf5,0xd3c8da,1.94),key,key.target)
}
const renderer=(w,h)=>{
 const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
 r.setPixelRatio(1);r.setSize(w,h);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;return r
}
export async function room(w,h){
 const size=[340,300,270],scene=new T.Scene(),root=new T.Group()
 const bed={id:1,kind:'bed',name:'Bed',size:[153,204,105],style:1},wardrobe={id:2,kind:'wardrobe',name:'Wardrobe',size:[120,58,205],doors:2}
 const items=[bed,wardrobe,{id:3,kind:'nightstand',name:'Nightstand',size:[42,38,50]},{id:4,kind:'plant',name:'Plant',size:[42,42,100]}]
 const list=[{id:1,kind:'bed',x:92,z:0,w:153,d:204,r:0},{id:2,kind:'wardrobe',x:0,z:128,w:58,d:120,r:1},{id:3,kind:'nightstand',x:249,z:2,w:42,d:38,r:0},{id:4,kind:'plant',x:290,z:248,w:42,d:42,r:0}]
 const objects=[],q={size,theme:0,items,door:0,floor:0,rug:false,win:0}
 const m=buildInterior(q,list,root,{objects})
 m.moves.forEach(f=>f(1))
 scene.add(root);lights(scene,340)
 const height=Math.min(270,340*.54);root.position.set(-170,-height*.47,-150)
 const cam=new T.OrthographicCamera(-1,1,1,-1,1,16000),r=renderer(w,h)
 const span=560,u=span/Math.min(w,h*1.28);Object.assign(cam,{left:-w*u/2,right:w*u/2,top:h*u/2,bottom:-h*u/2})
 cam.position.set(2750,3200,5100);cam.lookAt(0,0,0);cam.updateProjectionMatrix()
 const shot=()=>{r.render(scene,cam);return r.domElement.toDataURL('image/png')}
 const thing=objects.find(o=>o.userData.id===2)
 thing.visible=false
 const base=shot()
 thing.visible=true
 root.traverse(o=>{if(o.isMesh)o.visible=false})
 thing.traverse(o=>{o.visible=true})
 return {base,part:shot()}
}
export async function boot(w,h){
 const el=document.createElement('div');el.style.cssText='position:fixed;left:0;top:0;width:'+w+'px;height:'+h+'px';document.body.append(el)
 const v=viewer(el,()=>{})
 const colors=['#22b9a0','#ff8346','#a392ef','#f6be48']
 const items=[['Large',[70,45,32],'case'],['Carry',[55,30,25],'case'],['Bag',[40,40,36],'bag'],['Box',[38,32,25],'parcel']].map(([name,d,kind],id)=>({id,name,d,kind,color:colors[id]}))
 const space=[102,90,45],list=solve(items,space).list
 v.set(space,list,{car:{d:90,fold:182},reset:true})
 await wait(200)
 el.querySelectorAll('small').forEach(n=>n.remove())
 const {shell,things}=v.parts
 const last=list.slice().sort((a,b)=>(b.p[1]+b.d[1]+b.p[2])-(a.p[1]+a.d[1]+a.p[2]))[0].id
 const out={list:list.map(b=>b.name+' '+b.d+' @ '+b.p),last}
 things.get(last).g.visible=false;out.base=v.picture()
 shell.visible=false
 for(const [id,t] of things)t.g.visible=id===last
 out.part=v.picture()
 el.remove();return out
}
// A stand-in for a phone photo: a 150 × 210 cm wardrobe with an A4 sheet on it.
export async function photo(w,h){
 const size=[420,400,265],scene=new T.Scene(),root=new T.Group(),objects=[]
 const wardrobe={id:1,kind:'wardrobe',name:'Wardrobe',size:[150,60,210],doors:3,color:'#8a6247'}
 const items=[wardrobe,{id:2,kind:'plant',name:'Plant',size:[46,46,120]},{id:3,kind:'nightstand',name:'Nightstand',size:[45,42,52]}]
 const list=[{id:1,kind:'wardrobe',x:130,z:0,w:150,d:60,r:0},{id:2,kind:'plant',x:62,z:14,w:46,d:46,r:0},{id:3,kind:'nightstand',x:298,z:4,w:45,d:42,r:0}]
 const m=buildInterior({size,theme:2,items,door:0,floor:1,win:0,wallColor:'#cfd6cf'},list,root,{objects});m.moves.forEach(f=>f(1))
 scene.add(root);lights(scene,420)
 const sheet=new T.Mesh(new T.PlaneGeometry(21,29.7),new T.MeshStandardMaterial({color:'#ffffff',roughness:.9,emissive:'#5a5a58'}));sheet.position.set(178,152,61.6);sheet.rotation.z=.03;root.add(sheet)
 // 26 mm phone lens on a 4:3 sensor
 const f=26/43.27*Math.hypot(w,h),cam=new T.PerspectiveCamera(2*Math.atan(h/2/f)*180/Math.PI,w/h,1,3000)
 cam.position.set(268,142,345);cam.lookAt(204,112,60)
 const r=renderer(w,h);r.setClearColor('#c4ccc5',1);r.render(scene,cam)
 return r.domElement.toDataURL('image/png')
}
