export function turns([w,d,h],up=false){
 return [[w,d,h],[d,w,h],...up?[]:[[w,h,d],[h,w,d],[h,d,w],[d,h,w]]].filter((v,i,a)=>a.findIndex(t=>String(t)==String(v))===i)
}
export const vol=d=>d[0]*d[1]*d[2]
export const end=(b,i)=>b.p[i]+b.d[i]
export function valid(b,list,space){
 if(b.p.some((x,i)=>x<0||end(b,i)>space[i]))return false
 let area=0
 for(let t of list){
 let [w,d,h]=b.p.map((x,i)=>Math.min(end(t,i),end(b,i))-Math.max(x,t.p[i]))
 if(w>0&&d>0){
 if(h>0)return false
 if(end(t,2)===b.p[2]){
 if(t.fragile)return false
 area+=w*d
 }
 }
 }
 return !b.p[2]||area===b.d[0]*b.d[1]
}
export function grams(item){
 return Math.round((item.kg||0)*1000)
}
// Fast greedy pass. Kept as the first attempt and as the fallback for big loads.
function greedy(items,space,limitKg=0){
 let best=[],score=-1
 for(let mode=0;mode<(limitKg?7:6);mode++){
 let weight=0,list=[],order=items.slice()
 let key=t=>[vol(t.d),t.d[0]*t.d[1],Math.max(...t.d),-vol(t.d),t.d[2],0,-grams(t)][mode]
 order.sort((a,b)=>Number(a.fragile)-Number(b.fragile)||key(b)-key(a))
 for(let t of order){
 if(limitKg&&weight+grams(t)>Math.round(limitKg*1000))continue
 let axes=space.map((_,i)=>[...new Set([0,...list.map(b=>end(b,i))])].sort((a,b)=>a-b))
 let chosen
 outer:for(let z of axes[2])for(let y of axes[1])for(let x of axes[0]){
 for(let d of t.lock?[t.d]:turns(t.d,t.up)){
 let b={...t,d,p:[x,y,z]}
 if(valid(b,list,space)){chosen=b;break outer}
 }}
 if(chosen){list.push(chosen);weight+=grams(t)}
 }
 let n=list.length+list.reduce((s,b)=>s+vol(b.d),0)/vol(space)*.5
 if(n>score){score=n;best=list}
 if(best.length===items.length)break
 }
 return best
}
const clock=()=>globalThis.performance?.now()??Date.now()
const cheapest=list=>list.reduce((sum,b)=>sum+vol(b.d),0)
// Every order, every turn and every corner, until one works or time runs out.
// Returns the best list found and whether the search finished, so the app only
// says "doesn't fit" when it has really looked everywhere.
function search(items,space,limitKg,until){
 const room=vol(space),limit=limitKg?Math.round(limitKg*1000):Infinity
 const same=items.map(t=>[...t.d].sort((a,b)=>a-b).join()+[t.up,t.fragile,t.lock,t.kg||0].join())
 const shapes=items.map(t=>(t.lock?[t.d]:turns(t.d,t.up)).filter(d=>d.every((v,i)=>v<=space[i])))
 const seen=new Set()
 let best=[],finished=true,tested=0
 const better=list=>list.length>best.length||list.length===best.length&&cheapest(list)>cheapest(best)
 function place(left,list,used,weight){
 if(better(list))best=list.slice()
 if(!left.length||!finished)return
 if(list.length+left.length<best.length)return
 const key=list.map(b=>same[b.at]+b.p+b.d).sort().join('|')
 if(seen.has(key))return
 seen.add(key)
 const ends=space.map((_,i)=>[...new Set([0,...list.map(b=>end(b,i))])].sort((a,b)=>a-b))
 const tried=new Set()
 for(const n of left){
 if(tried.has(same[n]))continue
 tried.add(same[n])
 const t=items[n],size=vol(t.d),heavy=weight+grams(t)
 if(used+size>room||heavy>limit)continue
 for(const d of shapes[n])for(const z of ends[2])for(const y of ends[1])for(const x of ends[0]){
 if(!(++tested&127)&&clock()>until)finished=false
 if(!finished)return
 const b={...t,d,p:[x,y,z],at:n}
 if(!valid(b,list,space))continue
 list.push(b)
 place(left.filter(m=>m!==n),list,used+size,heavy)
 list.pop()
 if(best.length===items.length)return
 }
 }
 }
 const order=items.map((_,i)=>i).sort((a,b)=>Number(!!items[a].fragile)-Number(!!items[b].fragile)||vol(items[b].d)-vol(items[a].d))
 place(order,[],0,0)
 return {list:best.map(({at,...b})=>b),finished}
}
// Quick random starts: big things roughly first, each box in the lowest, then
// furthest back spot. Finds good loads when there are too many bags to try
// every arrangement. The seed is fixed, so the same bags always get the same answer.
function shuffled(items,space,limitKg,until){
 let seed=20261225,best=[]
 const random=()=>(seed=Math.imul(seed^seed>>>15,2246822519)+1013904223>>>0)/4294967296
 const limit=limitKg?Math.round(limitKg*1000):Infinity
 while(clock()<until){
 const order=items.map(t=>[t,vol(t.d)*(.35+random())*(t.fragile?.05:1)]).sort((a,b)=>b[1]-a[1]).map(q=>q[0])
 const across=random()<.5,list=[]
 let weight=0
 for(const t of order){
 if(weight+grams(t)>limit)continue
 const ends=space.map((_,i)=>[...new Set([0,...list.map(b=>end(b,i))])].sort((a,b)=>a-b))
 let pick=null,score=Infinity
 for(const d of t.lock?[t.d]:turns(t.d,t.up)){
 const flat=random()*14
 for(const z of ends[2])for(const y of ends[1])for(const x of ends[0]){
 const cost=(z+d[2])*3+(across?x*.6+y:y*.6+x)+flat
 if(cost<score){
 const b={...t,d,p:[x,y,z]}
 if(valid(b,list,space)){pick=b;score=cost}
 }
 }
 }
 if(pick){list.push(pick);weight+=grams(t)}
 }
 if(list.length>best.length||list.length===best.length&&cheapest(list)>cheapest(best))best=list
 if(best.length===items.length)break
 }
 return best
}
// Boxes go down before whatever rests on them, and back before front.
const loading=list=>list.slice().sort((a,b)=>a.p[2]-b.p[2]||a.p[1]-b.p[1]||a.p[0]-b.p[0])
export function solve(items,space,limitKg=0,ms=320){
 let best=greedy(items,space,limitKg),sure=true
 const done=()=>best.length===items.length
 const consider=list=>{if(list.length>best.length||list.length===best.length&&cheapest(list)>cheapest(best))best=loading(list)}
 if(!done()&&items.length>5)consider(shuffled(items,space,limitKg,clock()+ms*.6))
 if(!done()){
 const {list,finished}=search(items,space,limitKg,clock()+ms*(items.length>5?.4:1))
 consider(list);sure=finished
 }
 return {list:best,sure:sure||done()}
}
export const pack=(items,space,limitKg=0)=>solve(items,space,limitKg).list
export function reason(item,space){
 const fits=d=>d.every((v,i)=>v<=space[i])
 if((item.lock?[item.d]:turns(item.d,item.up)).some(fits))return 'No placement found'
 return turns(item.d).some(fits)?'Orientation restricted':'Too large for this space'
}
export function clearance(boxes,space){
 return space.map((limit,i)=>limit-Math.max(0,...boxes.map(b=>end(b,i))))
}
export function layoutValid(boxes,space){
 return boxes.every((b,i)=>valid(b,boxes.filter((_,j)=>j!==i),space))
}
