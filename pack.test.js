import {pack,valid} from './pack.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('rotation restrictions',()=>{
const a={d:[2,4,6]},s=[6,2,4]
assert.equal(pack([a],s).length,1)
assert.equal(pack([{...a,up:true}],s).length,0)
})
test('stacking',()=>{
for(const fragile of [true,false])assert.equal(pack(Array(3).fill({d:[2,2,2],fragile}),[2,2,4]).length,fragile?1:2)
})
test('no floating or overlapping boxes',()=>{
let s=[30,30,30]
for(let i=0;i<40;i++){
 let l=pack(Array.from({length:16},()=>({d:s.map(()=>Math.ceil(Math.random()*20)||1),fragile:Math.random()<.3})),s)
 l.forEach((t,j)=>assert.ok(valid(t,l.slice(0,j),s)))
}
})
import {reason,clearance,layoutValid} from './pack.js'
test('separate physical limits from incomplete search',()=>{
 const item={d:[4,3,2]}
 assert.equal(reason(item,[3,3,3]),'Too large for this space')
 assert.equal(reason({...item,lock:true},[2,3,4]),'Orientation restricted')
 assert.equal(reason(item,[2,3,4]),'No placement found')
 assert.deepEqual(clearance([{...item,p:[1,0,0]}],[5,6,7]),[0,3,5])
})
test('moving a support cannot leave a floating box',()=>{
 const base={p:[0,0,0],d:[2,2,2]},upper={...base,p:[0,0,2]}
 assert.ok(layoutValid([base,upper],[4,2,4]))
 assert.ok(!layoutValid([{...base,p:[1,0,0]},upper],[4,2,4]))
})
import {distance} from './measure.js'
test('AR converts 3D metres to centimetres',()=>{
 assert.equal(distance({x:1,y:1,z:1},{x:1.3,y:1.4,z:1}),50)
})
test('weight limit uses integer grams, unknown values remain placeable',()=>{
 const items=[.1,.2,.4,0].map(kg=>({kg,d:[1,1,1]}))
 assert.equal(pack(items,[5,5,5],.3).length,3)
 assert.equal(pack(items,[5,5,5]).length,4)
})
import {catalog,arrange,clear} from './layout.js'
test('room planner respects entry, height, rotation and floor collisions',()=>{
 for(let i=0;i<12;i++){
 const room={size:[250+i*20,330,190],door:90,right:i%2,items:Object.keys(catalog).map((kind,id)=>({id,kind,size:catalog[kind].slice(1,4)}))}
 for(const mode of [0,1,2]){
 const list=arrange(room,mode)
 assert.ok(list.length>=3)
 assert.equal(new Set(list.map(b=>b.id)).size,list.length)
 for(const b of list){
 assert.ok(clear(room,b,list));assert.notEqual(b.kind,'wardrobe')
 assert.equal(b.w,room.items[b.id].size[b.r%2])
 }
 }
 }
})
import {scanSize} from './measure.js'
test('five point scan handles a rotated floor edge and rejects invalid height',()=>{
 const p=[{x:0,y:0,z:0},{x:1.2,y:0,z:1.6},{x:.4,y:0,z:2.2},{x:-.8,y:0,z:.6}]
 assert.deepEqual(scanSize([...p,{y:.81}]),[200,100,81])
 assert.equal(scanSize([...p,{y:-1}]),null)
 assert.equal(scanSize([p[0],p[0],p[1],p[2],{y:1}]),null)
 assert.equal(scanSize([...p.slice(0,3),p[2],{y:1}]),null)
 assert.equal(scanSize([...p.slice(0,3),{...p[3],y:.32},{y:1}]),null)
})
import {route,walls} from './routes.js'
test('bedside route crosses an open doorway but not walls or blocking furniture',()=>{
 const bed={kind:'bed',x:0,z:0,w:120,d:200,r:0}
 const h={rooms:[{uid:1,x:0,z:0,size:[300,300],manual:[bed]},{uid:2,x:0,z:300,size:[300,200],use:'Bathroom',manual:[]}],width:75,doors:{}}
 assert.ok(route(h).points)
 h.doors['1-2']={width:65,offset:50}
 assert.ok(!route(h).points)
 h.width=60;assert.ok(route(h).points)
 h.rooms[0].manual.push({x:0,z:225,w:300,d:25})
 assert.ok(!route(h).points)
 h.rooms[0].manual.pop();h.rooms[1].z=310
 assert.equal(walls(h).doors.length,0);assert.ok(!route(h).points)
})
import {floorEstimate} from './sweep.js'
import {sunlight} from './lifestyle.js'
import {cars} from './vehicles.js'
test('floor sweep measures sampled rectangle and rejects a line',()=>{
 const p=Array.from({length:10},(_,i)=>({x:i%5,z:Math.floor(i/5)*3}))
 assert.deepEqual(floorEstimate(p),[400,300])
 assert.equal(floorEstimate(p.map(t=>({...t,z:0}))),null)
})
test('noon and midnight window lighting differ',()=>{
 assert.ok(sunlight({hour:12}).lit)
 assert.ok(!sunlight({hour:0}).lit)
 assert.ok(!sunlight({hour:12,facing:0}).lit)
})
test('car records keep floor and opening separate',()=>{
 for(const c of cars.filter(c=>c.w)){assert.ok(c.fold>c.d&&c.w>0&&c.h>0&&c.opening>0&&c.url.startsWith('https://ridc.org.uk/'))}
 assert.equal(new Set(cars.map(c=>c.id)).size,cars.length)
})
test('door offset and slide clearance constrain manual and automatic placement',()=>{
 const room={size:[400,300,250],door:90,offset:110,items:[{id:1,kind:'bed',size:[140,190,100]}]}
 const box={id:3,x:130,z:220,w:30,d:30}
 assert.equal(clear(room,box,[]),false)
 assert.equal(clear({...room,finish:3},box,[]),true)
 assert.equal(clear({...room,finish:3},{...box,z:270},[]),false)
 for(const b of arrange(room,0))assert.ok(clear(room,b,[]))
})
import {turningSpace} from './layout.js'
test('sampled turning circle excludes furniture footprints',()=>{
 const r={size:[400,300,270],door:0}
 assert.equal(turningSpace(r,[]).r,150)
 assert.equal(turningSpace(r,[{x:0,z:0,w:200,d:300}]).r,100)
})

import {starterHouse} from './starter.js'
test('furnished starter floors have aligned stairs, clear furniture and washroom routes',async()=>{
 const layout=await import('./layout.js'),routes=await import('./routes.js')
 const floors=starterHouse()
 assert.equal(floors.length,2)
 const stairPositions=floors.map(f=>{
 assert.ok(routes.route(f).points)
 assert.equal(new Set(f.rooms.map(r=>r.uid)).size,f.rooms.length)
 for(const r of f.rooms){
 assert.ok(r.items.length)
 assert.equal(r.items.length,r.manual.length)
 assert.ok(r.manual.every(b=>layout.clear(r,b,r.manual)),r.name)
 assert.ok(!f.rooms.some(q=>r!==q&&layout.overlaps(routes.footprint(q),routes.footprint(r))))
 }
 const stairs=f.rooms.find(r=>r.use==='Stairwell')
 const step=stairs.manual.find(b=>b.kind==='stairs')
 return [stairs.x+step.x,stairs.z+step.z,step.w,step.d]
 })
 assert.deepEqual(stairPositions[0],stairPositions[1])
})

import {navigation} from './house-walk.js'
test('walk through hall door, climb, cross landing into bedroom, and return downstairs',()=>{
 const nav=navigation(starterHouse()),actor=nav.player(0)
 let x=830,z=490
 function go(a,b){
 while(x!==a||z!==b){
 x+=Math.sign(a-x);z+=Math.sign(b-z)
 assert.ok(actor.move(x,z),[x,z].join(','))
 }
 }
 assert.equal(actor.move(30,570),false)
 go(830,890);go(938,890);go(938,730)
 assert.ok(actor.y>100&&actor.y<200)
 go(938,587);go(830,587);go(830,500);go(750,500);go(750,400)
 assert.equal(nav.room(actor.floor,x,z).name,'Bedroom 2')
 go(750,500);go(830,500);go(830,587);go(938,587);go(938,890)
 assert.equal(actor.y,0)
})

import {directions} from './directions.js'
test('directions follow walkable segments across stairs and reject a sealed room',()=>{
 const floors=starterHouse()
 const {maps,ramps,player,room}=navigation(floors)
 const goal=maps[1].rooms[1]
 const guide=directions(maps,ramps,1,goal)
 const walker=player(0)
 let x=250,z=495
 for(const floor of [0,1]){
 const route=guide(floor,x,z)
 assert.equal(route.to,1)
 for(const [a,b] of route.points){
 while(x!==a||z!==b){
 x+=Math.sign(a-x);z+=Math.sign(b-z)
 assert.ok(walker.move(x,z))
 }
 }
 }
 assert.equal(walker.floor,1)
 assert.equal(room(1,x,z),goal)
 floors[1].doors['12-16']={width:0,offset:50}
 const blocked=navigation(floors)
 assert.equal(directions(blocked.maps,blocked.ramps,1,goal)(0,250,495),null)
})

import {routeStrips} from './floor-guide.js'
test('3D trail tracks every stair in both directions and stays on the current floor',()=>{
 const {maps,ramps}=navigation(starterHouse())
 const rise=285,steps=16
 for(const i of [0,1]){
 const route=directions(maps,ramps,1-i,maps[1-i].rooms[0])(i,250,495)
 const strips=routeStrips(route,i,null,rise,steps)
 assert.equal(strips[0].a[1],rise*i+1.6)
 assert.equal(strips.at(-1).b[1],rise*(1-i)+1.6)
 const risers=strips.filter(s=>s.a[1]!==s.b[1])
 assert.equal(risers.length,steps)
 assert.ok(risers.every(s=>Math.sign(s.b[1]-s.a[1])===(i?-1:1)))
 const flat=directions(maps,ramps,i,maps[i].rooms[0])(i,250,495)
 assert.ok(routeStrips(flat,i,null,rise,steps).every(s=>s.a[1]===rise*i+1.6&&s.a[1]===s.b[1]))
 }
})

import {autoWalk} from './auto-walk.js'
test('auto walk pauses mid-stair and resumes to rooms on either floor',()=>{
 const {maps,ramps,player,room}=navigation(starterHouse())
 for(const i of [0,1])for(const dest of maps[1-i].rooms){
 const actor=player(i),pilot=autoWalk(actor)
 const route=directions(maps,ramps,1-i,dest)
 let x=250,z=495,paused=false
 pilot.set(true)
 for(let j=0;j<1000&&pilot.enabled;j++){
 pilot.receive(route(actor.floor,x,z,actor.ramp))
 if(actor.climbing&&!paused){
 pilot.set(false);assert.equal(pilot.advance(x,z,3),null)
 paused=true;pilot.set(true)
 }
 const pos=pilot.advance(x,z,4)
 assert.ok(pos&&!pos.blocked)
 x=pos.x;z=pos.z
 if(!actor.climbing&&actor.floor===1-i&&room(actor.floor,x,z)===dest)break
 }
 assert.ok(paused)
 assert.equal(room(actor.floor,x,z),dest)
 }
})

import {templateRoom,kinds} from './templates.js'
import {bounds,placements,doorZone,overlaps} from './layout.js'
test('all furnished templates leave space for the door panel and handles in every layout',()=>{
 for(let n=0;n<kinds.length;n++){
 const room=templateRoom(n,(kind,id)=>({kind,id,size:catalog[kind].slice(1,4)}))
 for(const mode of [0,1,2])for(const hinge of [true,false])for(const offset of [0,Math.round((room.size[0]-room.door)*.4),room.size[0]-room.door]){
 const r={...room,mode,hinge,offset,open:true}
 const placed=placements(r)
 assert.equal(placed.length,r.items.length,r.name)
 for(const b of placed){
 assert.ok(b.x+b.w<=offset-15||b.x>=offset+r.door+15||b.z+b.d<=r.size[1]-r.door-15,r.name+' '+b.kind)
 }
 }
 }
})
test('legacy wardrobes touching the hinge or the open tip move without disturbing other pieces',()=>{
 const items=['wardrobe','chair'].map((kind,id)=>({kind,id,size:catalog[kind].slice(1,4)}))
 const chair={...bounds(items[1],350,10,2),kind:'chair'}
 for(const [hinge,x,z] of [[false,2,325],[true,205,325],[false,120,267]]){
 const wardrobe={...bounds(items[0],x,z,0),kind:'wardrobe'}
 const room={items,mode:0,door:85,offset:120,size:[440,410,270],hinge,manual:[wardrobe,chair]}
 assert.equal(clear(room,wardrobe,[]),false)
 const repaired=placements(room)
 assert.equal(repaired.length,2)
 assert.ok(repaired.includes(chair))
 assert.ok(repaired.every(b=>!overlaps(b,doorZone(room))))
 assert.deepEqual(placements({...room,open:true}),repaired)
 }
})

import {Group,Box3} from 'three'
import {buildInterior} from './studio.js'
import {setLeaf} from './doors.js'
test('rendered furniture clears the moving panel, trim and handles through the full swing',()=>{
 for(let n=0;n<kinds.length;n++)for(const hinge of [false,true]){
 const r=templateRoom(n,(kind,id)=>({kind,id,style:0,size:catalog[kind].slice(1,4)}))
 r.hinge=hinge
 const root=new Group(),objects=[]
 const model=buildInterior(r,placements(r),root,{objects})
 model.moves.forEach(fn=>fn(1))
 root.updateMatrixWorld(true)
 const leaf=root.getObjectByName('doorPanel')
 const pieces=objects.map(o=>new Box3().setFromObject(o))
 for(let k=0;k<=18;k++){
 setLeaf(leaf,k/18)
 root.updateMatrixWorld(true)
 const door=new Box3().setFromObject(leaf.parent)
 for(const b of pieces)assert.ok(!door.intersectsBox(b),r.name+' at '+k*5+' degrees')
 }
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
})

import {workingZone} from './layout.js'
test('wardrobe, drawer and chair clearance rotates and blocks moves in both directions',()=>{
 const room={size:[500,500,270],door:0}
 for(const kind of ['chair','wardrobe','nightstand','counter','drawers']){
 const item={id:1,kind,size:catalog[kind].slice(1,4)}
 for(let r=0;r<4;r++){
 const b={...bounds(item,170,170,r),kind}
 const q=workingZone(b)
 const facing=(r+(kind==='chair'?2:0))%4
 assert.ok([q.z===b.z+b.d,q.x===b.x+b.w,q.z+q.d===b.z,q.x+q.w===b.x][facing])
 assert.ok(clear(room,b,[]))
 const blocker={id:2,kind:'lamp',x:q.x+1,z:q.z+1,w:10,d:10,r:0}
 assert.ok(!clear(room,b,[blocker]))
 assert.ok(!clear(room,blocker,[b]))
 assert.ok(!clear(room,{...b,x:b.x-1,z:b.z-1},[{...blocker,x:q.x,z:q.z}]))
 const tight={...b,x:[b.x,500-b.w,b.x,0][facing],z:[500-b.d,b.z,0,b.z][facing]}
 assert.ok(!clear(room,tight,[]))
 }
 }
})
test('clearance protects doorways, scaled furniture and adjacent working space',()=>{
 const room={size:[500,500,270],door:85,items:[]}
 const wardrobe={kind:'wardrobe',x:0,z:302,w:200,d:58,id:1,r:0}
 assert.equal(workingZone(wardrobe).distance,125)
 assert.ok(!clear(room,wardrobe,[]))
 const drawers={kind:'drawers',id:2,r:0,x:150,z:50,w:90,d:60}
 const seat={kind:'chair',id:3,r:0,x:160,z:210,w:49,d:51}
 assert.ok(clear(room,drawers,[])&&clear(room,seat,[]))
 assert.ok(!clear(room,drawers,[seat]))
 assert.ok(!clear(room,seat,[drawers]))
 const tight={...room,door:0,size:[120,100,210],items:[{id:1,kind:'wardrobe',size:[118,58,200]}]}
 assert.equal(arrange(tight,0).length,0)
 assert.equal(tight.items.length,1)
})
test('every furnished template and starter room preserves working space across all layout modes',()=>{
 const rooms=starterHouse().flatMap(f=>f.rooms)
 for(let i=0;i<kinds.length;i++)rooms.push(templateRoom(i,(kind,id)=>({kind,id,size:catalog[kind].slice(1,4)})))
 for(const room of rooms)for(const list of [placements(room),...modesForTest(room)]){
 assert.equal(list.length,room.items.length,room.name)
 for(const b of list)assert.ok(clear(room,b,list),room.name+' '+b.kind)
 }
 function modesForTest(room){return [0,1,2].map(m=>arrange(room,m))}
})

import {pose} from './furniture-motion.js'
test('animated parts stay inside the footprint and reserved space at every rotation',()=>{
 for(const kind of ['wardrobe','chair','drawers','nightstand','counter'])for(let r=0;r<4;r++){
 const item={kind,name:kind,id:0,size:catalog[kind].slice(1,4)}
 const b={...bounds(item,180,180,r),kind}
 const room={size:[500,500,270],theme:0,door:0,items:[item]}
 const root=new Group(),objects=[]
 buildInterior(room,[b],root,{objects}).moves.forEach(fn=>fn(1))
 const body=objects[0],q=workingZone(b)
 const parts=body.children.filter(c=>c.userData.travel!=null)
 assert.ok(parts.length)
 for(const t of [0,.25,.5,.75,1,0]){
 parts.forEach(part=>pose(part,t))
 root.updateMatrixWorld(true)
 const box=new Box3().setFromObject(body,true)
 assert.ok(box.min.x>=Math.min(b.x,q.x)-.01&&box.max.x<=Math.max(b.x+b.w,q.x+q.w)+.01,kind+' x')
 assert.ok(box.min.z>=Math.min(b.z,q.z)-.01&&box.max.z<=Math.max(b.z+b.d,q.z+q.d)+.01,kind+' z')
 assert.ok(Math.abs(box.min.y)<.01)
 }
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
})

import {passage} from './passage.js'
test('sliding doors wait for clear travel, reverse smoothly and support either wall axis',()=>{
 for(const axis of [0,1]){
 const d=passage({at:150,lo:40,hi:140,width:100,axis},0)
 const xy=(a,b)=>axis?[a,b]:[b,a]
 assert.ok(d.blocks(...xy(80,150)))
 assert.equal(d.approach(...xy(200,140),...xy(200,160),0,false),false)
 assert.equal(d.open,false)
 assert.ok(d.approach(...xy(80,125),...xy(80,190),0,false))
 d.tick(290);assert.equal(d.value,.5)
 d.set(false,290,false);assert.equal(d.value,.5)
 d.tick(450);assert.ok(d.value<.5&&d.value>0)
 d.set(true,450,true);d.tick(450)
 assert.ok(!d.blocks(...xy(80,150)))
 assert.ok(d.occupied(...xy(80,150)))
 d.set(false,500,true);d.tick(500)
 assert.ok(d.approach(...xy(80,175),...xy(80,90),501,false))
 }
})
test('auto walk opens a closed door before crossing it from either side',()=>{
 for(const [start,end] of [[50,250],[250,50]]){
 const door=passage({at:150,lo:40,hi:140,width:100,axis:1},0)
 const actor={floor:0,move(x,z){assert.ok(!door.blocks(x,z));return true}}
 const pilot=autoWalk(actor)
 pilot.set(true);pilot.receive({points:[[80,start],[80,end]]})
 let z=start,waited=false
 for(let now=0;now<3000&&pilot.enabled;now+=16){
 door.tick(now)
 const walk=pilot.advance(80,z,3,(x,z,a,b)=>door.approach(x,z,a,b,now,false))
 if(walk.waiting)waited=true
 z=walk.z
 }
 assert.equal(z,end);assert.ok(waited);assert.equal(door.value,1)
 }
})

import {solve} from './pack.js'
import {findCars,carName,bootOf,throughOpening} from './vehicles.js'
import {bestLayout,whyNot,widestFit} from './layout.js'
import {readSheet,span,A4} from './sheet.js'
const four=[['Large suitcase',[70,45,32]],['Carry-on',[55,30,25]],['Travel bag',[40,40,36]],['Small box',[38,32,25]]].map(([name,d],id)=>({id,name,d}))
test('a load that fits is never called a no: Civic hatchback, seats up',()=>{
 const {list,sure}=solve(four,[86,92,50],0,3000)
 assert.equal(list.length,4);assert.ok(sure);assert.ok(layoutValid(list,[86,92,50]))
})
test('Swift needs its seats folded for the sample bags',()=>{
 const up=solve(four,[100,67,40],0,5000)
 assert.equal(up.list.length,3);assert.ok(up.sure)
 assert.equal(solve(four,[100,126,40]).list.length,4)
})
test('car search copes with how people type',()=>{
 const first=q=>carName(findCars(q).list[0])+findCars(q).list[0].from
 assert.equal(first('honda civic oriel 1.8 liter 2020'),'Honda Civic sedan2016')
 assert.equal(first('vezel'),'Honda HR-V / Vezel2014')
 assert.equal(first('wagonr'),'Suzuki Wagon R2014')
 assert.equal(findCars('honda accord').exact,false)
 assert.equal(findCars('xyz').list.length,0)
 assert.deepEqual([bootOf(findCars('civic 2020').list[0]).h,bootOf(findCars('civic 2020').list[0]).fold,bootOf(findCars('swift').list[0]).h,bootOf(findCars('celerio').list[0]).guessed],[55,null,54,true])
 assert.ok(!throughOpening([90,60,60],findCars('civic 2020').list[0]))
})
test('a room says no with a reason and a size that works',()=>{
 const wardrobe={id:2,kind:'wardrobe',name:'Wardrobe',size:[150,60,210],doors:3}
 const room={size:[335,335,270],mode:0,door:85,right:false,items:[{id:1,kind:'bed',name:'Bed',size:[193,208,110]},wardrobe]}
 assert.equal(bestLayout(room).list.length,1)
 const why=whyNot(room,wardrobe)
 assert.equal(why.why,'opening');assert.equal(why.need,90);assert.ok(why.have<90)
 assert.equal(widestFit(room,wardrobe),140)
 for(const change of [{size:[140,60,210]},{doors:0}])assert.equal(bestLayout({...room,items:[room.items[0],{...wardrobe,...change}]}).list.length,2)
})
test('one layout style failing is not a no',()=>{
 for(const mode of [0,1,2])assert.equal(bestLayout({size:[305,366,270],mode,door:85,right:false,items:[{id:1,kind:'bed',name:'Bed',size:[183,198,110]},{id:2,kind:'wardrobe',name:'Wardrobe',size:[180,60,210]}]}).list.length,2)
})
test('an A4 sheet turns photo points into centimetres, either way round',()=>{
 const f=2400,yaw=.3,see=([x,y])=>{const X=x*Math.cos(yaw),Z=260+x*Math.sin(yaw);return [f*X/Z,f*(y+8)/Z]}
 for(const [w,h] of [A4,[A4[1],A4[0]]]){
 const cam=readSheet([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(see),2500,.2)
 assert.ok(Math.abs(span(cam,see([-75,40]),see([75,40]))-150)<.5)
 }
})

import {navigation as walkable} from './house-walk.js'
test('nobody can get stuck on the stairs: every reachable spot leads back to both floors',()=>{
 const two=starterHouse(),top=structuredClone(two[1])
 top.rooms.forEach(r=>{r.items=r.items.filter(t=>t.kind==='stairs');r.manual=r.manual.filter(b=>b.kind==='stairs')})
 for(const floors of [two,[...two,top]]){
 const nav=walkable(floors),actor=nav.player(0),S=6
 const key=(s,x,z)=>s.i+(s.ramp?'r'+s.ramp.i:'f')+x+','+z
 const start=(()=>{for(let x=30;x<970;x+=S)for(let z=440;z<560;z+=S)if(nav.fits(0,x,z))return [x,z]})()
 const nodes=new Map(),queue=[]
 const add=(state,x,z)=>{const k=key(state,x,z);if(!nodes.has(k)){nodes.set(k,{state,x,z,from:[]});queue.push(k)}return k}
 add(actor.save(),...start)
 for(let n=0;n<queue.length;n++){
 const {state,x,z}=nodes.get(queue[n])
 for(const [dx,dz] of [[S,0],[-S,0],[0,S],[0,-S]]){
 actor.load(state)
 if(actor.move(x+dx,z+dz))nodes.get(add(actor.save(),x+dx,z+dz)).from.push(queue[n])
 }
 }
 for(let i=0;i<floors.length;i++)assert.ok([...nodes.values()].some(n=>n.state.i===i&&!n.state.ramp),'floor '+i+' is reachable')
 // Walk the moves backwards from the start. Anything missed is a trap.
 const back=new Set([queue[0]]),todo=[queue[0]]
 while(todo.length)for(const k of nodes.get(todo.pop()).from)if(!back.has(k)){back.add(k);todo.push(k)}
 const traps=queue.filter(k=>!back.has(k))
 assert.deepEqual(traps.slice(0,5),[])
 }
})

import {apart} from './design.js'
import {palettes} from './palettes.js'
const whole=(kind,id)=>({kind,id,name:catalog[kind][0],style:0,size:catalog[kind].slice(1,4)})
// Chairs tuck in at their table, and kitchen units stand in one run.
const together=(a,b)=>[a.kind,b.kind].every(k=>['counter','fridge','sink'].includes(k))||[a,b].some(t=>t.kind==='chair')&&[a,b].some(t=>['desk','gaming','table'].includes(t.kind))||a.kind==='chair'&&b.kind==='chair'
const example={name:'Example',size:[430,370,270],theme:0,mode:0,door:85,right:false,items:['bed','desk','chair','nightstand','plant'].map(whole)}
test('no furniture touches in any template, layout, style, door side or doorway',()=>{
 let rooms=0
 for(let n=-1;n<kinds.length;n++)for(const mode of [0,1,2])for(const right of [false,true])for(let theme=0;theme<palettes.length;theme++){
 const room={...n<0?example:templateRoom(n,whole),mode,right,theme},list=placements(room)
 rooms++
 assert.equal(list.length,room.items.length,room.name)
 for(const a of list)for(const b of list){
 if(a.id>=b.id)continue
 assert.ok(apart(a,b)>=(together(a,b)?1:7),room.name+' '+mode+': '+a.kind+' and '+b.kind+' are '+apart(a,b)+' cm apart')
 }
 }
 assert.equal(rooms,(kinds.length+1)*60)
})
test('the drawn furniture, pictures, curtains and window never run into each other',()=>{
 for(let n=-1;n<kinds.length;n++)for(const mode of [0,1,2])for(const right of [false,true]){
 const room={...n<0?example:templateRoom(n,whole),mode,right},root=new Group(),objects=[]
 const model=buildInterior(room,placements(room),root,{objects})
 model.moves.forEach(fn=>fn(1));root.updateMatrixWorld(true)
 const things=objects.map(o=>[o.userData.label||room.items.find(t=>t.id===o.userData.id).kind,new Box3().setFromObject(o,true)])
 root.traverse(o=>{if(o.userData.hang)things.push([o.userData.hang,new Box3().setFromObject(o,true)])})
 for(const [name,b] of things)b.expandByScalar(-.8)
 for(let i=0;i<things.length;i++)for(let j=i+1;j<things.length;j++)assert.ok(!things[i][1].intersectsBox(things[j][1]),room.name+' '+mode+': '+things[i][0]+' runs into '+things[j][0])
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
})
test('rooms people make up themselves stay legal, and touch only when there is no space',()=>{
 let seed=41;const rnd=()=>(seed=seed*16807%2147483647)/2147483647,pick=a=>a[Math.floor(rnd()*a.length)]
 let touching=0,made=0
 for(let k=0;k<250;k++){
 const kindsHere=Array.from({length:2+Math.floor(rnd()*6)},()=>pick(['bed','desk','chair','sofa','table','wardrobe','shelf','plant','lamp','nightstand','drawers','crib']))
 const room={size:[280+Math.round(rnd()*300),280+Math.round(rnd()*260),270],theme:0,mode:k%3,door:85,right:rnd()>.5,items:kindsHere.map(whole)}
 const list=placements(room)
 for(const b of list)assert.ok(clear(room,b,list),'illegal '+b.kind)
 if(list.length<room.items.length)continue
 made++
 if(list.some(a=>list.some(b=>a.id<b.id&&!together(a,b)&&apart(a,b)<5)))touching++
 }
 assert.ok(made>120,'made '+made)
 assert.ok(touching/made<.12,touching+' of '+made+' touch')
})

test('a wardrobe never has a bed standing in front of it when the room has another wall',()=>{
 for(const doors of [0,2,3])for(const w of [140,150]){
 const room={size:[335,335,270],theme:0,mode:0,door:85,right:false,items:[{...whole('bed',1),size:[193,208,110]},{...whole('wardrobe',2),size:[w,60,210],doors}]},list=placements(room)
 if(list.length<2)continue
 const [bed,b]=[list.find(q=>q.kind==='bed'),list.find(q=>q.kind==='wardrobe')]
 const ahead=b.r%2?{x:b.r===1?b.x+b.w:b.x-75,z:b.z,w:75,d:b.d}:{x:b.x,z:b.r?b.z-75:b.z+b.d,w:b.w,d:75}
 const over=b.r%2?Math.min(ahead.z+ahead.d,bed.z+bed.d)-Math.max(ahead.z,bed.z):Math.min(ahead.x+ahead.w,bed.x+bed.w)-Math.max(ahead.x,bed.x)
 assert.ok(!overlaps(ahead,bed)||over<w*.25,'bed in front, '+doors+' doors, '+w+' cm')
 }
})
test('an open sliding wardrobe shows its inside',()=>{
 const g=new Group(),item={...whole('wardrobe',1),size:[150,60,210],doors:0},root=new Group()
 const model=buildInterior({size:[335,335,270],theme:0,mode:0,door:85,right:false,items:[item]},[{...bounds(item,3,3,0),kind:'wardrobe'}],root,{objects:[g]})
 let slides=0;root.traverse(o=>{if(o.userData.slide)slides++})
 assert.equal(slides,1)
})
import {makeAim,sight,between,depthAt,chooseRange} from './aim.js'
import {makeScene} from './check-scene.js'
// Aim at one spot, hold it, tap, move across, tap again.
function tapeRun(options,from,to,eyeA,eyeB){
 const scene=makeScene(options),aim=makeAim(),raw=[]
 let now=1000,normal=null
 const step=(eye,to)=>{
 const v=scene.look(eye,to),view={projectionMatrix:v.projectionMatrix,transform:{matrix:v.matrix}},ray=sight(view)
 const p=aim.update(now,ray,v.hits.map(h=>h.t),v.read)
 const flat=p&&v.hits.find(h=>between(v.at(h.t),p)<.05)
 normal=flat?{x:flat.n[0],y:flat.n[1],z:flat.n[2]}:null
 raw.push(v.hits[0]?v.at(v.hits[0].t):null);now+=33
 return p
 }
 const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
 for(let i=0;i<30;i++)step(eyeA,from)
 const a=aim.pick(now),rawA=raw.at(-1);aim.hold(a,normal)
 let worst=0
 for(let i=0;i<=60;i++){
 const t=i/60,p=step(mix(eyeA,eyeB,t),mix(from,to,t))
 if(p&&i>12)worst=Math.max(worst,Math.abs(between(a,p)-between(from,mix(from,to,t)))*100)
 }
 for(let i=0;i<30;i++)step(eyeB,to)
 return {cm:between(a,aim.pick(now))*100,raw:raw.at(-1)&&rawA?between(rawA,raw.at(-1))*100:0,worst}
}
test('the live tape holds steady along a thin desk edge',()=>{
 const from={x:-.595,y:.748,z:-1.203},to={x:.595,y:.748,z:-1.203}
 let bad=0,jump=0,old=0
 for(let seed=1;seed<=60;seed++){
 const r=tapeRun({seed:seed*7919},from,to,{x:-.4,y:1.35,z:-.35},{x:.4,y:1.35,z:-.35})
 bad=Math.max(bad,Math.abs(r.cm-119));jump=Math.max(jump,r.worst);old=Math.max(old,Math.abs(r.raw-119))
 }
 console.log('desk edge: end error',bad.toFixed(1),'worst while moving',jump.toFixed(1),'old way',old.toFixed(1))
 assert.ok(bad<4,'end '+bad);assert.ok(jump<12,'moving '+jump);assert.ok(old>20)
})
test('the live tape still works on phones with no depth',()=>{
 const from={x:-.55,y:.75,z:-1.24},to={x:.55,y:.75,z:-1.24}
 let bad=0
 for(let seed=1;seed<=60;seed++)bad=Math.max(bad,Math.abs(tapeRun({seed:seed*104729,depth:false},from,to,{x:-.4,y:1.35,z:-.35},{x:.4,y:1.35,z:-.35}).cm-110))
 console.log('no depth: end error',bad.toFixed(1))
 assert.ok(bad<4,'end '+bad)
})
test('the live tape reads a height from the floor up',()=>{
 let bad=0
 for(let seed=1;seed<=40;seed++)bad=Math.max(bad,Math.abs(tapeRun({seed:seed*31337},{x:.58,y:.02,z:-1.2},{x:.58,y:.74,z:-1.2},{x:.4,y:1.2,z:-.1},{x:.4,y:1.2,z:-.1}).cm-72))
 console.log('height: end error',bad.toFixed(1))
 assert.ok(bad<5,'end '+bad)
})
test('depth on an edge picks the near thing, and hits must agree with it',()=>{
 assert.equal(depthAt((u)=>u<.5?1:3,.5,.5),1)
 assert.equal(depthAt(()=>0,.5,.5),null)
 assert.equal(chooseRange([3.2,1.02],1,null),1.02)
 assert.equal(chooseRange([3.2],1,null),1)
 assert.equal(chooseRange([3.2],null,1.1),1.1)
 assert.equal(chooseRange([],null,null),null)
})

import {whyNot as missWhy,widestFit as missWidest} from './layout.js'
import {windowPlace as glassAt} from './design.js'
test('the example wardrobe clearly fails, faces you and stays off the window',()=>{
 const room={size:[305,305,270],theme:0,mode:0,door:85,right:false,ask:2,items:[{id:1,kind:'bed',name:'Bed',size:[193,208,110]},{id:2,kind:'wardrobe',name:'Wardrobe',size:[150,60,210],doors:3}]}
 const why=missWhy(room,room.items[1])
 assert.deepEqual([why.why,why.need,why.have],['opening',90,52])
 assert.ok(why.near.b.r<2)
 assert.equal(missWidest(room,room.items[1]),110)
 const list=[...why.near.list,why.near.b],glass=glassAt(room,list),b=why.near.b
 const reach=glass.w/2+22
 assert.ok(b.x>=glass.x+reach||b.x+b.w<=glass.x-reach)
})
test('curtains never hang behind tall furniture in any arrangement',()=>{
 for(const W of [305,335,400,470])for(const mode of [0,1,2]){
 const room={size:[W,335,270],theme:0,mode,door:85,right:false,items:[{id:1,kind:'bed',name:'Bed',size:[153,204,110]},{id:2,kind:'wardrobe',name:'Wardrobe',size:[120,60,210],doors:2}]}
 const list=placements(room),glass=glassAt(room,list)
 if(!glass)continue
 for(const b of list.filter(b=>b.kind==='wardrobe'&&b.z<40))assert.ok(b.x>=glass.x+glass.w/2+20||b.x+b.w<=glass.x-glass.w/2-20,W+' '+mode)
 }
})

import {differs as looksNew,reachable as canReach} from './design.js'
test('the three layout buttons give three different rooms in every template',()=>{
 for(let n=0;n<kinds.length;n++){
 const lists=[0,1,2].map(mode=>placements({...templateRoom(n,whole),mode}))
 for(const [a,b] of [[0,1],[0,2],[1,2]])assert.ok(looksNew(lists[a],lists[b]),kinds[n]+' '+a+' '+b)
 for(const mode of [1,2])assert.equal(canReach({...templateRoom(n,whole),mode},lists[mode]).length,0,kinds[n])
 }
})
test('the window sits clear above a headboard',()=>{
 for(let n=-1;n<kinds.length;n++)for(const mode of [0,1,2]){
 const room={...n<0?{size:[305,305,270],theme:0,door:85,items:[{...whole('bed',1),size:[193,208,110]},{...whole('wardrobe',2),size:[110,60,210],doors:2}]}:templateRoom(n,whole),mode},root=new Group(),objects=[],list=placements(room)
 buildInterior(room,list,root,{objects});root.updateMatrixWorld(true)
 let glass=null;root.traverse(o=>{if(o.userData.hang==='window')glass=new Box3().setFromObject(o,true)})
 if(glass)for(const b of list.filter(b=>b.kind==='bed'&&b.z<45)){
 const h=room.items.find(t=>t.id===b.id).size[2]
 if(b.x<glass.max.x&&b.x+b.w>glass.min.x)assert.ok(glass.min.y-h>=15,room.name+' '+mode+' '+(glass.min.y-h))
 }
 root.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
 }
})
