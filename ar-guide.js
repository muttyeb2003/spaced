import {Matrix4,Vector4} from 'three'

// Floor points run clockwise from the near left. Validate before accepting a tap.
export function cornerIssue(points,p){
 if(!points.length)return ''
 const [a,b,c]=points
 if(points.length===4){
  const height=p.y-floorY(points)
  if(height<.01)return 'Aim higher, or enter the height below.'
  if(height>15)return 'Height exceeds 15 m. Move closer or type the height.'
  return ''
 }
 if(Math.abs(p.y-a.y)>.08)return 'Aim at the same floor as point 1, not the furniture.'
 const dx=p.x-a.x,dz=p.z-a.z
 if(!b)return Math.hypot(dx,dz)<.01?'Move to the other end of the front edge.':''
 const x=b.x-a.x,z=b.z-a.z,w=Math.hypot(x,z)
 const along=(dx*x+dz*z)/w,depth=(x*dz-z*dx)/w
 if(!c){
  if(Math.abs(depth)<.01)return 'Move along the right side to the back corner.'
  if(Math.abs(along-w)>Math.max(.12,w*.18))return 'Use the back right corner, directly behind point 2.'
 }else{
  const rightDepth=(x*(c.z-a.z)-z*(c.x-a.x))/w
  if(Math.abs(along)>Math.max(.12,w*.18)||depth*rightDepth<=0||Math.abs(depth-rightDepth)>Math.max(.12,Math.abs(rightDepth)*.18))
   return 'Aim at the back left, directly behind point 1.'
 }
 return ''
}
export const floorY=points=>points.slice(0,4).reduce((sum,p)=>sum+p.y,0)/4
export function footprint([a,b,c,d]){
 const x=b.x-a.x,z=b.z-a.z,w=Math.hypot(x,z)
 const depth=p=>Math.abs(x*(p.z-a.z)-z*(p.x-a.x))/w
 return [(w+Math.hypot(c.x-d.x,c.z-d.z))*50,(depth(c)+depth(d))*50]
}

// Reproject stored WebXR local-space positions on every camera frame.
export function makeGuide(canvas){
 const ctx=canvas.getContext('2d'),vp=new Matrix4(),camera=new Matrix4()
 const projected=Array.from({length:6},()=>new Vector4())
 const u=new Vector4(),v=new Vector4()
 let width=0,height=0
 function resize(){
  width=canvas.clientWidth;height=canvas.clientHeight
  const scale=Math.min(devicePixelRatio,2)
  canvas.width=width*scale;canvas.height=height*scale
  ctx.setTransform(scale,0,0,scale,0,0)
 }
 resize()
 const observer=new ResizeObserver(resize)
 observer.observe(canvas)
 function project(i,p){
  return projected[i].set(p.x,p.y,p.z,1).applyMatrix4(vp)
 }
 const X=p=>(1+p.x/p.w)*width/2,Y=p=>(1-p.y/p.w)*height/2
 function line(a,b,dashed=false){
  u.copy(a);v.copy(b)
  // Clip at the camera plane so an offscreen point never flips the line.
  if(u.w<.03&&v.w<.03)return
  if(u.w<.03)u.lerp(v,(.03-u.w)/(v.w-u.w))
  if(v.w<.03)v.lerp(u,(.03-v.w)/(u.w-v.w))
  ctx.setLineDash(dashed?[8,6]:[])
  ctx.beginPath();ctx.moveTo(X(u),Y(u));ctx.lineTo(X(v),Y(v))
  ctx.strokeStyle='#102d38';ctx.lineWidth=5;ctx.stroke()
  ctx.strokeStyle=dashed?'white':'#40ffd2';ctx.lineWidth=2.5;ctx.stroke()
 }
 function draw(view,points,aim){
  ctx.clearRect(0,0,width,height)
  if(!view||!points.length)return
  vp.fromArray(view.projectionMatrix).multiply(camera.fromArray(view.transform.inverse.matrix))
  const n=Math.min(4,points.length)
  for(let i=0;i<n;i++){
   project(i,points[i])
   if(i)line(projected[i-1],projected[i])
  }
  if(n===4){
   line(projected[3],projected[0])
   const top=points[4]||aim
   if(top){
    const base={x:top.x,y:floorY(points),z:top.z}
    line(project(4,base),project(5,top),!points[4])
   }
  }else if(aim)line(projected[n-1],project(5,aim),true)
  ctx.setLineDash([]);ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
  for(let i=0;i<n;i++){
   const p=projected[i]
   if(p.w<.03)continue
   ctx.beginPath();ctx.arc(X(p),Y(p),11,0,Math.PI*2)
   ctx.fillStyle='#133c35';ctx.fill();ctx.strokeStyle='#62ffcd';ctx.lineWidth=2;ctx.stroke()
   ctx.fillStyle='#fff';ctx.fillText(i+1,X(p),Y(p))
  }
 }
 return {draw,dispose:()=>observer.disconnect()}
}
