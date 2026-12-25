import * as T from 'three'
import {contact} from './textures.js'
// The whole house is drawn as one batch of boxes. This gives each box soft
// edges, wood grain, cloth and shade near the floor, without any extra models.
export function detailed(material,{rise=0,shade=1}={}){
 material.onBeforeCompile=s=>{
 s.uniforms.rise={value:rise}
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt,vSize,vSide;varying float vHigh;')
 .replace('#include <begin_vertex>',`#include <begin_vertex>
 #ifdef USE_INSTANCING
 vSize=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vHigh=(instanceMatrix*vec4(position,1.)).y;
 #else
 vSize=vec3(1.);vHigh=position.y;
 #endif
 vAt=position*vSize;vSide=abs(normal);`)
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vAt,vSize,vSide;varying float vHigh;uniform float rise;
 float hash(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 {
 vec2 q,h;
 if(vSide.x>.5){q=vAt.zy;h=vSize.zy*.5;}else if(vSide.y>.5){q=vAt.xz;h=vSize.xz*.5;}else{q=vAt.xy;h=vSize.xy*.5;}
 float small=min(h.x,h.y),edge=min(h.x-abs(q.x),h.y-abs(q.y));
 float px=max(fwidth(q.x)+fwidth(q.y),.001),near=clamp(1.4/px,0.,1.);
 vec3 c=diffuseColor.rgb;
 float warm=c.r-c.b,wooden=smoothstep(.10,.2,warm)*smoothstep(.75,.55,c.b)*step(c.b,c.g+.02)*step(c.g,c.r);
 vec2 along=h.x>h.y?q:q.yx;along+=vec2(hash(vSize.xy)*90.,hash(vSize.zx)*60.);
 float g=noise(vec2(along.x*.012,along.y*.55))*.65+noise(vec2(along.x*.03,along.y*1.7))*.35;
 diffuseColor.rgb*=1.+wooden*near*(g-.5)*.26;
 float cloth=1.-wooden;
 diffuseColor.rgb*=1.+cloth*near*(noise(q*2.2)-.5)*.05;
 if(small<90.)diffuseColor.rgb*=mix(.8,1.,smoothstep(0.,min(1.6,small*.6),edge));
 if(rise>0.&&vSide.y<.5&&vSize.y>200.){float y=mod(vHigh+2.,rise);diffuseColor.rgb*=mix(.74,1.,smoothstep(0.,70.,y))*mix(.86,1.,smoothstep(0.,60.,270.-y));}
 }`)
 }
 return material
}
// One soft patch under every piece, drawn together.
export function footShade(spots){
 const map=contact()
 if(!map||!spots.length)return null
 const geo=new T.PlaneGeometry();geo.rotateX(-Math.PI/2)
 const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map,transparent:true,opacity:.5,depthWrite:false}),spots.length)
 const m=new T.Matrix4()
 spots.forEach(({x,y,z,w,d},i)=>mesh.setMatrixAt(i,m.makeScale(w*1.14+18,1,d*1.14+18).setPosition(x,y,z)))
 mesh.renderOrder=1;mesh.raycast=()=>{};mesh.frustumCulled=false
 return mesh
}
