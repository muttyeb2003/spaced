// Reverse flood from the destination once. Following the arrows from a new
// position also handles missed turns without running another search per frame.
export function directions(maps,ramps,level,goal){
 const step=5
 const rooms=maps.flatMap(m=>m.rooms)
 const cols=3+Math.ceil(Math.max(...rooms.map(r=>r.x+r.size[0]))/step)
 const rows=3+Math.ceil(Math.max(...rooms.map(r=>r.z+r.size[1]))/step)
 const area=cols*rows
 const next=new Int32Array(area*maps.length).fill(-2)
 const queue=new Int32Array(next.length)
 const id=(i,x,z)=>i*area+(z+1)*cols+x+1
 const point=n=>[(n%cols-1)*step,(Math.floor(n%area/cols)-1)*step]
 function paint(i,b,pad,value){
 const a=Math.max(0,Math.floor((b.x-pad)/step)+1)
 const end=Math.min(cols-2,Math.ceil((b.x+b.w+pad)/step))
 const first=Math.max(0,Math.floor((b.z-pad)/step)+1)
 const last=Math.min(rows-2,Math.ceil((b.z+b.d+pad)/step))
 for(let z=first;z<last;z++)next.fill(value,id(i,a,z),id(i,end,z))
 }
 maps.forEach((m,i)=>{
 for(const r of m.rooms)paint(i,{...r,w:r.size[0],d:r.size[1]},.01,-1)
 for(const b of m.blocks)paint(i,b,14,-2)
 })
 const links=new Map(),ends=new Map(),stairs=new Map()
 for(const r of ramps){
 const {b,i,start,len,axis,dir}=r
 paint(i,b,0,-2);paint(i+1,b,0,-2)
 const pair=[0,1].map(k=>{
 const edge=(start+dir*k*len)/step
 const along=dir*(k?1:-1)>0?Math.ceil(edge):Math.floor(edge)
 return id(i+k,axis==='x'?along:Math.round((b.x+b.w/2)/step),axis==='z'?along:Math.round((b.z+b.d/2)/step))
 })
 if(pair.some(n=>next[n]!==-1))continue
 ends.set(r,pair)
 for(const n of pair)stairs.set(n,r)
 links.set(pair[0],pair[1]);links.set(pair[1],pair[0])
 }
 let head=0,tail=0
 function visit(n,from){
 if(next[n]!==-1)return
 next[n]=from;queue[tail++]=n
 }
 for(let z=Math.ceil((goal.z+15)/step);z*step<=goal.z+goal.size[1]-15;z++){
 for(let x=Math.ceil((goal.x+15)/step);x*step<=goal.x+goal.size[0]-15;x++){
 const n=id(level,x,z)
 visit(n,n)
 }
 }
 while(head<tail){
 const n=queue[head++]
 visit(n-1,n);visit(n+1,n);visit(n-cols,n);visit(n+cols,n)
 if(links.has(n))visit(links.get(n),n)
 }
 return (i,x,z,ramp)=>{
 const points=[[x,z]]
 let n
 if(ramp){
 const pair=ends.get(ramp)
 if(!pair)return null
 const k=i-ramp.i
 n=pair[k]
 if(next[n]<0)return null
 if(next[n]===pair[1-k])return {points:[...points,point(pair[1-k])],to:ramp.i+1-k}
 points.push(point(n))
 }else{
 let best=Infinity
 for(let a=Math.floor(x/step);a<=Math.ceil(x/step);a++)for(let b=Math.floor(z/step);b<=Math.ceil(z/step);b++){
 const t=id(i,a,b),dist=(x-a*step)**2+(z-b*step)**2
 if(next[t]>=0&&dist<best){n=t;best=dist}
 }
 if(n==null)return null
 }
 let delta
 while(n!==next[n]){
 const t=next[n],to=Math.floor(t/area)
 if(t-n!==delta)points.push(point(n))
 if(to!==i)return {points:[...points,point(t)],to,stairs:stairs.get(n)}
 delta=t-n;n=t
 }
 points.push(point(n))
 return {points,to:i}
 }
}
