// Smallest enclosing rectangle over sampled floor points, searching one-degree
// orientations. These are observed extents, never inferred hidden walls.
export function floorEstimate(samples){
 if(samples.length<8)return null
 let best,area=Infinity
 for(let angle=0;angle<90;angle++){
 const c=Math.cos(angle*Math.PI/180),s=Math.sin(angle*Math.PI/180)
 let a=Infinity,b=-Infinity,m=Infinity,n=-Infinity
 for(const {x,z} of samples){
 const p=c*x+s*z,q=c*z-s*x
 a=Math.min(a,p);b=Math.max(b,p);m=Math.min(m,q);n=Math.max(n,q)
 }
 const width=b-a,depth=n-m
 if(width*depth<area){area=width*depth;best=[width,depth]}
 }
 return best?.every(d=>d>=.5&&d<=15)?best.map(v=>Math.floor(v*100+1e-7)):null
}
