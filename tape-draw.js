import {Matrix4,Vector4} from 'three'
// Draws the tape over the camera picture. Points live in the room, so they are
// projected again on every frame.
export function strip(canvas){
 const c=canvas.getContext('2d'),vp=new Matrix4(),eye=new Matrix4(),a=new Vector4(),b=new Vector4()
 let W=0,H=0
 const size=()=>{
 W=canvas.clientWidth;H=canvas.clientHeight
 const s=Math.min(devicePixelRatio||1,2.5)
 canvas.width=W*s;canvas.height=H*s;c.setTransform(s,0,0,s,0,0)
 }
 size()
 const watch=new ResizeObserver(size);watch.observe(canvas)
 const put=(v,p)=>v.set(p.x,p.y,p.z,1).applyMatrix4(vp)
 const px=v=>({x:(1+v.x/v.w)*W/2,y:(1-v.y/v.w)*H/2})
 function segment(p,q){
 put(a,p);put(b,q)
 if(a.w<.04&&b.w<.04)return null
 if(a.w<.04)a.lerp(b,(.04-a.w)/(b.w-a.w))
 if(b.w<.04)b.lerp(a,(.04-b.w)/(a.w-b.w))
 return [px(a),px(b)]
 }
 function dot(p,r,fill='#fff'){
 put(a,p);if(a.w<.04)return
 const s=px(a);c.beginPath();c.arc(s.x,s.y,r,0,7);c.fillStyle=fill;c.shadowColor='#0008';c.shadowBlur=6;c.fill();c.shadowBlur=0
 }
 function tag(s,text,big){
 // Keep the number on the part of the line that is on screen, off the buttons.
 const x0=(s[0].x+s[1].x)/2,y0=(s[0].y+s[1].y)/2
 c.font=(big?'800 21px':'750 16px')+' Manrope,system-ui,sans-serif'
 const w=c.measureText(text).width+(big?30:22),h=big?40:31
 const x=Math.min(W-w/2-10,Math.max(w/2+10,x0)),y=Math.min(H*.66,Math.max(92,y0-(big?34:0)))
 c.fillStyle='#fff';c.shadowColor='#0007';c.shadowBlur=9;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,h/2);c.fill();c.shadowBlur=0
 c.fillStyle='#10231f';c.textAlign='center';c.textBaseline='middle';c.fillText(text,x,y+1)
 }
 function rule(p,q,live){
 const s=segment(p,q);if(!s)return null
 c.lineCap='round';c.setLineDash(live?[1,9]:[])
 c.strokeStyle='#0a1c188c';c.lineWidth=live?7:8;c.beginPath();c.moveTo(s[0].x,s[0].y);c.lineTo(s[1].x,s[1].y);c.stroke()
 c.strokeStyle=live?'#fff':'#ffd84d';c.lineWidth=live?4.5:4;c.stroke();c.setLineDash([])
 if(!live){
 // A tick every 10 cm, like a real tape.
 const L=Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),n=Math.floor(L*10)
 const dx=s[1].x-s[0].x,dy=s[1].y-s[0].y,l=Math.hypot(dx,dy)||1
 if(n<80&&l/Math.max(1,n)>7){
 c.strokeStyle='#ffd84d';c.lineWidth=2
 for(let i=1;i<=n;i++){
 const t=i/10/L;if(t>=1)break
 put(a,{x:p.x+(q.x-p.x)*t,y:p.y+(q.y-p.y)*t,z:p.z+(q.z-p.z)*t});if(a.w<.04)continue
 const m=px(a),k=i%5?5:9;c.beginPath();c.moveTo(m.x-dy/l*k,m.y+dx/l*k);c.lineTo(m.x+dy/l*k,m.y-dx/l*k);c.stroke()
 }
 }
 }
 return s
 }
 function draw(view,s){
 c.clearRect(0,0,W,H)
 if(!view)return
 vp.fromArray(view.projectionMatrix).multiply(eye.fromArray(view.transform.inverse.matrix))
 const tags=[]
 for(const [i,l] of s.lines.entries()){
 const g=rule(l.a.p,l.b.p,false)
 if(g)tags.push([g,s.label(l.cm),i===s.lines.length-1&&!s.start])
 }
 for(const l of s.lines){dot(l.a.p,6);dot(l.b.p,6)}
 if(s.start&&s.end){
 const g=rule(s.start.p,s.end,true)
 if(g&&s.live>=1.5)tags.push([g,s.label(s.live),true])
 dot(s.start.p,7)
 }
 for(const t of tags)tag(...t)
 // The ring: open while looking, whole when it has a spot, filled when steady.
 const p=view.projectionMatrix,x=(1-p[8])*W/2,y=(1+p[9])*H/2,on=s.state!=='looking',still=s.state==='steady'||s.state==='snap'
 c.lineWidth=3;c.strokeStyle='#0a1c1899';c.beginPath();c.arc(x,y,25,0,7);c.stroke()
 c.strokeStyle=still?'#7ef0c6':'#fff';c.lineWidth=2.5
 for(const k of on?[[0,6.284]]:[[.4,2.7],[3.5,5.9]]){c.beginPath();c.arc(x,y,24,...k);c.stroke()}
 if(on){c.beginPath();c.arc(x,y,s.state==='snap'?9:4.5,0,7);c.fillStyle=still?'#7ef0c6':'#fff';c.shadowColor='#000a';c.shadowBlur=5;c.fill();c.shadowBlur=0}
 }
 draw.dispose=()=>watch.disconnect()
 return draw
}
