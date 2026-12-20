export const catalog={
 gaming:['Gaming desk',155,72,78,'monitor'],crib:['Cot',74,140,94,'bed-double'],pet:['Pet bed',72,54,21,'leaf'],lamp:['Floor lamp',38,38,165,'lamp'],counter:['Kitchen unit',90,61,90,'box'],fridge:['Fridge',75,72,182,'box'],column:['Column',40,40,265,'box'],stairs:['Stairs',95,280,240,'layers'],bunk:['Bunk bed',100,200,178,'bed-double'],
 toilet:['Toilet',42,70,78,'box'],sink:['Sink',62,48,85,'box'],shower:['Shower',90,90,200,'box'],
 bed:['Bed',152,205,108,'bed-double'],desk:['Desk',124,60,76,'monitor'],chair:['Chair',49,51,86,'armchair'],
 table:['Table',130,80,75,'table-2'],sofa:['Sofa',194,88,88,'sofa'],wardrobe:['Wardrobe',118,58,200,'door-closed'],
 nightstand:['Nightstand',45,42,52,'lamp'],plant:['Plant',46,46,105,'leaf'],shelf:['Bookcase',85,32,165,'library-big'],custom:['Custom',80,70,90,'box']
}
export const modes=['Open floor','Window desk','Bed access']
export function bounds(item,x,z,r){
 const [w,d]=item.size
 return {id:item.id,x,z,r,w:r%2?d:w,d:r%2?w:d}
}
export function entrance(room){
 const [w,d]=room.size,a=room.door
 const depth=room.finish===3?Math.min(10,a):a
 return {x:Math.min(w-a,room.offset??(room.right?w-a:0)),z:d-depth,w:a,d:depth,id:-1}
}
// The door model uses the exact opening. Furniture also needs space for
// the jamb, projecting handles and the thickness of the moving leaf.
export const swingMargin=15
export function doorZone(room){
 const e=entrance(room)
 if(!room.door)return e
 const slide=room.finish===3
 const side=slide?10:swingMargin
 const x=Math.max(0,e.x-side),z=Math.max(0,e.z-(slide?0:swingMargin))
 return {x,z,w:Math.min(room.size[0],e.x+e.w+side)-x,d:room.size[1]-z,id:-1}
}
export function overlaps(a,b){
 return a.x<b.x+b.w&&b.x<a.x+a.w&&a.z<b.z+b.d&&b.z<a.z+a.d
}
export function clear(room,b,list){
 return b.x>=0&&b.z>=0&&b.x+b.w<=room.size[0]&&b.z+b.d<=room.size[1]&&
 (!room.door||!overlaps(b,doorZone(room)))&&!list.some(t=>t.id!==b.id&&overlaps(t,b))
}
// Furniture faces +z, +x, -z or -x. Keep the working edge of a desk accessible.
function target(b,n,dist){
 return [b.x+b.w/2+[0,1,0,-1][n]*(b.w/2+dist),b.z+b.d/2+[1,0,-1,0][n]*(b.d/2+dist)]
}
function options(room,list,item,mode){
 const [W,D,H]=room.size
 if(item.size[2]>H)return []
 const out=[],work=list.find(t=>['desk','table','gaming'].includes(t.kind))
 for(let r=0;r<4;r++){
 const {w,d}=bounds(item,0,0,r)
 if(w>W||d>D)continue
 const xs=new Set([0,W-w,Math.floor((W-w)/2)]),zs=new Set([0,D-d,Math.floor((D-d)/2)])
 for(const t of [...list,doorZone(room)]){
 xs.add(t.x-w);xs.add(t.x+t.w)
 zs.add(t.z-d);zs.add(t.z+t.d)
 }
 if((mode===1||room.pref===3)&&['desk','gaming'].includes(item.kind))xs.add(Math.round(W*(room.center??74)/100-w/2))
 const seat=item.kind==='chair'&&work?target(work,work.r,(work.r%2?w:d)/2+6):null
 if(seat){xs.add(Math.round(seat[0]-w/2));zs.add(Math.round(seat[1]-d/2))}
 for(const x of xs)for(const z of zs){
 const b={x,z,r,w,d,id:item.id,kind:item.kind}
 if(!clear(room,b,list))continue
 const back=[z,x,D-z-d,W-x-w][r],front=[D-z-d,W-x-w,z,x][r]
 const side=r%2?Math.min(z,D-z-d):Math.min(x,W-x-w)
 const cx=x+w/2,cz=z+d/2
 let score=(back===0?90:0)+Math.min(60,front)*.5+Math.hypot(cx-W/2,cz-D/2)*.12
 if(mode===0)score+=(side===0?50:0)+(r===0?12:0)
 if(mode===1&&['desk','gaming'].includes(item.kind))score-=Math.hypot(cx-W*(room.center??74)/100,z)*3+(r===0?0:300)
 if(mode===1&&item.kind==='bed')score+=r===1?60:0
 if(mode===2&&item.kind==='bed')score+=Math.min(75,side)*3+(r===0?50:0)
 if(room.pref===1)score+=side===0?120:0
 if(room.pref===2&&['desk','gaming'].includes(item.kind))score+=(r===1?300:0)+Math.min(120,z)
 if(room.pref===3&&['desk','gaming'].includes(item.kind))score-=3*Math.hypot(cx-W*(room.center??74)/100,z)
 if(room.pref===4&&item.kind==='bed')score-=4*Math.hypot(cx-W/2,z)
 if(item.kind==='nightstand'){
 const bed=list.find(t=>t.kind==='bed')
 if(bed){const [a,c]=target(bed,(bed.r+2)%4,-20);score-=Math.hypot(cx-a,cz-c)*1.5+(bed.r===r?0:40)}
 }
 if(seat)score=500-Math.hypot(cx-seat[0],cz-seat[1])*3-(r===(work.r+2)%4?0:120)
 out.push({b,score})
 }
 }
 return out.sort((a,b)=>b.score-a.score)
}
export function arrange(room,mode){
 const area=t=>t.size[0]*t.size[1]
 let best=[],bestScore=-Infinity
 for(let pass=0;pass<3;pass++){
 const priority=t=>area(t)+(pass!==1&&mode===1&&t.kind==='desk'?1e7:0)+(pass===2&&t.kind==='chair'?6000:0)
 const list=[]
 let score=0
 for(const item of [...room.items].sort((a,b)=>priority(b)-priority(a))){
 const pick=options(room,list,item,mode)[0]
 if(pick){list.push(pick.b);score+=pick.score}
 }
 if(list.length>best.length||list.length===best.length&&score>bestScore){best=list;bestScore=score}
 if(list.length===room.items.length)break
 }
 return best
}
// Repair pre-buffer layouts without changing unrelated positions or deleting
// furniture. An item with no legal position remains in the unplaced list.
export function placements(room){
 const list=room.manual
 if(!list)return arrange(room,room.mode)
 if(!room.door)return list
 const zone=doorZone(room)
 const affected=list.filter(b=>overlaps(b,zone))
 if(!affected.length)return list
 const fixed=list.filter(b=>!overlaps(b,zone))
 for(const b of affected){
 const item=room.items.find(t=>t.id===b.id)
 if(!item)continue
 const candidates=options(room,fixed,item,room.mode).map(o=>o.b)
 for(const [x,z] of [[b.x,zone.z-b.d],[zone.x-b.w,b.z],[zone.x+zone.w,b.z]]){
 const moved={...b,x,z}
 if(clear(room,moved,fixed))candidates.push(moved)
 }
 const cost=q=>Math.hypot(q.x-b.x,q.z-b.z)+(q.r===b.r?0:100)
 const best=candidates.sort((a,c)=>cost(a)-cost(c))[0]
 if(best)fixed.push(best)
 }
 return fixed
}
export function access(room,list){
 return list.filter(b=>{
 if(!['bed','wardrobe','desk','sofa'].includes(b.kind))return false
 const sides=b.kind==='bed'?[(b.r+1)%4,(b.r+3)%4]:[b.r]
 return sides.some(r=>{
 let [cx,cz]=target(b,r,25)
 const edge=b.kind==='bed'?.56:1
 const w=r%2?50:b.w*edge,d=r%2?b.d*edge:50
 const a={x:cx-w/2,z:cz-d/2,w,d}
 return a.x<0||a.z<0||a.x+w>room.size[0]||a.z+d>room.size[1]||list.some(t=>t.id!==b.id&&!(b.kind==='desk'&&t.kind==='chair')&&overlaps(a,t))
 })
 })
}

// Largest sampled clearance circle. Radius is measured to the nearest
// wall or rectangular obstacle. The centre steps are 5 cm apart.
export function turningSpace(room,list){
 const [W,D]=room.size
 const blocked=[...list,doorZone(room)]
 let best={x:0,z:0,r:0}
 for(let x=5;x<W;x+=5)for(let z=5;z<D;z+=5){
 let radius=Math.min(x,z,W-x,D-z)
 if(radius<=best.r)continue
 for(const b of blocked){
 const dx=Math.max(0,b.x-x,x-b.x-b.w),dz=Math.max(0,b.z-z,z-b.z-b.d)
 radius=Math.min(radius,Math.hypot(dx,dz))
 if(radius<=best.r)break
 }
 if(radius>best.r)best={x,z,r:radius}
 }
 return best
}
