// size, style, floor, pieces and extras for each ready-made room.
const coffee={name:'Coffee table',size:[110,60,42]}
const king={name:'King bed',size:[183,212,112]}
const list=[
 ['Study',[380,340],0,0,'desk chair shelf shelf plant lamp',{pref:3,rug:true}],
 ['Gaming',[430,370],9,3,'gaming chair sofa shelf lamp',{pref:2,led:'#8764ed'}],
 ['Nursery',[370,350],7,0,'crib drawers chair lamp plant',{rug:true}],
 ['Pet friendly',[460,400],6,0,['sofa',['table',coffee],'pet','shelf','plant'],{rug:true}],
 ['Guest suite',[430,390],3,1,'bed nightstand nightstand wardrobe lamp',{pref:4,rug:true}],
 ['Kitchen',[440,400],6,2,['fridge','counter','counter','counter',['table',{size:[120,75,75]}],'chair','chair','chair','chair'],{}],
 ['Family lounge',[500,440],2,0,['sofa','sofa',['table',coffee],'shelf','plant','lamp'],{rug:true}],
 ['Accessible bedroom',[500,450],0,0,'bed nightstand nightstand wardrobe',{mode:2,door:100}],
 ['Main bedroom',[480,430],4,1,[['bed',king],'nightstand','nightstand','wardrobe','drawers','plant'],{rug:true}],
 ['Dining room',[450,400],5,1,[['table',{size:[180,90,75]}],'chair','chair','chair','chair','chair','chair','drawers','plant'],{rug:true}],
 ['Drawing room',[560,460],8,1,['sofa','sofa',['table',coffee],'chair','drawers','plant','lamp'],{rug:true}],
 ['Kids’ room',[400,370],3,0,'bunk desk chair drawers plant',{rug:true}]
]
export const kinds=list.map(t=>t[0])
export function templateRoom(n,item){
 const [name,[w,d],theme,floor,pieces,extra]=list[n]
 return {name,size:[w,d,270],theme,floor,mode:0,door:85,right:false,pref:0,rug:false,
 items:(typeof pieces==='string'?pieces.split(' '):pieces).map((p,id)=>typeof p==='string'?item(p,id):{...item(p[0],id),...p[1]}),...extra}
}
