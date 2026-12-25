import {design,loosen} from './design.js'
export const catalog={
 gaming:['Gaming desk',155,72,78,'monitor'],crib:['Cot',74,140,94,'bed-double'],pet:['Pet bed',72,54,21,'leaf'],lamp:['Floor lamp',38,38,165,'lamp'],counter:['Kitchen unit',90,61,90,'box'],fridge:['Fridge',75,72,182,'box'],column:['Column',40,40,265,'box'],stairs:['Stairs',95,280,240,'layers'],bunk:['Bunk bed',100,200,178,'bed-double'],
 toilet:['Toilet',42,70,78,'box'],sink:['Sink',62,48,85,'box'],shower:['Shower',90,90,200,'box'],
 bed:['Bed',152,205,108,'bed-double'],desk:['Desk',124,60,76,'monitor'],chair:['Chair',49,51,86,'armchair'],
 table:['Table',130,80,75,'table-2'],sofa:['Sofa',194,88,88,'sofa'],wardrobe:['Wardrobe',118,58,200,'door-closed'],
 drawers:['Chest of drawers',90,48,92,'box'],nightstand:['Nightstand',45,42,52,'lamp'],plant:['Plant',46,46,105,'leaf'],shelf:['Bookcase',85,32,165,'library-big'],custom:['Custom',80,70,90,'box']
}
export const modes=['Layout 1','Layout 2','Layout 3']
export function bounds(item,x,z,r){
 const [w,d]=item.size
 return {id:item.id,x,z,r,w:r%2?d:w,d:r%2?w:d}
}
// Hinged doors on a wardrobe. 0 means sliding doors. Older rooms have no value.
export const doorsOf=(b,room)=>b.doors??room?.items?.find(t=>t.id===b.id)?.doors??2
export const usualDoors=width=>width<=130?2:width<=190?3:4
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
// Reserve the full width of the moving face. Chairs move opposite their
// facing direction. Dimensions and working allowances are in centimetres.
export function workingZone(b,room){
 let kind=b.kind
 if(kind==='custom'){
 const name=room?.items?.find(t=>t.id===b.id)?.name||''
 if(/drawer|dresser/i.test(name))kind='drawers'
 else if(/wardrobe|closet/i.test(name))kind='wardrobe'
 else if(/chair/i.test(name))kind='chair'
 }
 const width=b.r%2?b.d:b.w,depth=b.r%2?b.w:b.d
 let distance,label
 if(kind==='wardrobe'){
 const doors=doorsOf(b,room)
 distance=doors?Math.max(90,Math.ceil(width/doors)+25):60
 label=doors?'Door swing':'Standing room'
 }
 else if(kind==='chair'){distance=Math.max(65,depth+10);label='Chair pull-out'}
 else if(['nightstand','counter','drawers'].includes(kind)){distance=Math.max(60,depth+15);label='Drawer clearance'}
 else return null
 const r=(b.r+(kind==='chair'?2:0))%4
 return {x:b.x+(r===1?b.w:r===3?-distance:0),z:b.z+(r===0?b.d:r===2?-distance:0),
 w:r%2?distance:b.w,d:r%2?b.d:distance,distance,label}
}
function fits(room,b){
 return b.x>=0&&b.z>=0&&b.x+b.w<=room.size[0]&&b.z+b.d<=room.size[1]&&
 (!room.door||!overlaps(b,doorZone(room)))
}
export function conflict(room,b,list){
 if(!fits(room,b))return room.door&&overlaps(b,doorZone(room))?'Keep the shaded door area clear':'Outside the room'
 const zone=workingZone(b,room)
 if(zone&&!fits(room,zone))return zone.label+' needs '+zone.distance+' cm clear of walls and doors'
 for(const t of list){
 if(t.id===b.id)continue
 if(overlaps(t,b))return 'Blocked by another piece'
 const other=workingZone(t,room)
 if(other&&(overlaps(other,b)||(zone&&overlaps(other,zone))))return other.label+' needs '+other.distance+' cm free'
 if(zone&&overlaps(zone,t))return zone.label+' needs '+zone.distance+' cm free'
 }
 return ''
}
export const clear=(room,b,list)=>!conflict(room,b,list)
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
 const reserved=list.map(b=>workingZone(b,room)).filter(Boolean)
 const own=workingZone({id:item.id,kind:item.kind,r,w,d,x:0,z:0},room)
 if(own){
 xs.add(-own.x);xs.add(W-own.x-own.w)
 zs.add(-own.z);zs.add(D-own.z-own.d)
 }
 for(const t of [...list,...reserved,doorZone(room)]){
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
const clock=()=>globalThis.performance?.now()??Date.now()
const solved=new Map()
// The three layout styles are quick guesses. Before telling anyone that a piece
// doesn't fit, try the other styles, then every order and every spot against
// the walls, the door and the other pieces. The answer is remembered, because
// one screen asks for the same room several times.
export function bestLayout(room,ms=420){
 const first=arrange(room,room.mode||0),all=room.items.length
 if(first.length===all)return {list:first,sure:true}
 const key=JSON.stringify([room.size,room.mode,room.door,room.offset,room.right,room.finish,room.pref,room.center,room.items.map(t=>[t.id,t.kind,t.size,t.doors,/drawer|dresser|wardrobe|closet|chair/i.test(t.name||'')&&t.name])])
 const known=solved.get(key)
 if(known&&(known.sure||known.ms>=ms))return known
 let best=first,style
 const better=list=>{if(list.length>best.length)best=list;return best.length===all}
 let sure=false
 if(!([0,1,2].some(mode=>mode!==room.mode&&better(arrange(room,mode))&&(style=mode,true)))){
 const until=clock()+ms,area=t=>t.size[0]*t.size[1]
 sure=true
 let tested=0
 const fill=(left,list)=>{
 if(better(list.slice())||!sure||list.length+left.length<=best.length)return
 const twins=new Set()
 for(const item of left){
 const twin=item.kind+item.size+item.doors
 if(twins.has(twin))continue
 twins.add(twin)
 for(const {b} of options(room,list,item,room.mode||0)){
 if(!(++tested&15)&&clock()>until)sure=false
 if(!sure)return
 list.push(b);fill(left.filter(t=>t!==item),list);list.pop()
 if(best.length===all)return
 }
 }
 }
 fill(room.items.slice().sort((a,b)=>area(b)-area(a)),[])
 if(best.length===all)sure=true
 }else sure=true
 const answer={list:best,sure,ms,...style!=null&&{style}}
 if(solved.size>40)solved.delete(solved.keys().next().value)
 solved.set(key,answer)
 return answer
}
export const complete=(room,ms)=>bestLayout(room,ms).list.length===room.items.length
// Depth of clear floor in front of a piece, up to the first wall or obstacle.
function openDepth(room,b,list){
 const blocks=[...list,...list.map(t=>workingZone(t,room)).filter(Boolean)]
 if(room.door)blocks.push(doorZone(room))
 const [W,D]=room.size
 let depth=[D-b.z-b.d,W-b.x-b.w,b.z,b.x][b.r]
 for(const t of blocks){
 const across=b.r%2?b.z<t.z+t.d&&t.z<b.z+b.d:b.x<t.x+t.w&&t.x<b.x+b.w
 if(!across)continue
 const gap=[t.z-b.z-b.d,t.x-b.x-b.w,b.z-t.z-t.d,b.x-t.x-t.w][b.r]
 if(gap>-1)depth=Math.min(depth,Math.max(0,gap))
 }
 return depth
}
// Where the piece would stand if nothing on it had to open. Used to show the
// problem: the piece in its best spot, and how far its doors get.
export function nearMiss(room,item){
 const plain={...room,items:room.items.map(t=>t.id===item.id?{...t,kind:'custom',name:''}:t)}
 const rest={...room,items:room.items.filter(t=>t.id!==item.id)}
 let best=null,top=-1
 const layouts=[bestLayout(rest).list]
 const [big]=rest.items
 if(rest.items.length===1)for(const {b} of options(rest,[],big,0))layouts.push([b])
 for(const list of layouts){
 if(list.length<rest.items.length)continue
 for(const {b} of options(plain,list,plain.items.find(t=>t.id===item.id),0)){
 const depth=openDepth(room,b,list)
 // Between equal spots, show the one whose front faces you, clear of the window.
 const score=depth+(b.r<2?.5:0)
 if(score>top){top=score;best={list,b:{...b,kind:item.kind,...item.doors!=null&&{doors:item.doors}},depth}}
 }
 }
 return best
}
// One plain sentence on why a piece has no place.
export function whyNot(room,item){
 const [W,D,H]=room.size,[w,d,h]=item.size
 if(h>H)return {why:'height',over:h-H}
 if((w>W||d>D)&&(d>W||w>D))return {why:'long'}
 const zone=workingZone({...bounds(item,0,0,0),kind:item.kind,doors:item.doors},room)
 const swap=change=>({...room,items:room.items.map(t=>t.id===item.id?{...t,...change}:t)})
 if(zone&&complete(swap({kind:'custom',name:''}),160)){
 const near=nearMiss(room,item)
 return {why:'opening',need:zone.distance,label:zone.label,near,have:near?Math.floor(near.depth):0}
 }
 if(room.door&&complete({...room,door:0},160))return {why:'door'}
 return {why:'floor'}
}
// The widest version of the same piece that does fit, in 5 cm steps.
export function widestFit(room,item){
 const [w,d,h]=item.size,least=Math.max(40,Math.ceil(w*.4/5)*5)
 const works=x=>complete({...room,items:room.items.map(t=>t.id===item.id?{...t,size:[x,d,h],...t.kind==='wardrobe'&&t.doors!==0&&t.doors!=null&&{doors:Math.min(t.doors,usualDoors(x))}}:t)},120)
 let lo=least,hi=Math.floor((w-1)/5)*5
 if(hi<least||!works(lo))return null
 while(lo<hi){
 const mid=Math.ceil((lo+hi)/10)*5
 if(works(mid))lo=mid;else hi=mid-5
 }
 return lo
}
// Repair pre-buffer layouts without changing unrelated positions or deleting
// furniture. An item with no legal position remains in the unplaced list.
export function placements(room){
 const list=room.manual
 if(!list){
 const best=bestLayout(room)
 const good=best.list.length===room.items.length&&design(room)
 if(good)return good
 const tight=loosen(room,best.list)
 // The piece you came to check should never have its back to you.
 const asked=room.ask!=null&&room.mode&&tight.find(b=>b.id===room.ask)
 return asked&&asked.r>1&&room.items.find(t=>t.id===room.ask).size[2]>112?placements({...room,mode:0}):tight
 }
 const zone=doorZone(room)
 const affected=list.filter(b=>!clear(room,b,list))
 if(!affected.length)return list
 const fixed=list.filter(b=>!affected.includes(b))
 // Preserve non-moving pieces and keep as many original positions as possible.
 affected.sort((a,b)=>Number(!!workingZone(a,room))-Number(!!workingZone(b,room)))
 for(const b of affected){
 if(clear(room,b,fixed)){fixed.push(b);continue}
 const item=room.items.find(t=>t.id===b.id)
 if(!item)continue
 const candidates=options(room,fixed,item,room.mode).map(o=>o.b)
 for(let r=0;r<4;r++){const q={...b,...bounds(item,b.x,b.z,r)};if(clear(room,q,fixed))candidates.push(q)}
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
 return a.x<0||a.z<0||a.x+w>room.size[0]||a.z+d>room.size[1]||list.some(t=>t.id!==b.id&&!(b.kind==='desk'&&t.kind==='chair')&&!(b.kind==='sofa'&&t.kind==='table')&&overlaps(a,t))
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
