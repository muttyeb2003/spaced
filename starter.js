import {catalog,bounds} from './layout.js'

// Centimetres. Each piece uses the same editable catalogue and rotations as the studio.
function room(uid,name,use,x,z,w,d,theme,floor,pieces,finish={}){
 const items=[],manual=[]
 for(const [kind,left,back,r=0,custom={}] of pieces){
 const [label,width,depth,height]=catalog[kind]
 const item={id:items.length,kind,name:label,size:[width,depth,height],style:0,...custom}
 items.push(item)
 manual.push({...bounds(item,left,back,r),kind})
 }
 return {uid,name,use,x,z,size:[w,d,270],theme,floor,mode:0,door:0,items,manual,...finish}
}
function bedroom(uid,name,x,z,w,d,theme,style){
 return room(uid,name,'Bedroom',x,z,w,d,theme,0,[
 ['bed',107,8,0,{style}],['nightstand',55,10],['nightstand',266,10],
 ['wardrobe',w-66,10,3],['plant',8,d-58],['desk',w-136,d-68,2],['chair',w-102,d-128]
 ],{rug:true,center:67,win:25})
}
function floor(upper){
 const k=upper?10:0
 const rooms=upper?[
 bedroom(11,'Main bedroom',0,0,500,420,0,2),
 bedroom(12,'Bedroom 2',500,0,500,420,3,1),
 room(13,'Study','Study',0,570,400,350,2,1,[
 ['gaming',8,56,1],['chair',94,105,3],['shelf',303,10],['sofa',174,249,2],['plant',9,292],['lamp',120,290]
 ],{rug:true})
 ]:[
 room(1,'Living room','Living',0,0,500,420,0,0,[
 ['sofa',104,15],['sofa',12,115,1,{color:'#d49360'}],['lamp',28,29],
 ['table',150,155,0,{name:'Coffee table',size:[112,60,40]}],['plant',435,14],
 ['shelf',348,378,2],['plant',14,355],['chair',326,140,3]
 ],{rug:true,win:44,center:47}),
 room(2,'Kitchen','Kitchen',500,0,500,420,2,2,[
 ['fridge',8,8],['counter',83,8],['sink',173,8],['counter',235,8],['counter',325,8],
 ['counter',431,145,3],['counter',431,235,3],['plant',440,350],
 ['table',149,222,1],['chair',92,229,1],['chair',92,293,1],['chair',235,229,3],['chair',235,293,3]
 ],{center:42,win:34}),
 room(3,'Guest room','Bedroom',0,570,400,350,2,0,[
 ['bed',107,137,2],['nightstand',53,297,2],['nightstand',267,297,2],
 ['wardrobe',331,15,3],['plant',8,8],['lamp',350,290]
 ],{rug:true})
 ]
 rooms.push(
 room(k+4,'Washroom','Bathroom',400,570,260,350,3,2,[
 ['shower',9,250,2],['toilet',148,269,2],['sink',202,96,3],['plant',9,12]
 ]),
 room(k+5,'Stairs','Stairwell',660,570,340,350,0,0,[
 ['stairs',231,22,0,{size:[95,280,270]}],['plant',12,286],['shelf',9,56,1]
 ],upper?{}:{door:95,offset:94}),
 room(k+6,upper?'Landing':'Hall','Hall',0,420,1000,150,0,1,[
 ['plant',8,51],['plant',945,49]
 ]))
 // The central corridor serves every room. Close shared side walls for privacy.
 const doors={}
 for(const [a,b,width] of [[1,2,upper?0:210],[3,4,0],[4,5,0],[1,6,upper?105:200],[2,6,115],[5,6,125]]){
 doors[(k+a)+'-'+(k+b)]={width,offset:50}
 }
 return {label:upper?'Upper floor':'Ground floor',rooms,doors,width:75,side:'either',start:upper?11:3}
}
export const starterHouse=()=>[floor(false),floor(true)]
