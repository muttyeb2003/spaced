import {arrange} from './layout.js'
export const footprint=r=>({x:r.x,z:r.z,w:r.size[0],d:r.size[1]})
export const placed=r=>r.manual||arrange(r,r.mode)
export function walls(home){
 const rooms=home.rooms.map(footprint),segments=[],doors=[]
 const edges=rooms.flatMap((r,i)=>[0,1].flatMap(axis=>[0,1].map(side=>{
 const a=axis?r.x:r.z,b=axis?r.z:r.x
 return {i,axis,side,at:b+side*(axis?r.d:r.w),lo:a,hi:a+(axis?r.w:r.d),gaps:[]}
 })))
 for(const a of edges)for(const b of edges){
 if(a.i>=b.i||a.axis!==b.axis||a.at!==b.at||a.side===b.side)continue
 const lo=Math.max(a.lo,b.lo),hi=Math.min(a.hi,b.hi)
 if(hi-lo<50)continue
 const key=[home.rooms[a.i].uid,home.rooms[b.i].uid].join('-')
 const cfg=home.doors[key]||{width:Math.min(100,hi-lo),offset:50}
 const width=Math.min(hi-lo,cfg.width),start=lo+Math.round((hi-lo-width)*cfg.offset/100)
 const gap={key,a:a.i,b:b.i,axis:a.axis,at:a.at,lo:start,hi:start+width,width,offset:cfg.offset,max:hi-lo}
 doors.push(gap);a.gaps.push(gap);b.gaps.push(gap)
 }
 for(const e of edges){
 let from=e.lo
 function add(to){
 if(to>from)segments.push(e.axis?{x:from,z:e.at,w:to-from,d:0}:{x:e.at,z:from,w:0,d:to-from})
 }
 for(const g of e.gaps.sort((a,b)=>a.lo-b.lo)){add(g.lo);from=g.hi}
 add(e.hi)
 }
 return {segments,doors}
}
// Search on a 5 cm lattice. Inflate every wall segment and piece by half the
// selected width. Only cardinal steps are allowed, so corners cannot be cut.
export function route(home){
 const all=home.rooms.flatMap((r,i)=>placed(r).map(b=>({...b,x:b.x+r.x,z:b.z+r.z,i})))
 const bed=all.find(b=>b.kind==='bed'&&home.rooms[b.i].uid===home.start)||all.find(b=>b.kind==='bed')
 const baths=home.rooms.filter(r=>r.use==='Bathroom')
 if(!bed||!baths.length)return {message:'Add a bed and a bathroom to check a route.'}
 const step=5,h=home.width/2
 const cols=Math.ceil(Math.max(...home.rooms.map(r=>r.x+r.size[0]))/step)+1
 const rows=Math.ceil(Math.max(...home.rooms.map(r=>r.z+r.size[1]))/step)+1
 const seen=new Int32Array(cols*rows).fill(-1),queue=new Int32Array(seen.length)
 const obstacles=[...all,...walls(home).segments]
 for(const b of obstacles){
 const left=Math.max(0,Math.floor((b.x-h)/step)+1),right=Math.min(cols,Math.ceil((b.x+b.w+h)/step))
 const first=Math.max(0,Math.floor((b.z-h)/step)+1),last=Math.min(rows,Math.ceil((b.z+b.d+h)/step))
 for(let j=first;j<last;j++)seen.fill(-2,j*cols+left,j*cols+right)
 }
 let head=0,tail=0
 const pos=i=>[i%cols*step,Math.floor(i/cols)*step]
 const side=home.side||'either'
 for(let i=0;i<seen.length;i++){
 if(seen[i]!==-1)continue
 const [x,z]=pos(i),r=home.rooms[bed.i]
 if(x<r.x+h||x>r.x+r.size[0]-h||z<r.z+h||z>r.z+r.size[1]-h)continue
 const [across,along,w,d]=bed.r%2?[z-bed.z,x-bed.x,bed.d,bed.w]:[x-bed.x,z-bed.z,bed.w,bed.d]
 if(along<d*.22||along>d*.78)continue
 if((side!=='high'&&across<=-h&&across>-h-step)||(side!=='low'&&across>=w+h&&across<w+h+step)){
 seen[i]=i;queue[tail++]=i
 }
 }
 if(!tail)return {message:'No clear starting space at the selected bedside.'}
 while(head<tail){
 const id=queue[head++],[x,z]=pos(id)
 if(baths.some(r=>x>=r.x+h&&x<=r.x+r.size[0]-h&&z>=r.z+h&&z<=r.z+r.size[1]-h)){
 const points=[]
 for(let i=id;;i=seen[i]){points.push(pos(i));if(i===seen[i])break}
 return {points:points.reverse(),length:(points.length-1)*step}
 }
 for(const next of [id+cols,id-cols,id+1,id-1]){
 if(seen[next]!==-1||Math.abs(next%cols-id%cols)>1)continue
 seen[next]=id;queue[tail++]=next
 }
 }
 return {message:'No route found. Check door widths, walls and furniture.'}
}
export function improve(home){
 const initial=route(home)
 let best=initial.length??Infinity,win=null
 for(let i=0;i<home.rooms.length;i++){
 const r=home.rooms[i]
 if(!r.items.length)continue
 for(const mode of [0,1,2]){
 const alt={...r,manual:null,mode}
 if(placed(alt).length!==r.items.length)continue
 const rooms=home.rooms.slice();rooms[i]=alt
 const path=route({...home,rooms})
 if(path.length<best){best=path.length;win=rooms}
 }
 }
 return win
}
