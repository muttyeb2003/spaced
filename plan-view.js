import {lengthText,dimensions} from './units.js'
import {doorPlan} from './doors.js'
import {sunPatch} from './lifestyle.js'
import {doorZone,workingZone} from './layout.js'
import {palettes} from './palettes.js'
import {rugSpot,windowPlace} from './design.js'

function symbol(kind,c){
 const rect=(x,y,w,h,color,r=4)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`
 const white='#fffdf7',oak='#e9c394',dark='#365151'
 const frame=rect(1,1,98,98,c,6)
 switch(kind){
 case 'bed':return rect(1,1,98,98,white)+rect(1,1,98,5,dark,2)+rect(6,9,42,17,white)+rect(52,9,42,17,white)+rect(1,29,98,70,c)+rect(1,76,98,10,'#fce6ba',1)
 case 'desk':return rect(1,1,98,98,oak)+rect(29,8,42,12,dark)+rect(45,20,10,9,dark)+rect(34,70,32,15,white)+rect(72,72,7,11,white)+rect(6,9,15,28,white)
 case 'chair':return rect(6,7,88,90,c,21)+rect(3,3,94,20,dark,10)
 case 'sofa':return frame+rect(12,22,37,74,white)+rect(51,22,37,74,white)+rect(6,3,88,18,c)
 case 'table':return rect(1,1,98,98,oak,14)+rect(6,6,88,88,'#f5d7ae',13)
 case 'plant':return '<circle cx="50" cy="50" r="46" fill="#f4dfbd"/>'+Array.from({length:8},(_,i)=>`<ellipse cx="50" cy="28" rx="13" ry="24" transform="rotate(${i*45} 50 50)" fill="${i%2?'#77b78a':'#397d68'}"/>`).join('')
 case 'drawers':case 'wardrobe':case 'nightstand':return rect(1,1,98,98,oak)+rect(4,6,44,87,white)+rect(52,6,44,87,white)
 case 'shelf':return frame+Array.from({length:7},(_,i)=>rect(4+13*i,8,11,84,i%2?white:oak,1)).join('')
 default:return frame
 }
}
export function planSVG(room,list,selected,esc,miss=null){
 const [W,D]=room.size,u=Math.max(W,D)/440,e=doorZone(room),ink='#244344',c=palettes[room.theme][1]
 const mat=room.rug&&rugSpot(room,list),glass=windowPlace(room,list)
 const text=(x,y,s,f=15*u)=>`<text x="${x}" y="${y}" font-size="${f}" text-anchor="middle" dominant-baseline="central" font-weight="700" fill="${ink}">${s}</text>`
 const axis=(l)=>`<path d="M0 ${-16*u}h${l}M0 ${-22*u}v${12*u}M${l} ${-22*u}v${12*u}" stroke="#65817c" stroke-width="${1.3*u}"/><rect x="${l/2-43*u}" y="${-29*u}" width="${86*u}" height="${25*u}" rx="${8*u}" fill="#e7f0ed"/>${text(l/2,-16*u,lengthText(l))}`
 const zones=list.map(b=>{
 const q=workingZone(b,room)
 if(!q)return ''
 return `<rect data-working="${b.id}" x="${q.x}" y="${q.z}" width="${q.w}" height="${q.d}" opacity="${selected===b.id?1:.36}" fill="#00aa89" fill-opacity=".24" stroke="#007f73" stroke-width="${1.8*u}" stroke-dasharray="5 4" pointer-events="none"><title>${q.label} · ${lengthText(q.distance)}</title></rect>`
 }).join('')
 const shapes=list.map(b=>{
 const t=room.items.find(t=>t.id===b.id),[w,d]=t.size
 const f=Math.min(15*u,b.w/Math.max(3,t.name.length*.72+1),b.d*.29)
 const label=f>9*u&&t.kind!=='plant'?text(b.w/2,b.d*.52,esc(t.name),f):''
 return `<g data-move="${b.id}" transform="translate(${b.x} ${b.z})"><title>${esc(t.name)} · ${dimensions([b.w,b.d])}</title>
 <rect width="${b.w}" height="${b.d}" fill="transparent"/>
 <g transform="translate(${b.w/2} ${b.d/2}) rotate(${-b.r*90}) scale(${w/100} ${d/100}) translate(-50 -50)" stroke="${ink}" stroke-width="${Math.min(3,125*u/Math.min(w,d))}">${symbol(t.kind,t.color||c)}</g>
 ${label}<rect class="focusRing" width="${b.w}" height="${b.d}" rx="${5*u}" fill="none" stroke="${b.id===selected?'#007f73':'none'}" stroke-width="${4*u}"/></g>`
 }).join('')
 let trouble=''
 if(miss){
 const b=miss.b,item=room.items.find(t=>t.id===b.id)
 if(miss.zone){
 const free=Math.max(0,Math.min(miss.have,miss.zone.distance)),need=miss.zone.distance
 const cut=(from,to)=>b.r===0?[b.x,b.z+b.d+from,b.w,to-from]:b.r===2?[b.x,b.z-to,b.w,to-from]:b.r===1?[b.x+b.w+from,b.z,to-from,b.d]:[b.x-to,b.z,to-from,b.d]
 const area=([x,z,w,d],style)=>`<rect x="${x}" y="${z}" width="${w}" height="${d}" ${style}/>`
 trouble+=area(cut(0,free),'fill="#ffb648" fill-opacity=".4"')+area(cut(free,need),'class="clash" fill="#e0391b" fill-opacity=".62"')
 }
 trouble+=`<rect x="${b.x}" y="${b.z}" width="${b.w}" height="${b.d}" rx="3" fill="#fbd3c5" stroke="#a83415" stroke-width="${3*u}" stroke-dasharray="${8*u} ${5*u}"/>${text(b.x+b.w/2,b.z+b.d/2,esc(item.name),Math.min(15*u,b.w/Math.max(3,item.name.length*.72+1)))}`
 trouble=`<g pointer-events="none">${trouble}</g>`
 }
 return `<svg xmlns="http://www.w3.org/2000/svg" font-family="M,Arial,sans-serif" viewBox="${-36*u} ${-36*u} ${W+46*u} ${D+46*u}">
 <defs><pattern id="squares" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M25 0H0V25" stroke="#dce6e2" fill="none" stroke-width="${u}"/></pattern></defs>
 ${axis(W)}<g transform="translate(0 ${D}) rotate(-90)">${axis(D)}</g>
 <rect width="${W}" height="${D}" fill="#fffef9" stroke="${ink}" stroke-width="${9*u}"/><rect width="${W}" height="${D}" fill="url(#squares)"/>
 ${!glass?'':`<path d="M${glass.x-glass.w/2} 0h${glass.w}" stroke="${room.blinds?'#9c8979':'#72cbe8'}" stroke-width="${8*u}"/>`}
 ${mat?`<rect x="${mat.x}" y="${mat.z}" width="${mat.w}" height="${mat.d}" rx="3" fill="#f9e7c6" stroke="#d6b27f" stroke-dasharray="6 4"/>`:''}
 ${room.door?`<rect data-clearance="" x="${e.x}" y="${e.z}" width="${e.w}" height="${e.d}" fill="#e99a3c" fill-opacity=".17" stroke="#bc6929" stroke-width="${1.3*u}" stroke-dasharray="5 4" pointer-events="none"/>`:''}
 ${doorPlan(room,u)}
 ${sunPatch(room)}${zones}${shapes}${trouble}</svg>`
}
