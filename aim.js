// Finds the real spot under the dot. Flat-surface hits alone are not enough: on
// a thin edge the ray slips past and lands on something metres behind. So every
// hit is checked against the camera's depth reading, and readings are steadied
// over a few frames, the way a hand-held tape needs.
const median=a=>{const s=a.slice().sort((x,y)=>x-y);return s[s.length>>1]}
export const between=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)

// The middle of the view: where it starts, where it points, where it is drawn.
export function sight(view){
 const m=view?.transform?.matrix,p=view?.projectionMatrix
 if(!m||m.length<16||!p)return null
 const l=Math.hypot(m[8],m[9],m[10])
 if(!(l>0))return null
 return {o:{x:m[12],y:m[13],z:m[14]},d:{x:-m[8]/l,y:-m[9]/l,z:-m[10]/l},u:(1-p[8])/2,v:(1+p[9])/2}
}
export const along=({o,d},r)=>({x:o.x+d.x*r,y:o.y+d.y*r,z:o.z+d.z*r})

// One distance from a small patch of depth. On an edge the patch sees the thing
// and what is behind it. Take the thing.
export function depthAt(read,u,v){
 const near=[]
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
 let z=0
 try{z=read(Math.min(.995,Math.max(.005,u+i*.013)),Math.min(.995,Math.max(.005,v+j*.008)))}catch{}
 if(z>.12&&z<8)near.push(z)
 }
 if(near.length<7)return null
 near.sort((a,b)=>a-b)
 const front=near[Math.floor(near.length*.12)],same=near.filter(z=>z<front*1.09)
 return same.length>=near.length*.24?median(same):median(near)
}
// Pick a distance from surface hits, depth and the surface you started on.
export function chooseRange(hits,depth,expected){
 const good=hits.filter(r=>r>.08&&r<15)
 if(depth){
 const close=good.filter(r=>Math.abs(r-depth)<Math.max(.05,depth*.07)).sort((a,b)=>Math.abs(a-depth)-Math.abs(b-depth))[0]
 // A flat surface that agrees with the depth is the steadier of the two.
 return close??depth
 }
 const first=good[0]
 if(expected&&(!first||first>expected*1.25))return expected
 return first??null
}
export function makeAim(){
 const ranges=[],spots=[]
 let plane=null
 return {
 // The surface the first point sits on, for phones without depth.
 hold(point,normal){plane=point&&normal?{point,normal}:null},
 clear(){ranges.length=spots.length=0},
 update(now,ray,hits,read){
 const depth=read?depthAt(read,ray.u,ray.v):null
 let expected=null
 if(plane){
 const {point:q,normal:n}=plane,facing=ray.d.x*n.x+ray.d.y*n.y+ray.d.z*n.z
 if(Math.abs(facing)>.18){
 const r=((q.x-ray.o.x)*n.x+(q.y-ray.o.y)*n.y+(q.z-ray.o.z)*n.z)/facing
 if(r>.12&&r<7)expected=r
 }
 }
 const r=chooseRange(hits,depth,expected)
 while(ranges.length&&now-ranges[0].t>320)ranges.shift()
 while(spots.length&&now-spots[0].t>700)spots.shift()
 if(r!=null)ranges.push({t:now,r})
 if(!ranges.length)return null
 const point=along(ray,median(ranges.map(q=>q.r)))
 spots.push({t:now,point})
 return point
 },
 get depth(){return ranges.length},
 // Has the dot stayed on one spot for the last quarter second?
 steady(now){
 const last=spots.filter(s=>now-s.t<=260)
 if(last.length<4)return false
 const mid=middle(last),far=ranges.length?median(ranges.map(q=>q.r)):1
 return last.every(s=>between(s.point,mid)<Math.max(.008,far*.014))
 },
 // Tapping shakes the phone, so use where the dot was just before the tap.
 pick(now){
 const before=spots.filter(s=>now-s.t>=50&&now-s.t<=330)
 return before.length>=3?middle(before):spots.at(-1)?.point||null
 }
 }
}
const middle=list=>({x:median(list.map(s=>s.point.x)),y:median(list.map(s=>s.point.y)),z:median(list.map(s=>s.point.z))})
// Ask for depth and anchors. Phones without them still get the plain version.
export async function openCamera(root){
 const wish={requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root}}
 try{return await navigator.xr.requestSession('immersive-ar',{...wish,optionalFeatures:['depth-sensing','anchors'],depthSensing:{usagePreference:['cpu-optimized'],dataFormatPreference:['luminance-alpha','float32']}})}
 catch(e){
 if(e.name==='NotAllowedError'||e.name==='SecurityError')throw e
 return navigator.xr.requestSession('immersive-ar',wish)
 }
}
export async function hitSource(session,space){
 try{return await session.requestHitTestSource({space,entityTypes:['plane','point']})}catch{return session.requestHitTestSource({space})}
}
export function depthReader(frame,view){
 try{
 const info=frame.getDepthInformation?.(view)
 return info?.getDepthInMeters?(u,v)=>info.getDepthInMeters(u,v):null
 }catch{return null}
}
