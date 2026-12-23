// Measuring from one photo with an A4 sheet in it. Pure maths, no page code.
// The sheet's four corners say where the camera stood. After that, any point
// on the same flat surface can be turned into centimetres.
export const A4=[21,29.7]

// 3×3 matrix taking four points to four others.
export function homography(from,to){
 const m=[]
 from.forEach(([x,y],i)=>{
 const [u,v]=to[i]
 m.push([x,y,1,0,0,0,-u*x,-u*y,u],[0,0,0,x,y,1,-v*x,-v*y,v])
 })
 const s=solve(m)
 return s&&[...s,1]
}
export function through(H,[x,y]){
 const w=H[6]*x+H[7]*y+H[8]
 return [(H[0]*x+H[1]*y+H[2])/w,(H[3]*x+H[4]*y+H[5])/w]
}
// Gaussian elimination on rows of [a… | b].
function solve(rows){
 const n=rows.length,m=rows.map(r=>r.slice())
 for(let i=0;i<n;i++){
 let p=i
 for(let r=i+1;r<n;r++)if(Math.abs(m[r][i])>Math.abs(m[p][i]))p=r
 if(Math.abs(m[p][i])<1e-12)return null
 ;[m[i],m[p]]=[m[p],m[i]]
 for(let r=0;r<n;r++)if(r!==i){
 const k=m[r][i]/m[i][i]
 if(k)for(let c=i;c<=n;c++)m[r][c]-=k*m[i][c]
 }
 }
 return m.map((r,i)=>r[n]/r[i])
}
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const scale=(a,k)=>a.map(v=>v*k)
const add=(a,b)=>a.map((v,i)=>v+b[i])
const unit=a=>scale(a,1/Math.hypot(...a))
// Rotation from a small turn around an axis.
function turn(r,[x,y,z]){
 const a=Math.hypot(x,y,z)
 if(a<1e-12)return r
 const k=[x/a,y/a,z/a],c=Math.cos(a),s=Math.sin(a)
 return r.map(v=>add(add(scale(v,c),scale(cross(k,v),s)),scale(k,dot(k,v)*(1-c))))
}
// Where the camera was, from the sheet's corners. Points are pixels from the
// middle of the photo. focal is a guess that may move a little (spread).
// A free four-corner fit swings wildly far from a small sheet. A real camera
// can't do that, so fitting one keeps long measurements steady.
export function camera(corners,[w,h],focal,spread=.2){
 const sheet=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>[x-w/2,y-h/2])
 const H=homography(sheet,corners)
 if(!H)return null
 // Starting point: read the turn and distance out of the free fit.
 let a=[H[0]/focal,H[3]/focal,H[6]],b=[H[1]/focal,H[4]/focal,H[7]],t=[H[2]/focal,H[5]/focal,H[8]]
 const size=2/(Math.hypot(...a)+Math.hypot(...b))
 a=scale(a,size);b=scale(b,size);t=scale(t,size)
 if(t[2]<0){a=scale(a,-1);b=scale(b,-1);t=scale(t,-1)}
 let x=unit(a),z=unit(cross(a,b)),y=cross(z,x)
 let state={r:[x,y],t,f:focal}
 const project=(s,[u,v])=>{
 const p=add(add(scale(s.r[0],u),scale(s.r[1],v)),s.t)
 return [s.f*p[0]/p[2],s.f*p[1]/p[2],p[2]]
 }
 const errors=s=>{
 const e=[]
 sheet.forEach((q,i)=>{const p=project(s,q);e.push(p[0]-corners[i][0],p[1]-corners[i][1])})
 e.push(Math.log(s.f/focal)/spread)
 return e
 }
 const step=(s,d)=>({r:turn(s.r,d.slice(0,3)),t:add(s.t,scale(d.slice(3,6),s.t[2])),f:s.f*Math.exp(d[6])})
 const total=e=>e.reduce((n,v)=>n+v*v,0)
 let e=errors(state),damp=1e-3
 for(let round=0;round<60;round++){
 const J=[]
 for(let i=0;i<7;i++){
 const d=Array(7).fill(0);d[i]=1e-6
 const q=errors(step(state,d));J.push(q.map((v,j)=>(v-e[j])/1e-6))
 }
 const rows=J.map((ji,i)=>[...J.map((jk,k)=>ji.reduce((n,v,j)=>n+v*jk[j],0)*(i===k?1+damp:1)),-ji.reduce((n,v,j)=>n+v*e[j],0)])
 const d=solve(rows)
 if(!d)break
 const next=step(state,d),q=errors(next)
 if(total(q)<total(e)){
 const gain=total(e)-total(q)
 state=next;e=q;damp=Math.max(1e-9,damp/6)
 if(gain<1e-10)break
 }else{damp*=8;if(damp>1e8)break}
 }
 const n=cross(state.r[0],state.r[1])
 return {
 off:Math.sqrt(total(e.slice(0,8))/4),cost:total(e),focal:state.f,
 // Photo point to centimetres on the sheet's surface.
 at([u,v]){
 const ray=[u/state.f,v/state.f,1],k=dot(n,state.t)/dot(n,ray)
 const p=add(scale(ray,k),scale(state.t,-1))
 return [dot(p,state.r[0]),dot(p,state.r[1]),k]
 },
 to:q=>project(state,q)
 }
}
// The sheet can lie either way round. Keep the way a real camera could see.
export function readSheet(corners,focal,spread){
 const fits=[A4,[A4[1],A4[0]]].map(size=>camera(corners,size,focal,spread)).filter(Boolean)
 return fits.sort((a,b)=>a.cost-b.cost)[0]||null
}
export const span=(cam,p,q)=>{
 const a=cam.at(p),b=cam.at(q)
 return a[2]>0&&b[2]>0?Math.hypot(a[0]-b[0],a[1]-b[1]):NaN
}

// ---- Finding the sheet in the picture. image: {data (grey bytes), width, height} ----
export function grey(rgba,width,height){
 const data=new Uint8ClampedArray(width*height)
 for(let i=0,j=0;i<data.length;i++,j+=4)data[i]=rgba[j]*.299+rgba[j+1]*.587+rgba[j+2]*.114
 return {data,width,height}
}
function sample({data,width,height},x,y){
 x=Math.max(0,Math.min(width-1.001,x));y=Math.max(0,Math.min(height-1.001,y))
 const a=x|0,b=y|0,u=x-a,v=y-b,i=b*width+a
 return (data[i]*(1-u)+data[i+1]*u)*(1-v)+(data[i+width]*(1-u)+data[i+width+1]*u)*v
}
// Pull rough corners onto the sheet's real edges, to a fraction of a pixel.
// Returns null when the edges are too faint to trust.
// "sure" is the share of each edge that agreed, from 0 to 1.
export function snap(image,corners){
 let best=null
 for(const steps of [[.09,.035],[.05,.03],[.15,.06,.03]]){
 const found=pull(image,corners,steps)
 if(found&&(!best||found.sure>best.sure))best=found
 if(best?.sure>.85)break
 }
 return best
}
function pull(image,corners,steps){
 let now=corners.map(p=>p.slice()),sure=1
 const middle=c=>[0,1].map(i=>c.reduce((s,p)=>s+p[i],0)/4)
 for(const reach of steps){
 const center=middle(now),lines=[]
 for(let i=0;i<4;i++){
 const a=now[i],b=now[(i+1)%4],length=Math.hypot(b[0]-a[0],b[1]-a[1])
 if(length<12)return null
 const u=[(b[0]-a[0])/length,(b[1]-a[1])/length]
 let n=[-u[1],u[0]]
 if((center[0]-a[0])*n[0]+(center[1]-a[1])*n[1]>0)n=[-n[0],-n[1]]
 const R=Math.max(4,Math.min(46,length*reach)),found=[]
 for(let k=0;k<32;k++){
 const s=length*(.12+.76*k/31),x=a[0]+u[0]*s,y=a[1]+u[1]*s
 const profile=[]
 for(let q=-R;q<=R;q+=.5){
 let v=0
 for(const w of [-1.5,-.5,.5,1.5])v+=sample(image,x+n[0]*q+u[0]*w,y+n[1]*q+u[1]*w)
 profile.push(v/4)
 }
 // Paper is brighter inside than outside.
 let best=0,at=-1
 for(let j=3;j<profile.length-3;j++){
 const drop=(profile[j-3]+profile[j-2]+profile[j-1]-profile[j+1]-profile[j+2]-profile[j+3])/3
 if(drop>best){best=drop;at=j}
 }
 if(at<4||at>profile.length-5||best<9)continue
 const d=j=>profile[j-3]+profile[j-2]+profile[j-1]-profile[j+1]-profile[j+2]-profile[j+3]
 const l=d(at-1),m=d(at),r=d(at+1),bend=l-2*m+r
 const q=-R+(at+(bend?Math.max(-.5,Math.min(.5,.5*(l-r)/bend)):0))*.5
 found.push([x+n[0]*q,y+n[1]*q])
 }
 const line=fitLine(found)
 if(!line||line.inliers<19)return null
 lines.push(line)
 }
 const next=[]
 for(let i=0;i<4;i++){
 const p=meet(lines[(i+3)%4],lines[i])
 if(!p)return null
 next.push(p)
 }
 const size=Math.hypot(now[0][0]-now[2][0],now[0][1]-now[2][1])
 if(next.some((p,i)=>Math.hypot(p[0]-now[i][0],p[1]-now[i][1])>size*.2))return null
 now=next;sure=Math.min(...lines.map(l=>l.inliers))/32
 }
 return {corners:now,sure}
}
// Best line through most of the points, ignoring strays.
function fitLine(points){
 let best=null
 for(let i=0;i<points.length;i++)for(let j=i+5;j<points.length;j+=3){
 const [a,b]=[points[i],points[j]],l=Math.hypot(b[0]-a[0],b[1]-a[1])
 if(!l)continue
 const n=[-(b[1]-a[1])/l,(b[0]-a[0])/l],c=n[0]*a[0]+n[1]*a[1]
 const near=points.filter(p=>Math.abs(n[0]*p[0]+n[1]*p[1]-c)<1.3)
 if(!best||near.length>best.length)best=near
 }
 if(!best||best.length<6)return null
 const mx=best.reduce((s,p)=>s+p[0],0)/best.length,my=best.reduce((s,p)=>s+p[1],0)/best.length
 let xx=0,xy=0,yy=0
 for(const [x,y] of best){xx+=(x-mx)**2;xy+=(x-mx)*(y-my);yy+=(y-my)**2}
 const angle=.5*Math.atan2(2*xy,xx-yy),n=[-Math.sin(angle),Math.cos(angle)]
 return {n,c:n[0]*mx+n[1]*my,inliers:best.length}
}
function meet(a,b){
 const det=a.n[0]*b.n[1]-a.n[1]*b.n[0]
 if(Math.abs(det)<.05)return null
 return [(a.c*b.n[1]-b.c*a.n[1])/det,(a.n[0]*b.c-b.n[0]*a.c)/det]
}
// Look for a bright, plain, four-sided patch with the shape of an A4 sheet.
export const findSheet=(...a)=>findSheets(...a)[0]||null
// All the likely patches, best first.
export function findSheets(rgba,width,height,focal){
 const step=Math.max(1,Math.ceil(Math.max(width,height)/420)),w=Math.floor(width/step),h=Math.floor(height/step)
 const bright=new Float32Array(w*h),plain=new Uint8Array(w*h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 let r=0,g=0,b=0,n=0
 for(let j=0;j<step;j+=Math.max(1,step>>1))for(let i=0;i<step;i+=Math.max(1,step>>1)){
 const k=((y*step+j)*width+x*step+i)*4;r+=rgba[k];g+=rgba[k+1];b+=rgba[k+2];n++
 }
 r/=n;g/=n;b/=n
 bright[y*w+x]=(r+g+b)/3
 plain[y*w+x]=Math.max(r,g,b)-Math.min(r,g,b)<62?1:0
 }
 const sorted=Float32Array.from(bright).sort(),level=q=>sorted[Math.floor((sorted.length-1)*q)]
 const cuts=new Set([.55,.68,.78,.86,.92,.96,.985].map(q=>Math.round(level(q))).concat([118,140,160,180,200,220,236]))
 const seen=[],good=[]
 for(const cut of cuts){
 const mark=new Uint8Array(w*h)
 for(let s=0;s<mark.length;s++){
 if(mark[s]||bright[s]<cut||!plain[s])continue
 const stack=[s],area=[]
 mark[s]=1
 while(stack.length){
 const k=stack.pop(),x=k%w,y=(k/w)|0
 area.push(k)
 for(const [i,j] of [[1,0],[-1,0],[0,1],[0,-1]]){
 const a=x+i,b=y+j,q=b*w+a
 if(a>=0&&b>=0&&a<w&&b<h&&!mark[q]&&bright[q]>=cut&&plain[q]){mark[q]=1;stack.push(q)}
 }
 }
 if(area.length<60||area.length>w*h*.45)continue
 const quad=fourCorners(area.map(k=>[k%w,(k/w)|0]))
 if(!quad)continue
 const size=Math.abs(quad.reduce((n,p,i)=>{const q=quad[(i+1)%4];return n+p[0]*q[1]-q[0]*p[1]},0)/2)
 const fill=area.length/Math.max(1,size)
 if(fill<.82||fill>1.25)continue
 const edge=quad.some(([x,y])=>x<2||y<2||x>w-3||y>h-3)
 if(edge)continue
 const corners=quad.map(p=>[(p[0]+.5)*step,(p[1]+.5)*step])
 const centred=corners.map(p=>[p[0]-width/2,p[1]-height/2])
 const fit=readSheet(centred,focal,.25)
 if(!fit)continue
 const long=Math.hypot(corners[0][0]-corners[2][0],corners[0][1]-corners[2][1])
 if(fit.off>long*.035)continue
 const near=seen.find(q=>Math.hypot(q[0]-quad[0][0],q[1]-quad[0][1])<4)
 seen.push(quad[0])
 // Paper is blank. Drawers, windows and pictures are not.
 const inner=area.filter(k=>{
 const x=k%w,y=(k/w)|0
 return x>1&&y>1&&x<w-2&&y<h-2&&bright[k-2]>=cut&&bright[k+2]>=cut&&bright[k-2*w]>=cut&&bright[k+2*w]>=cut
 })
 const shine=inner.reduce((n,k)=>n+bright[k],0)/Math.max(1,inner.length)
 const busy=Math.sqrt(inner.reduce((n,k)=>n+(bright[k]-shine)**2,0)/Math.max(1,inner.length))
 let holes=0,inside=0
 for(let a=-8;a<=8;a++)for(let b=-8;b<=8;b++){
 const u=(a/8*.82+1)/2,v=(b/8*.82+1)/2
 const x=Math.round((quad[0][0]*(1-u)+quad[1][0]*u)*(1-v)+(quad[3][0]*(1-u)+quad[2][0]*u)*v),y=Math.round((quad[0][1]*(1-u)+quad[1][1]*u)*(1-v)+(quad[3][1]*(1-u)+quad[2][1]*u)*v)
 inside++;if(!mark[y*w+x]||bright[y*w+x]<cut)holes++
 }
 if(holes>inside*.12)continue
 good.push({corners,score:busy*.0035+holes/inside*.5+Math.abs(Math.log(fit.focal/focal))*.12+fit.off/long*2+Math.abs(1-fill)*.12-(near?.02:0)-Math.min(.03,area.length/(w*h))})
 }
 }
 good.sort((a,b)=>a.score-b.score)
 return good.map(g=>g.corners)
}
// Outline of a patch reduced to its four corners, clockwise from the top left.
function fourCorners(points){
 const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 const half=list=>{
 const out=[]
 for(const p of list){
 while(out.length>1){
 const [a,b]=[out.at(-2),out.at(-1)]
 if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break
 out.pop()
 }
 out.push(p)
 }
 return out.slice(0,-1)
 }
 let hull=[...half(sorted),...half(sorted.reverse())]
 if(hull.length<4)return null
 while(hull.length>4){
 let k=0,least=Infinity
 hull.forEach((p,i)=>{
 const a=hull.at(i-1),b=hull[(i+1)%hull.length]
 const loss=Math.abs((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))
 if(loss<least){least=loss;k=i}
 })
 hull.splice(k,1)
 }
 const first=hull.map((p,i)=>[p[0]+p[1],i]).sort((a,b)=>a[0]-b[0])[0][1]
 return [0,1,2,3].map(i=>hull[(first+i)%4])
}
// How far off could this be? Nudge the pins the way a finger would and look.
export function giveOrTake(corners,p,q,focal,spread,wobble,pin){
 let seed=5
 const random=()=>(seed=seed*16807%2147483647)/2147483647-.5
 const list=[]
 for(let i=0;i<26;i++){
 const nudge=(v,k)=>[v[0]+random()*k*3.4,v[1]+random()*k*3.4]
 const cam=readSheet(corners.map(c=>nudge(c,wobble)),focal*(1+random()*spread),spread)
 const cm=cam&&span(cam,nudge(p,pin),nudge(q,pin))
 if(Number.isFinite(cm))list.push(cm)
 }
 if(list.length<12)return Infinity
 const mean=list.reduce((a,b)=>a+b,0)/list.length
 return 1.6*Math.sqrt(list.reduce((a,b)=>a+(b-mean)**2,0)/list.length)
}
// The zoom of the photo, if the phone wrote it into the file.
export function zoomFromPhoto(buffer){
 try{
 const v=new DataView(buffer)
 if(v.getUint16(0)!==0xffd8)return null
 let at=2
 while(at<v.byteLength-12){
 const tag=v.getUint16(at),length=v.getUint16(at+2)
 if(tag===0xffe1&&v.getUint32(at+4)===0x45786966){
 const base=at+10,little=v.getUint16(base)===0x4949
 const u16=o=>v.getUint16(base+o,little),u32=o=>v.getUint32(base+o,little)
 const read=(dir,want)=>{
 for(let i=0,n=u16(dir);i<n;i++){
 const e=dir+2+i*12
 if(u16(e)===want)return want===0x8769?u32(e+8):u16(e+8)
 }
 }
 const exif=read(u32(4),0x8769),mm=exif&&read(exif,0xa405)
 return mm>=8&&mm<=400?mm:null
 }
 if((tag&0xff00)!==0xff00)return null
 at+=2+length
 }
 }catch{}
 return null
}
export const focalPixels=(mm,width,height)=>mm/43.27*Math.hypot(width,height)
