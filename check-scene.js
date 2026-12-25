// A made-up room for testing the live tape: a desk 120 cm wide and 75 cm high,
// a wall behind it and a floor. It misbehaves the way a real phone does: hands
// shake, depth is noisy, and surfaces are found in the wrong place at edges.
export function makeScene({noise=.012,shake=.0012,seed=1,depth=true,hitMiss=.12}={}){
 let s=seed
 const rnd=()=>(s=(s*16807)%2147483647)/2147483647,wob=()=>rnd()+rnd()+rnd()-1.5
 let drift=0
 const desk={x:.6,y:.75,front:-1.2,back:-1.8}
 const boxes=[[[-.6,.71,-1.8],[.6,.75,-1.2]],[[-.6,0,-1.8],[-.56,.71,-1.2]],[[.56,0,-1.8],[.6,.71,-1.2]]]
 function cast(o,d){
 let best=Infinity,n=null
 const take=(t,m)=>{if(t>.05&&t<best){best=t;n=m}}
 take(-o.y/d.y,[0,1,0]);take((-2.4-o.z)/d.z,[0,0,1])
 const O=[o.x,o.y,o.z],D=[d.x,d.y,d.z]
 for(const [lo,hi] of boxes){
 let a=-Infinity,b=Infinity,ax=0
 for(let k=0;k<3;k++){let p=(lo[k]-O[k])/D[k],q=(hi[k]-O[k])/D[k];if(p>q)[p,q]=[q,p];if(p>a){a=p;ax=k}b=Math.min(b,q)}
 if(a<b){const m=[0,0,0];m[ax]=-Math.sign(D[ax]);take(a,m)}
 }
 return best<Infinity?{t:best,n}:null
 }
 const norm=v=>{const l=Math.hypot(v.x,v.y,v.z);return {x:v.x/l,y:v.y/l,z:v.z/l}}
 const cross=(a,b)=>({x:a.y*b.z-a.z*b.y,y:a.z*b.x-a.x*b.z,z:a.x*b.y-a.y*b.x})
 function look(eye,to){
 const e={x:eye.x+wob()*shake,y:eye.y+wob()*shake,z:eye.z+wob()*shake}
 const t={x:to.x+wob()*shake*1.5,y:to.y+wob()*shake*1.5,z:to.z+wob()*shake*1.5}
 const f=norm({x:t.x-e.x,y:t.y-e.y,z:t.z-e.z}),r=norm(cross(f,{x:0,y:1,z:0})),u=cross(r,f)
 const m=[r.x,r.y,r.z,0,u.x,u.y,u.z,0,-f.x,-f.y,-f.z,0,e.x,e.y,e.z,1]
 const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
 const inv=[r.x,u.x,-f.x,0,r.y,u.y,-f.y,0,r.z,u.z,-f.z,0,-dot(r,e),-dot(u,e),dot(f,e),1]
 const P=[3.4,0,0,0,0,1.65,0,0,0,0,-1,-1,0,0,-.02,0]
 const at=k=>({x:e.x+f.x*k,y:e.y+f.y*k,z:e.z+f.z*k})
 // Raw surface hits. On the edge some rays slip under or past the desk.
 const hits=[],slip=rnd()<hitMiss,aim=slip?norm({x:f.x+wob()*.05,y:f.y+(rnd()-.4)*.12,z:f.z}):f
 const h=cast(e,aim)
 if(h)hits.push({t:h.t*(1+wob()*noise*.25),n:h.n})
 // Floor found straight through the desk, as phones do.
 if(rnd()<.3)hits.push({t:-e.y/f.y,n:[0,1,0]})
 // Depth also leans near or far by a few percent for a while.
 drift=Math.max(-.045,Math.min(.045,drift+wob()*.006))
 const lean=1+drift
 const read=depth?(U,V)=>{
 const nx=(2*U-1)/P[0],ny=(1-2*V)/P[5]
 const q={x:f.x+r.x*nx+u.x*ny,y:f.y+r.y*nx+u.y*ny,z:f.z+r.z*nx+u.z*ny},l=Math.hypot(q.x,q.y,q.z)
 const c=cast(e,norm(q));return c?c.t/l*lean*(1+wob()*noise):0
 }:null
 return {matrix:m,inverse:inv,projectionMatrix:P,at,hits,read}
 }
 return {look,desk}
}
