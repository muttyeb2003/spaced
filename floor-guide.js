import * as T from 'three'

// Split the route where the actual treads change height. Each strip carries
// its horizontal normal so vertical risers keep the same width as the floor.
export function routeStrips(route,floor,actorRamp,rise,steps){
 const strips=[]
 const {points,stairs}=route
 for(let i=1;i<points.length;i++){
 const [x,z]=points[i-1],[u,v]=points[i]
 const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
 if(len<.001)continue
 const nx=-dz/len,nz=dx/len
 const r=(i===1&&actorRamp)||(i===points.length-1&&stairs)
 function add(a,b){strips.push({a,b,nx,nz})}
 if(!r){
 add([x,rise*floor+1.6,z],[u,rise*floor+1.6,v])
 continue
 }
 const start=r.progress(x,z),end=r.progress(u,v)
 const cuts=[0,1]
 for(let k=0;k<steps;k++){
 const t=(k/steps-start)/(end-start)
 if(t>0&&t<1)cuts.push(t)
 }
 cuts.sort((a,b)=>a-b)
 let prev
 for(let j=1;j<cuts.length;j++){
 const a=cuts[j-1],b=cuts[j]
 const h=Math.max(0,Math.min(steps,Math.ceil((start+(end-start)*(a+b)/2)*steps)))
 const y=(r.i+h/steps)*rise+1.6
 const p=[x+dx*a,y,z+dz*a],q=[x+dx*b,y,z+dz*b]
 if(prev&&prev[1]!==y){
 const shift=r.axis==='x'?0:2
 prev[shift]-=r.dir*.55;p[shift]-=r.dir*.55
 add(prev,p)
 }
 add(p,q);prev=q
 }
 }
 return strips
}

export function floorGuide(scene,stage,{actor,rise,steps}){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const material=new T.ShaderMaterial({
 side:T.DoubleSide,
 uniforms:{flow:{value:0}},
 vertexShader:`
 varying vec2 coord;
 void main(){
   coord=uv;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 uniform float flow;
 varying vec2 coord;
 void main(){
   float edge=abs(coord.x);
   float wave=abs(mod(coord.y+flow-edge*7.0+23.0,46.0)-23.0);
   float aa=min(2.,max(.35,fwidth(coord.y)*.55));
   float arrow=(1.-smoothstep(2.6-aa,2.6+aa,wave))*(1.-smoothstep(.60,.72,edge));
   vec3 blue=vec3(.014,.14,.84);
   gl_FragColor=vec4(mix(blue,vec3(.91,.98,1.),max(arrow,smoothstep(.84,.97,edge))),1.);
   #include <colorspace_fragment>
 }`
 })
 const mesh=new T.Mesh(new T.BufferGeometry(),material)
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 const compass=document.createElement('div')
 compass.className='walkBearing';compass.hidden=true
 compass.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3L28 28L16 22L4 28Z" fill="white"/></svg>'
 stage.append(compass)
 let heading,capacity=0
 function update(route){
 mesh.visible=false;compass.hidden=true
 if(!route)return
 const strips=routeStrips(route,actor.floor,actor.ramp,rise,steps)
 if(!strips.length)return
 const first=strips.find(s=>Math.hypot(s.b[0]-s.a[0],s.b[2]-s.a[2])>5)||strips[0]
 heading=Math.atan2(first.b[0]-first.a[0],first.a[2]-first.b[2])
 if(strips.length>capacity){
 capacity=Math.max(64,strips.length*2)
 mesh.geometry.dispose()
 const g=mesh.geometry=new T.BufferGeometry()
 for(const [name,size] of [['position',3],['uv',2]]){
 g.setAttribute(name,new T.BufferAttribute(new Float32Array(capacity*6*size),size).setUsage(T.DynamicDrawUsage))
 }
 }
 const {position,uv}=mesh.geometry.attributes
 let count=0,distance=0
 // Anchor the animation at the destination so walking doesn't drag it along.
 for(let j=strips.length-1;j>=0;j--){
 const {a,b,nx,nz}=strips[j]
 const length=Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 function vertex(p,side){
 position.setXYZ(count,p[0]+side*nx*10,p[1],p[2]+side*nz*10)
 uv.setXY(count++,side,distance+(p===a?length:0))
 }
 vertex(a,-1);vertex(a,1);vertex(b,1)
 vertex(b,1);vertex(b,-1);vertex(a,-1)
 distance+=length
 }
 position.needsUpdate=uv.needsUpdate=true
 mesh.geometry.setDrawRange(0,count)
 mesh.visible=true
 }
 function tick(now,yaw){
 if(!mesh.visible)return
 material.uniforms.flow.value=reduced.matches?0:(now*.042)%46
 const angle=heading+yaw
 compass.hidden=Math.cos(angle)>.85
 if(!compass.hidden)compass.firstChild.style.transform='rotate('+angle+'rad)'
 }
 return {update,tick,dispose(){scene.remove(mesh);mesh.geometry.dispose();material.dispose();compass.remove()}}
}
