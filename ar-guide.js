import {lengthText} from './units.js'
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
 const projected=[],center=new Vector4(0,0,0,1)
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
  projected[i]??=new Vector4()
  return projected[i].set(p.x,p.y,p.z,1).applyMatrix4(vp)
 }
 const X=p=>(1+p.x/p.w)*width/2,Y=p=>(1-p.y/p.w)*height/2
 function line(a,b,live=false){
  u.copy(a);v.copy(b)
  if(u.w<.03&&v.w<.03)return false
  if(u.w<.03)u.lerp(v,(.03-u.w)/(v.w-u.w))
  if(v.w<.03)v.lerp(u,(.03-v.w)/(u.w-v.w))
  // Clip both ends to the viewport. A live label stays on the visible segment.
  let x=X(u),y=Y(u),dx=X(v)-x,dy=Y(v)-y
  let start=0,end=1
  for(const [pos,delta,limit] of [[x,dx,width],[y,dy,height]]){
   if(!delta){if(pos<0||pos>limit)return false;continue}
   const p=-pos/delta,q=(limit-pos)/delta
   start=Math.max(start,Math.min(p,q));end=Math.min(end,Math.max(p,q))
   if(start>end)return false
  }
  const x1=x+dx*start,y1=y+dy*start,x2=x+dx*end,y2=y+dy*end
  ctx.setLineDash(live?[3,7]:[])
  ctx.lineCap='round'
  ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)
  ctx.strokeStyle='#10211ed9';ctx.lineWidth=6;ctx.stroke()
  ctx.strokeStyle=live?'#fff':'#67ffcc';ctx.lineWidth=3;ctx.stroke()
  ctx.setLineDash([])
  return {x:(x1+x2)/2,y:(y1+y2)/2,size:Math.hypot(x1-x2,y1-y2)}
 }
 function tag(segment,text,live){
  if(!segment)return
  ctx.font='bold 16px system-ui'
  const w=ctx.measureText(text).width+20
  if(!live&&segment.size<w+30)return
  const x=Math.min(width-w-6,Math.max(6,segment.x-w/2))
  const y=live&&segment.size<w+55?height/2-62:Math.min(height*.63,Math.max(64,segment.y-14))
  ctx.fillStyle=live?'#fff':'#ffdc76'
  ctx.beginPath();ctx.roundRect(x,y,w,30,15);ctx.fill();ctx.strokeStyle='#102520';ctx.lineWidth=2;ctx.stroke()
  ctx.fillStyle='#0b201c'
  ctx.fillText(text,x+w/2,y+15)
 }
 function measure(a,b,mode){
  const horizontal=Math.hypot(b.x-a.x,b.z-a.z)
  const metres=mode==='height'?Math.max(0,b.y-a.y):mode==='path'?Math.hypot(horizontal,b.y-a.y):horizontal
  return lengthText(metres*100)
 }
 function draw(view,points,aim,mode='floor',review=false){
  ctx.clearRect(0,0,width,height)
  if(!view||!points.length)return
  vp.fromArray(view.projectionMatrix).multiply(camera.fromArray(view.transform.inverse.matrix))
  ctx.textAlign='center';ctx.textBaseline='middle'
  const floor=mode==='floor',n=floor?Math.min(4,points.length):points.length
  for(let i=0;i<n;i++){
   project(i,points[i])
   if(i){
    const segment=line(projected[i-1],projected[i])
    if(i===n-1||review)tag(segment,measure(points[i-1],points[i],mode),false)
   }
  }
  let active,text
  if(floor&&n===4){
   line(projected[3],projected[0])
   const top=points[4]||aim
   if(top&&!(!points[4]&&review)){
    const base={x:top.x,y:floorY(points),z:top.z}
    active=line(project(4,base),points[4]?project(5,top):center,!points[4])
    if(top.y>base.y)text=lengthText((top.y-base.y)*100)
   }
  }else if(!review){
   active=line(projected[n-1],center,true)
   if(aim&&Math.hypot(points[n-1].x-aim.x,points[n-1].y-aim.y,points[n-1].z-aim.z)>.009)text=measure(points[n-1],aim,mode)
  }
  ctx.font='bold 12px system-ui'
  for(let i=0;i<n;i++){
   const p=projected[i]
   if(p.w<.03)continue
   ctx.beginPath();ctx.arc(X(p),Y(p),floor?11:6,0,Math.PI*2)
   ctx.fillStyle=floor?'#133c35':'#fff';ctx.fill();ctx.strokeStyle=floor?'#62ffcd':'#173f37';ctx.lineWidth=2;ctx.stroke()
   if(floor){ctx.fillStyle='#fff';ctx.fillText(i+1,X(p),Y(p))}
  }
  if(text)tag(active,text,true)
 }
 return {draw,dispose:()=>observer.disconnect()}
}
