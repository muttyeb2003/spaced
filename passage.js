// Inter-room pocket doors live in the wall plane. Routes can cross a closed
// door, but the walker must wait for it to open before entering the gap.
export function passage(g,level){
 const along=(x,z)=>g.axis?x:z
 const across=(x,z)=>(g.axis?z:x)-g.at
 const spans=(x,z,p)=>along(x,z)>=g.lo-p&&along(x,z)<=g.hi+p
 const occupied=(x,z)=>spans(x,z,14)&&Math.abs(across(x,z))<14
 let value=0,goal=0,from=0,start=0,duration=0
 function tick(now){
 if(value===goal)return false
 const t=duration?Math.min(1,Math.max(0,(now-start)/duration)):1
 value=t===1?goal:from+(goal-from)*t*t*(3-2*t)
 return true
 }
 function set(open,now,reduced){
 if(goal===Number(open))return
 from=value;goal=Number(open);start=now
 duration=reduced?0:Math.max(140,580*Math.abs(goal-from))
 }
 function approach(x,z,tx,tz,now,reduced){
 const a=across(x,z),b=across(tx,tz)
 if(Math.abs(a)>105||a===b||a*b>0)return false
 const t=a/(a-b)
 if(!spans(x+(tx-x)*t,z+(tz-z)*t,0))return false
 set(true,now,reduced)
 return value<1&&Math.abs(a)<35
 }
 return {g,level,tick,set,approach,occupied,
 get value(){return value},get open(){return !!goal},
 blocks:(x,z)=>(goal===0||value<1)&&occupied(x,z),
 distance:(x,z)=>Math.hypot(across(x,z),Math.max(0,g.lo-along(x,z),along(x,z)-g.hi)),
 facing:(x,z,yaw)=>spans(x,z,24)&&across(x,z)*(g.axis?Math.cos(yaw):Math.sin(yaw))>0}
}

// Clip each moving board to the jambs, keeping it inside the wall even when
// there is a corner or another opening right next to the frame.
export function buildPanels(door,base,parts,pick,box){
 const {g}=door,half=g.width/2
 const boards=[]
 function board(side,left,right,y,h,depth,color){
 const index=parts.length
 box(0,base+y,0,1,h,1,color)
 pick[index]={door}
 boards.push({index,side,left,right,y:base+y,h,depth})
 }
 for(const side of [-1,1]){
 board(side,-.06,half,108,216,3.4,'#956342')
 for(let j=0;j<4;j++){
 const lo=half*j/4
 board(side,lo+.45,lo+half/4-.35,108,214,3.7,j%2?'#bd865c':'#c58e63')
 }
 for(const y of [10,205])board(side,.4,half,y,8,4,'#a9714c')
 board(side,.1,2.5,108,215,4.1,'#805334')
 if(half>=25){
 board(side,5,half-5,159,68,3.9,'#714b34')
 board(side,6,half-6,159,66,4.1,'#edc18d')
 board(side,6.6,half-6.6,159,64.8,4.2,'#90afaa')
 for(let j=9;j<half-7;j+=3)board(side,j,j+.48,159,64.7,4.3,'#b0c9bf')
 }
 board(side,6,10,106,31,4.5,'#273e39')
 board(side,7,9,106,24,4.9,'#ebc47f')
 }
 door.paint=mesh=>{
 for(const p of boards){
 const offset=door.value*(half-2)
 const a=Math.min(half,p.left+offset),b=Math.min(half,p.right+offset)
 const mid=g.lo+half+p.side*(a+b)/2
 const m=parts[p.index][0]
 const length=Math.max(.001,b-a)
 m.makeScale(g.axis?length:p.depth,p.h,g.axis?p.depth:length)
 m.setPosition(g.axis?mid:g.at,p.y,g.axis?g.at:mid)
 if(mesh)mesh.setMatrixAt(p.index,m)
 }
 if(mesh)mesh.instanceMatrix.needsUpdate=true
 }
 door.paint()
}
