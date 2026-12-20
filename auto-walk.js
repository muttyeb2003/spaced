// Cache each leg until the next landing, so rounding onto the routing grid
// cannot pull a slow walker back to the previous waypoint every frame.
export function autoWalk(actor){
 let enabled=false,route,points,index,level
 function reset(){points=null}
 function set(value){enabled=value;reset()}
 function receive(next,reason){
 route=next
 if(reason==='select')reset()
 else if(!route)set(false)
 }
 function advance(x,z,budget,waitForDoor){
 if(!enabled||!route)return null
 if(!points||level!==actor.floor){
 points=route.points;level=actor.floor;index=1
 }
 let yaw
 while(index<points.length&&budget>.0001){
 const [tx,tz]=points[index],dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz)
 if(d<.001){index++;continue}
 if(waitForDoor?.(x,z,tx,tz))return {x,z,yaw:Math.atan2(-dx,-dz),waiting:true}
 const step=Math.min(d,3,budget)
 const a=x+dx*step/d,b=z+dz*step/d
 if(!actor.move(a,b)){set(false);return {x,z,blocked:true}}
 if(d>4||yaw==null)yaw=Math.atan2(-dx,-dz)
 x=a;z=b;budget-=step
 if(actor.floor!==level){reset();break}
 }
 // Look a little ahead around bends while keeping feet on the exact path.
 if(points&&index<points.length){
 let a=x,b=z,remaining=55
 for(let j=index;j<points.length&&remaining>0;j++){
 const dx=points[j][0]-a,dz=points[j][1]-b,d=Math.hypot(dx,dz)
 if(!d)continue
 const fraction=Math.min(1,remaining/d)
 a+=dx*fraction;b+=dz*fraction;remaining-=d
 }
 if(Math.hypot(a-x,b-z)>2)yaw=Math.atan2(x-a,z-b)
 }
 if(points&&index===points.length)set(false)
 return {x,z,yaw}
 }
 return {set,receive,advance,get enabled(){return enabled},get ready(){return !!route}}
}
