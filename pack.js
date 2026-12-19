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
export function pack(items,space,limitKg=0){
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
