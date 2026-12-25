import * as T from 'three'
// Small drawn textures. They are near white, so each one takes the colour of
// the piece it is on. Nothing is downloaded.
const cache=new Map()
const drawn=typeof document!=='undefined'
let seed=7
const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
function make(name,w,h,paint,colour=true){
 if(!drawn)return null
 if(cache.has(name))return cache.get(name)
 const c=document.createElement('canvas');c.width=w;c.height=h
 const g=c.getContext('2d')
 if(!g)return null
 seed=7+name.length*31
 paint(g,w,h)
 const t=new T.CanvasTexture(c)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8
 if(colour)t.colorSpace=T.SRGBColorSpace
 cache.set(name,t);return t
}
const grain=(g,w,h)=>{
 g.fillStyle='#f3f0ec';g.fillRect(0,0,w,h)
 for(let i=0;i<150;i++){
 const y=rnd()*h,dark=rnd()
 g.strokeStyle='rgba('+(dark>.5?'70,40,20':'255,250,240')+','+(.05+rnd()*.13)+')';g.lineWidth=.6+rnd()*2.6
 g.beginPath();g.moveTo(0,y)
 const a=rnd()*5,p=rnd()*6
 // Whole waves only, so the edges of the tile meet.
 for(let x=0;x<=w;x+=16)g.lineTo(x,y+Math.sin(x/w*Math.PI*2+p)*a+Math.sin(x/w*Math.PI*6+p)*a*.3)
 g.stroke()
 }
 for(let i=0;i<3;i++){
 const x=w*(.15+rnd()*.7),y=h*(.15+rnd()*.7)
 for(let k=5;k>0;k--){g.strokeStyle='rgba(80,45,20,.1)';g.lineWidth=1.4;g.beginPath();g.ellipse(x,y,k*8,k*2.4,0,0,7);g.stroke()}
 }
}
export const wood=()=>make('wood',512,256,grain)
export const fabric=()=>make('fabric',256,256,(g,w,h)=>{
 g.fillStyle='#f6f5f3';g.fillRect(0,0,w,h)
 for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){
 const v=(x/4+y/4)%2?228:250,n=(rnd()-.5)*22
 g.fillStyle='rgb('+[v+n,v+n,v+n].map(q=>Math.max(0,Math.min(255,q))|0)+')';g.fillRect(x,y,3.3,3.3)
 }
})
export const plaster=()=>make('plaster',256,256,(g,w,h)=>{
 g.fillStyle='#fbfbfa';g.fillRect(0,0,w,h)
 for(let i=0;i<9000;i++){g.fillStyle='rgba('+(rnd()>.5?'60,50,40':'255,255,255')+',.035)';g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}
})
export const stone=()=>make('stone',256,256,(g,w,h)=>{
 g.fillStyle='#f7f7f5';g.fillRect(0,0,w,h)
 for(let i=0;i<9;i++){
 g.strokeStyle='rgba(110,110,120,'+(.05+rnd()*.1)+')';g.lineWidth=.8+rnd()*2
 let x=rnd()*w,y=rnd()*h;g.beginPath();g.moveTo(x,y)
 for(let k=0;k<9;k++){x+=(rnd()-.3)*42;y+=(rnd()-.4)*36;g.lineTo(x,y)}
 g.stroke()
 }
})
// Soft dark patch where a piece meets the floor.
export const contact=()=>make('contact',128,128,(g,w,h)=>{
 const image=g.createImageData(w,h)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const e=v=>{const t=Math.min(1,Math.min(v,127-v)/44);return t*t*(3-2*t)}
 const i=(y*w+x)*4;image.data[i]=30;image.data[i+1]=20;image.data[i+2]=14;image.data[i+3]=255*e(x)*e(y)
 }
 g.putImageData(image,0,0)
})
export const view=night=>make('view'+!!night,256,256,(g,w,h)=>{
 const sky=g.createLinearGradient(0,0,0,h)
 for(const [p,c] of night?[[0,'#14204a'],[.7,'#3a4a86'],[1,'#6a6f9f']]:[[0,'#8cc7ee'],[.6,'#d6eef8'],[1,'#fdf3dc']])sky.addColorStop(p,c)
 g.fillStyle=sky;g.fillRect(0,0,w,h)
 if(night)for(let i=0;i<34;i++){g.fillStyle='rgba(255,255,255,'+(.3+rnd()*.6)+')';g.fillRect(rnd()*w,rnd()*h*.6,1.6,1.6)}
 else for(const [x,y,r] of [[60,64,22],[86,58,28],[116,68,20],[196,104,16],[214,98,20]]){g.fillStyle='rgba(255,255,255,.8)';g.beginPath();g.arc(x,y,r,0,7);g.fill()}
 for(const [y,c] of night?[[196,'#26305c'],[222,'#1a2347']]:[[190,'#a9cfae'],[218,'#7fb288']]){
 g.fillStyle=c;g.beginPath();g.moveTo(0,h)
 for(let x=0;x<=w;x+=8)g.lineTo(x,y+Math.sin(x*.03+y)*13);g.lineTo(w,h);g.fill()
 }
})
export function rug(style,[main,deep,sand],w,d){
 const key='rug'+[style,main,deep,sand,Math.round(w/20),Math.round(d/20)]
 return make(key,512,Math.max(64,Math.min(1024,Math.round(512*d/w))),(g,W,H)=>{
 const u=W/w,frame=(m,c,l)=>{g.strokeStyle=c;g.lineWidth=l*u;g.strokeRect(m*u,m*u,W-2*m*u,H-2*m*u)}
 g.fillStyle=style===1?main:sand;g.fillRect(0,0,W,H)
 if(style===0){ // woven stripes
 for(let y=14;y<d-12;y+=9){g.fillStyle=Math.round(y/9)%3===0?deep:main;g.globalAlpha=.75;g.fillRect(16*u,y*u,W-32*u,(Math.round(y/9)%3===0?1.6:3.4)*u)}
 g.globalAlpha=1;frame(7,deep,1.6)
 }else if(style===1){ // bordered, with a centre medallion
 frame(5,sand,2);frame(11,deep,5);frame(18,sand,1.4)
 const cx=W/2,cy=H/2,R=Math.min(W,H)*.3
 for(const [k,c] of [[1,deep],[.8,sand],[.6,main],[.38,deep],[.2,sand]]){g.fillStyle=c;g.beginPath();g.moveTo(cx,cy-R*k);g.lineTo(cx+R*1.35*k,cy);g.lineTo(cx,cy+R*k);g.lineTo(cx-R*1.35*k,cy);g.fill()}
 for(let x=30;x<w-24;x+=17)for(let y=30;y<d-24;y+=17){if(Math.abs(x*u-cx)/1.35+Math.abs(y*u-cy)<R*1.12)continue;g.fillStyle=(x+y)%2?sand:deep;g.globalAlpha=.7;g.save();g.translate(x*u,y*u);g.rotate(.785);g.fillRect(-2*u,-2*u,4*u,4*u);g.restore();g.globalAlpha=1}
 }else{ // plain wool with a lattice, Moroccan style
 g.strokeStyle=deep;g.globalAlpha=.62;g.lineWidth=1.7*u
 for(let x=-d;x<w+d;x+=30){g.beginPath();g.moveTo(x*u,0);g.lineTo((x+d)*u,H);g.moveTo((x+d)*u,0);g.lineTo(x*u,H);g.stroke()}
 g.globalAlpha=1;frame(4,main,5)
 }
 for(let i=0;i<W*H/26;i++){g.fillStyle='rgba('+(rnd()>.5?'0,0,0':'255,255,255')+',.05)';g.fillRect(rnd()*W,rnd()*H,2.4,1.4)}
 })
}
// Stretch the texture by real size, with the grain along the longer side.
export function fitUV(geo,w,h,d,scale,turn=0){
 const uv=geo.attributes.uv,n=uv.count/6,faces=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]]
 for(let i=0;i<uv.count;i++){
 const [a,b]=faces[Math.floor(i/n)],x=uv.getX(i)*a/scale,y=uv.getY(i)*b/scale
 if(b>a)uv.setXY(i,y+turn,x+turn*1.7);else uv.setXY(i,x+turn,y+turn*1.7)
 }
}
