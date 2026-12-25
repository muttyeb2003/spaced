import {catalog,bounds,conflict,overlaps,doorZone,entrance,workingZone,access,turningSpace} from './layout.js'

// Arranges a room the way a designer would. Pieces that belong together are
// placed together (bed and nightstands, desk and chair, sofa and coffee table,
// table and chairs, a run of kitchen units). Each group tries every sensible
// spot, and the best few part-finished rooms are carried on to the next group.
// Distances in centimetres: 42 from sofa to coffee table, 60 to walk through.
const F=[[0,1],[1,0],[0,-1],[-1,0]],L=[[1,0],[0,-1],[-1,0],[0,1]]
export const tall=t=>(t.size?t.size[2]:t.h)>112
const small=k=>['plant','lamp','pet','nightstand','chair'].includes(k)
const kindOf=t=>{
 if(t.kind!=='custom')return t.kind
 const n=(t.name||'').toLowerCase()
 return /wardrobe|closet/.test(n)?'wardrobe':/shelf|bookcase/.test(n)?'shelf':/drawer|dresser/.test(n)?'drawers':'custom'
}
const reachGap=42
export const apart=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.z-b.z-b.d,b.z-a.z-a.d))

// Each unit is a list of variants. A part sits u sideways and v forward of the
// middle of the unit's back edge, turned r quarter turns from the unit.
function units(items){
 const left=items.slice(),take=(...kinds)=>{
 const i=left.findIndex(t=>kinds.includes(kindOf(t)))
 return i<0?null:left.splice(i,1)[0]
 }
 const out=[]
 const whole=(t,u=0,v=t.size[1]/2,r=0)=>({t,u,v,r})
 // Kitchen units stand in one run, with the fridge at an end.
 const run=left.filter(t=>['counter','fridge'].includes(t.kind)||t.kind==='sink'&&items.some(q=>q.kind==='counter'))
 if(run.length>1){
 run.forEach(t=>left.splice(left.indexOf(t),1))
 const line=order=>{
 const width=order.reduce((s,t)=>s+t.size[0]+1,-1)
 let u=-width/2
 return order.map(t=>{const p=whole(t,u+t.size[0]/2);u+=t.size[0]+1;return p})
 }
 const cold=run.filter(t=>t.kind==='fridge'),rest=run.filter(t=>t.kind!=='fridge')
 out.push({name:'run',variants:[line([...cold,...rest]),line([...rest,...cold])],back:3})
 }
 for(let bed;bed=take('bed');){
 const [w]=bed.size,stands=[take('nightstand'),take('nightstand')].filter(Boolean)
 const at=(n,s)=>whole(n,s*(w/2+7+n.size[0]/2))
 out.push({name:'bed',variants:stands.length===2?[[whole(bed),at(stands[0],-1),at(stands[1],1)]]:stands.length?[[whole(bed),at(stands[0],1)],[whole(bed),at(stands[0],-1)]]:[[whole(bed)]],back:3})
 }
 for(let desk;desk=take('desk','gaming');){
 const chair=take('chair')
 out.push({name:'desk',variants:[[whole(desk),...chair?[whole(chair,0,desk.size[1]+5+chair.size[1]/2,2)]:[]]],back:3})
 }
 const sofa=take('sofa')
 if(sofa){
 const table=take('table'),more=take('sofa'),seats=[take('chair'),take('chair')].filter(Boolean),d=sofa.size[1]
 const base=[whole(sofa)]
 let variants=[base]
 if(table){
 const [tw,td]=table.size,v=d+reachGap+td/2
 base.push(whole(table,0,v))
 if(more){
 // Two sofas make a corner with a gap between the arms, or face each other.
 const mw=more.size[0],md=more.size[1],out=Math.max(tw/2+reachGap,sofa.size[0]/2+14)+md/2,near=tw/2+reachGap+md/2
 variants=[1,-1].flatMap(s=>[[...base,whole(more,s*out,Math.max(v,mw/2),s>0?3:1)],[...base,whole(more,s*near,Math.max(v,d+14+mw/2),s>0?3:1)]])
 variants.push([...base,whole(more,0,v+td/2+reachGap+md/2,2)])
 }
 if(seats.length){
 const far=v+td/2+reachGap+8+seats[0].size[1]/2,side=tw/2+reachGap+seats[0].size[1]/2
 variants=variants.flatMap(q=>{
 const one=s=>seats.length===1?[[0,far,2],[side,v,3],[-side,v,1]].map(p=>[...s,whole(seats[0],...p)]):
 [[[-42,far,2],[42,far,2]],[[side,v,3],[-side,v,1]]].map(ps=>[...s,...ps.map((p,i)=>whole(seats[i],...p))])
 return one(q)
 })
 }
 }else{
 if(more)left.push(more)
 left.push(...seats)
 }
 out.push({name:'lounge',variants,back:6,float:!!table})
 }
 for(let table;table=take('table');){
 const [w,d]=table.size,seats=[]
 while(seats.length<8){const c=take('chair');if(!c)break;seats.push(c)}
 const variants=[]
 if(!seats.length)variants.push([whole(table)])
 else{
 // Pairs face each other along the sides. A long table also seats its ends.
 const ends=seats.length>4&&seats.length%2===0&&w<seats.length*30?2:0,per=Math.ceil((seats.length-ends)/2)
 const place=(near)=>{
 const parts=[whole(table)]
 seats.forEach((c,i)=>{
 const [cw,cd]=c.size
 if(i>=seats.length-ends)return parts.push(whole(c,(i%2?1:-1)*(w/2+5+cd/2),d/2,i%2?3:1))
 const row=i%2?1:-1,n=Math.floor(i/2),count=row<0?per:seats.length-ends-per
 parts.push(whole(c,count<2?0:(n-(count-1)/2)*Math.max(cw+9,w/count),row<0?-5-cd/2:d+5+cd/2,row<0?0:2))
 })
 return parts
 }
 variants.push(place())
 if(seats.length===2)variants.push([whole(table),...seats.map((c,i)=>whole(c,(i?1:-1)*(w/2+5+c.size[1]/2),d/2,i?3:1))])
 }
 out.push({name:'dining',variants,free:true})
 }
 const area=t=>t.size[0]*t.size[1]
 left.sort((a,b)=>small(kindOf(a))-small(kindOf(b))||area(b)-area(a))
 for(const t of left){
 const k=kindOf(t)
 // Cots, bunks and narrow beds stand with their long side to a wall.
 const long=['crib','bunk'].includes(k)
 out.push({name:k,variants:[[whole(t)],...long?[[whole(t,0,t.size[0]/2,1)],[whole(t,0,t.size[0]/2,3)]]:[]],back:['plant','lamp','pet'].includes(k)?9:3,free:k==='custom'||k==='chair'})
 }
 const size=q=>q.variants[0].reduce((s,p)=>s+area(p.t),0)
 return out.sort((a,b)=>small(a.name)-small(b.name)||size(b)-size(a))
}

export const windowSpan=room=>{
 const [W]=room.size,w=W*(room.win??33)/100,c=W*(room.center??74)/100
 return w>0?[c-w/2,c+w/2]:null
}
const across=(b,[p,q],pad=0)=>b.x<q+pad&&b.x+b.w>p-pad

function* spots(room,unit,mode){
 const [W,D]=room.size,glass=windowSpan(room)
 for(const parts of unit.variants)for(let r=0;r<4;r++){
 let a=Infinity,b=-Infinity,n=Infinity,f=-Infinity
 for(const {t,u,v,r:q} of parts){
 const [w,d]=q%2?[t.size[1],t.size[0]]:t.size
 a=Math.min(a,u-w/2);b=Math.max(b,u+w/2);n=Math.min(n,v-d/2);f=Math.max(f,v+d/2)
 }
 const across=r%2?D:W,deep=r%2?W:D
 if(b-a>across||f-n>deep)continue
 // s runs along the wall in world coordinates, so flip the unit's own sides.
 const sign=(r%2?L[r][1]:L[r][0]),lo=sign>0?-a:b,hi=across-(sign>0?b:-a)
 const m=Math.min(6,(hi-lo)/2)
 const along=new Set([lo+m,hi-m,(lo+hi)/2,across/2])
 if(r===0&&glass)along.add((glass[0]+glass[1])/2)
 const step=Math.max(16,(hi-lo)/9)
 for(let s=lo+m+step;s<hi-m;s+=step)along.add(s)
 const backs=new Set()
 if(unit.free||unit.float){for(let g=Math.max(5,-n+5);g<=deep-f-5;g+=Math.max(20,(deep-f+n)/6))backs.add(g);backs.add((deep-f-n)/2)}
 if(!unit.free)backs.add(Math.max(unit.back,-n))
 for(const s of along)if(s>=lo-.01&&s<=hi+.01)for(const g of backs){
 if(g<0)continue
 const O=r===0?[s,g]:r===1?[g,s]:r===2?[s,D-g]:[W-g,s]
 const list=parts.map(({t,u,v,r:q})=>{
 const cx=O[0]+L[r][0]*u+F[r][0]*v,cz=O[1]+L[r][1]*u+F[r][1]*v,k=(r+q)%4
 const w=k%2?t.size[1]:t.size[0],d=k%2?t.size[0]:t.size[1]
 return {id:t.id,x:Math.round(cx-w/2),z:Math.round(cz-d/2),r:k,w,d,kind:t.kind,...t.doors!=null&&{doors:t.doors},is:kindOf(t),h:t.size[2]}
 })
 yield {list,r,middle:Math.abs(s-across/2),wall:g<=unit.back+1&&!unit.free}
 }
 }
}
const depthAhead=(room,b,list)=>{
 const [W,D]=room.size
 let best=[D-b.z-b.d,W-b.x-b.w,b.z,b.x][b.r]
 for(const t of list){
 if(t===b)continue
 if(!(b.r%2?b.z<t.z+t.d&&t.z<b.z+b.d:b.x<t.x+t.w&&t.x<b.x+b.w))continue
 const gap=[t.z-b.z-b.d,t.x-b.x-b.w,b.z-t.z-t.d,b.x-t.x-t.w][b.r]
 if(gap>=0)best=Math.min(best,gap)
 }
 return best
}
const long=b=>b.is==='crib'||b.is==='bunk'
// How much of a wardrobe's front has something standing within 110 cm of it.
function hidden(b,list){
 const cost={wardrobe:190,shelf:60,drawers:60,fridge:60}[b.is]
 if(!cost)return 0
 const wide=b.r%2?b.d:b.w
 let covered=0
 for(const t of list){
 if(t===b||small(t.is)||t.is==='pet')continue
 const gap=[t.z-b.z-b.d,t.x-b.x-b.w,b.z-t.z-t.d,b.x-t.x-t.w][b.r]
 if(gap<0||gap>110)continue
 covered+=Math.max(0,b.r%2?Math.min(b.z+b.d,t.z+t.d)-Math.max(b.z,t.z):Math.min(b.x+b.w,t.x+t.w)-Math.max(b.x,t.x))
 }
 return cost*Math.min(1,covered/wide)
}
function judge(room,unit,put,list,mode,least){
 const [W,D]=room.size,glass=windowSpan(room),door=room.door?entrance(room):null
 let score=0
 const decor=['plant','lamp','pet'].includes(unit.name)
 for(const b of put.list){
 for(const t of list){
 const e=apart(b,t)
 if(e<least)return -Infinity
 // Close but not joined looks like a mistake, and nobody can walk there.
 if(!decor&&!small(t.is)&&e>18&&e<55)score-=22
 }
 const high=b.h>112,cx=b.x+b.w/2,cz=b.z+b.d/2
 if(glass&&b.z<45&&high&&across(b,glass,25))return -Infinity
 if(glass&&b.z<45&&across(b,glass,8)&&b.is!=='desk'&&b.is!=='gaming'){
 if(b.is==='bed')score-=mode===1?0:34
 if(b.is==='crib')score-=70
 if(b.is==='sofa')score+=mode===1?70:0
 if(b.is==='plant')score+=8
 }
 // The two far walls are the ones you see, so big pieces stand against them.
 if(!small(b.is)&&b.is!=='table')score+=long(b)?0:b.r===0?26:b.r===1?22:high?-80:b.is==='bed'?-120:b.r===3?b.is==='sofa'?-60:-26:-60
 if(door){
 const lane={x:door.x-10,z:D-door.w-95,w:door.w+20,d:door.w+95}
 if(overlaps(b,lane))score-=decor?60:36
 }
 if(['wardrobe','shelf','drawers','fridge','counter'].includes(b.is)){
 const free=depthAhead(room,b,[...list,...put.list])
 if(free<75)score-=(75-free)*1.6
 }
 score-=hidden(b,[...list,...put.list])
 for(const t of list)score-=hidden(t,put.list)
 if(b.is==='sofa'){
 const back=[b.z,b.x,D-b.z-b.d,W-b.x-b.w][b.r]
 score+=back<12?46:back<70?-60:-12
 }
 if(b.is==='desk'||b.is==='gaming'){
 if(glass&&b.r===0&&b.z<20){
 const off=Math.abs(cx-(glass[0]+glass[1])/2)
 score+=(mode===1||room.pref===3?150:18)-off*(mode===1||room.pref===3?1.1:.2)
 if(b.is==='gaming'&&mode!==1&&across(b,glass))score-=60
 }
 }
 if(b.is==='bed'){
 const sides=b.r%2?[b.z,D-b.z-b.d]:[b.x,W-b.x-b.w],near=Math.min(...sides)
 score+=mode===2?Math.min(95,near)*1.5:near>=60?34:near<12?10:-26
 if(door&&b.r===0&&overlaps({x:b.x,z:b.z+b.d,w:b.w,d:300},{x:door.x,z:D-10,w:door.w,d:10}))score-=10
 }
 if(long(b)){
 const walls=[b.x,b.z,W-b.x-b.w,D-b.z-b.d].filter(v=>v<12).length
 if(high&&(b.z+b.d>D-60||b.x+b.w>W-60))score-=70
 score+=walls*30+(b.x<12?16:0)+(b.z<12?10:0)-(Math.max(b.w,b.d)===b.w?b.z>12&&D-b.z-b.d>12:b.x>12&&W-b.x-b.w>12)*70
 }
 if(b.is==='plant'){
 const corner=Math.min(...[[0,0],[W,0],[0,D],[W,D]].map(([x,z])=>Math.hypot(cx-x,cz-z)))
 score+=60-Math.max(0,corner-38)*.7
 if(list.some(t=>t.is==='plant'&&apart(t,b)<150))score-=50
 }
 if(b.is==='lamp'){
 const friend=list.filter(t=>['sofa','chair','bed','desk','gaming','crib','bunk'].includes(t.is)).map(t=>apart(t,b)+(t.is==='sofa'||t.is==='chair'?0:14)).sort((p,q)=>p-q)[0]
 score+=friend==null?0:70-Math.max(0,friend-14)*1.1
 const wall=Math.min(b.x,b.z,W-b.x-b.w,D-b.z-b.d);score-=Math.max(0,wall-14)*1.2
 }
 if(b.is==='pet'){const s=list.find(t=>t.is==='sofa');score+=(s?50-apart(s,b)*.25:0)+(Math.min(cx,W-cx)+Math.min(cz,D-cz)<130?26:0)}
 if(b.is==='nightstand'&&unit.name==='nightstand'){const s=list.find(t=>['bed','crib','bunk'].includes(t.is));if(s)score+=60-apart(s,b)}
 if(b.is==='chair'&&unit.name==='chair'){
 // A loose chair turns to the middle of the room, near something to read by.
 const to=[W/2-cx,D/2-cz],l=Math.hypot(...to)||1
 score+=(to[0]*F[b.r][0]+to[1]*F[b.r][1])/l*45-Math.max(0,l-170)*.2
 const s=list.find(t=>['crib','shelf','sofa','bed'].includes(t.is));if(s)score+=Math.max(0,34-apart(s,b)*.14)
 }
 // Decor stays beside things, never in front of what it would block.
 if(decor)for(const t of list){
 if(small(t.is))continue
 const ahead={x:t.x+(t.r===1?t.w:t.r===3?-55:0),z:t.z+(t.r===0?t.d:t.r===2?-55:0),w:t.r%2?55:t.w,d:t.r%2?t.d:55}
 if(overlaps(b,ahead))score-=80
 }
 }
 if(!decor&&!unit.free)score+=put.wall?0:-20
 if(unit.name==='lounge'){const [a,b]=put.list.filter(t=>t.is==='sofa');if(b)score+=(a.r+2)%4===b.r?mode===2?150:-40:0}
 if(['bed','lounge'].includes(unit.name))score+=Math.max(0,34-put.middle*.3)*(mode===2?1.6:1)
 if(unit.name==='dining'){
 const b=put.list[0];score+=60-Math.hypot(b.x+b.w/2-W/2,b.z+b.d/2-D*.56)*.55
 }
 return score
}
// Can a person 55 cm wide get from the door to the front of every main piece?
export function reachable(room,list,width=55){
 const [W,D]=room.size,s=10,cols=Math.floor(W/s)+1,rows=Math.floor(D/s)+1,h=width/2-1
 const open=(x,z)=>x>=h&&z>=h&&x<=W-h&&z<=D-h&&!list.some(b=>x>b.x-h&&x<b.x+b.w+h&&z>b.z-h&&z<b.z+b.d+h)
 const seen=new Uint8Array(cols*rows),queue=[]
 const door=room.door?entrance(room):{x:W/2-40,w:80}
 const push=(i,j)=>{if(i<0||j<0||i>=cols||j>=rows||seen[j*cols+i]||!open(i*s,j*s))return;seen[j*cols+i]=1;queue.push([i,j])}
 for(let i=0;i<cols;i++)if(i*s>door.x&&i*s<door.x+door.w)for(let j=rows-1;j>rows-7;j--)push(i,j)
 for(let n=0;n<queue.length;n++){const [i,j]=queue[n];push(i+1,j);push(i-1,j);push(i,j+1);push(i,j-1)}
 return list.filter(b=>{
 if(['plant','lamp','pet','table','chair','nightstand','column','stairs'].includes(b.is||b.kind))return false
 const sides=(b.is||b.kind)==='bed'?[(b.r+1)%4,(b.r+3)%4]:[b.r]
 return !sides.some(r=>{
 const zone={x:b.x+(r===1?b.w:r===3?-70:0),z:b.z+(r===0?b.d:r===2?-70:0),w:r%2?70:b.w,d:r%2?b.d:70}
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(seen[j*cols+i]&&i*s>=zone.x-1&&i*s<=zone.x+zone.w+1&&j*s>=zone.z-1&&j*s<=zone.z+zone.d+1)return true
 return false
 })
 })
}
// Two rooms look different when a main piece is on another wall or well along it.
const main=b=>!small(b.is||b.kind)
const moved=(p,q,by=50)=>!q||q.r!==p.r||Math.hypot(p.x+p.w/2-q.x-q.w/2,p.z+p.d/2-q.z-q.d/2)>by
// Swapping two identical shelves is not a new room, so compare like with like.
const twin=(p,list)=>list.filter(t=>t.kind===p.kind&&t.w*t.d===p.w*p.d).sort((s,t)=>(s.r!==p.r)-(t.r!==p.r)||Math.hypot(s.x-p.x,s.z-p.z)-Math.hypot(t.x-p.x,t.z-p.z))[0]
export const differs=(a,b)=>a.filter(main).some(p=>moved(p,twin(p,b)))
// Clearly another room: the biggest piece has gone somewhere else.
export const clearly=(a,b)=>{const p=a.filter(main).sort((s,t)=>t.w*t.d-s.w*s.d)[0];return !!p&&moved(p,twin(p,b),95)}
// Tall things with their back to you hide the room.
const backs=list=>list.filter(b=>b.h>112&&b.r>1).length
const made=new Map()
const keyOf=room=>JSON.stringify([room.ask!=null,room.size,room.mode||0,room.door,room.offset,room.right,room.finish,room.pref,room.win,room.center,room.items.map(t=>[t.id,t.kind,t.size,t.doors,t.kind==='custom'&&t.name])])
export function design(room){
 if(!room.items.length||room.items.some(t=>t.kind==='stairs'||t.size[2]>room.size[2]))return null
 const key=keyOf(room)
 if(made.has(key))return made.get(key)
 const mode=room.mode||0,groups=units(room.items)
 // Every layout button has to show another room, so a later one starts from
 // knowing where the earlier ones put things.
 const before=[];for(let m=0;m<mode;m++){const q=design({...room,mode:m});if(q)before.push(q)}
 let answer=null
 for(const [least,width] of before.length?[[12,34],[6,16]]:[[12,16],[6,10]]){
 let states=[{list:[],score:0}]
 for(const unit of groups){
 const next=[]
 for(const put of spots(room,unit,mode))for(const s of states){
 const all=[...s.list,...put.list]
 if(put.list.some(b=>conflict(room,b,all)))continue
 const v=judge(room,unit,put,s.list,mode,least)
 if(v===-Infinity)continue
 const repeat=before.reduce((n,q)=>n+put.list.filter(b=>main(b)&&!moved(b,twin(b,q))).length,0)/Math.max(1,put.list.filter(main).length)
 next.push({list:all,score:s.score+v-repeat*(unit===groups[0]?90:25)})
 }
 next.sort((a,b)=>b.score-a.score)
 // Keep different-looking rooms, not sixteen copies of the same one.
 states=[];const looks=new Map()
 for(const q of next){
 const look=q.list.filter(b=>!small(b.is)).map(b=>b.r+':'+Math.round(b.x/60)+':'+Math.round(b.z/60)).join()
 const n=looks.get(look)||0
 if(n>1)continue
 looks.set(look,n+1);states.push(q)
 if(states.length===width)break
 }
 if(!states.length)break
 }
 if(!states.length)continue
 for(const s of states){
 s.score-=access(room,s.list).length*55+reachable(room,s.list).length*140
 s.score+=turningSpace(room,s.list).r*(mode===0?1.1:.45)
 }
 states.sort((a,b)=>b.score-a.score)
 const flaws=s=>access(room,s.list).length+reachable(room,s.list).length,allowed=before.length?Math.max(...before.map(q=>flaws({list:q}))):0
 const good=(test,most=0)=>states.find(s=>before.every(q=>test(s.list,q))&&flaws(s)<=allowed&&backs(s.list)<=most)
 // When you came to check one piece, its front stays in view.
 const fresh=before.length&&(good(clearly)||good(differs)||room.ask==null&&(good(clearly,1)||good(differs,1)||good(differs,9)))
 answer=(fresh||(before.length?{list:before[0]}:states[0])).list.map(({is,h,...b})=>b);break
 }
 if(made.size>60)made.delete(made.keys().next().value)
 made.set(key,answer)
 return answer
}

// Where the rug, the window and the pictures go, once the furniture is in.
export function rugSpot(room,list){
 const [W,D]=room.size,find=k=>list.find(b=>b.kind===k)
 const sofa=find('sofa'),table=find('table'),bed=find('bed'),desk=find('desk')||find('gaming'),seat=find('chair'),cot=find('crib')
 let q
 const grow=(b,x,z)=>({x:b.x-x,z:b.z-z,w:b.w+2*x,d:b.d+2*z})
 if(table)q=sofa?grow(table,sofa.r%2?54:46,sofa.r%2?46:54):grow(table,72,72)
 else if(bed){
 const out=48,start=.42,len=bed.r%2?bed.w:bed.d,span=len*(1-start)+out
 q=bed.r===0?{x:bed.x-out,z:bed.z+len*start,w:bed.w+2*out,d:span}:bed.r===2?{x:bed.x-out,z:bed.z+len*(1-start)-span,w:bed.w+2*out,d:span}:bed.r===1?{x:bed.x+len*start,z:bed.z-out,w:span,d:bed.d+2*out}:{x:bed.x+len*(1-start)-span,z:bed.z-out,w:span,d:bed.d+2*out}
 }else if(sofa){const [fx,fz]=F[sofa.r];q={x:sofa.x+fx*70-20,z:sofa.z+fz*70-20,w:sofa.w+40,d:sofa.d+40}}
 else if(desk&&seat)q=grow(seat,62,62)
 else if(cot&&seat)q=grow(seat,46,40)
 else q={x:W*.26,z:D*.32,w:W*.54,d:D*.46}
 let [a,b,c,e]=[Math.max(12,q.x),Math.max(12,q.z),Math.min(W-12,q.x+q.w),Math.min(D-12,q.z+q.d)]
 const zone=room.door?doorZone(room):null
 for(const t of [...list.filter(t=>['wardrobe','shelf','drawers','fridge','counter','column','nightstand'].includes(t.kind)),...zone?[zone]:[]]){
 if(!(t.x<c&&a<t.x+t.w&&t.z<e&&b<t.z+t.d))continue
 const cut=[[t.x+t.w+6-a,()=>a=t.x+t.w+6],[c-t.x+6,()=>c=t.x-6],[t.z+t.d+6-b,()=>b=t.z+t.d+6],[e-t.z+6,()=>e=t.z-6]].sort((p,q)=>p[0]-q[0])[0]
 cut[1]()
 }
 return c-a<50||e-b<50?null:{x:a,z:b,w:c-a,d:e-b}
}
// Free lengths of a far wall (0: back, 1: left) for things that hang.
// hide: how much a tall piece also covers the wall beside it from where you look.
function freeWall(room,list,wall,top,extra=[],hide=0){
 const length=room.size[wall],taken=[...extra]
 for(const b of list){
 const h=room.items.find(t=>t.id===b.id)?.size[2]??200
 if((wall?b.x:b.z)<40&&h>top)taken.push(wall?[b.z-9-hide*b.w*1.85,b.z+b.d+9]:[b.x-9-hide*b.d*.54,b.x+b.w+9])
 }
 taken.sort((a,b)=>a[0]-b[0])
 const free=[];let from=14
 for(const [a,b] of taken){if(a>from)free.push([from,a]);from=Math.max(from,b)}
 if(length-14>from)free.push([from,length-14])
 return free
}
// The window keeps the place you gave it. If you never set one, it moves along
// the wall until nothing tall stands in front of it.
export function windowPlace(room,list){
 const [W]=room.size,span=windowSpan(room)
 if(!span)return null
 const w=span[1]-span[0],mid=(span[0]+span[1])/2
 if(room.center!=null||room.win!=null)return {x:mid,w}
 let best=null
 for(const [a,b] of freeWall(room,list,0,112)){
 // Leave room for the curtains and their pole on both sides.
 const fit=Math.min(w,b-a-48)
 if(fit<60)continue
 const x=Math.min(b-24-fit/2,Math.max(a+24+fit/2,mid)),cost=Math.abs(x-mid)+(w-fit)*2
 if(!best||cost<best.cost)best={x,w:fit,cost}
 }
 return best&&{x:best.x,w:best.w}
}
export const frame={w:44,h:56,y:166}
export function wallArt(room,list){
 const glass=windowPlace(room,list),bottom=frame.y-frame.h/2-8
 let best=null
 for(const wall of [0,1]){
 if(wall&&room.slats)continue
 const extra=!wall&&glass?[[glass.x-glass.w/2-24,glass.x+glass.w/2+24]]:[]
 const anchors=list.filter(b=>b.r===wall&&(wall?b.x:b.z)<20&&['bed','sofa','desk','gaming','drawers','crib','table'].includes(b.kind)).map(b=>wall?b.z+b.d/2:b.x+b.w/2)
 for(const [a,b] of freeWall(room,list,wall,bottom,extra,1)){
 const n=b-a>=2*frame.w+34?2:b-a>=frame.w+16?1:0
 if(!n)continue
 const half=(n*frame.w+(n-1)*14)/2,clamp=v=>Math.min(b-8-half,Math.max(a+8+half,v))
 for(const [at,own] of [...anchors.filter(v=>v>a&&v<b).map(v=>[v,1]),[(a+b)/2,0]]){
 const at2=clamp(at),score=n*20+own*(60-Math.abs(at2-at))+(wall?0:6)+Math.min(30,(b-a)/12)
 if(!best||score>best.score)best={score,wall,n,at:at2}
 }
 }
 }
 if(!best)return []
 return Array.from({length:best.n},(_,i)=>({wall:best.wall,at:best.at+(i-(best.n-1)/2)*(frame.w+14)}))
}

// A tight room can force the plain layout. Still pull touching pieces apart
// wherever there is a little room to spare.
export function loosen(room,list){
 list=list.map(b=>({...b}))
 const least=b=>Math.min(...list.filter(t=>t.id!==b.id).map(t=>apart(b,t)),99)
 for(let pass=0;pass<3;pass++)for(let i=0;i<list.length;i++){
 const b=list[i],now=least(b)
 if(now>=8)continue
 let best=b,gap=now
 for(const step of [4,8,12,20])for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
 const q={...b,x:b.x+dx*step,z:b.z+dz*step}
 const e=least(q)
 if(e>gap+1&&!conflict(room,q,list)){best=q;gap=e}
 }
 list[i]=best
 }
 return list
}
// Plain numbers: each button is simply another way to arrange the same room.
export const modeNames=()=>['Layout 1','Layout 2','Layout 3']
