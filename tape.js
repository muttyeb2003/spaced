import {lengthText,imperial} from './units.js'
import {makeAim,sight,between,openCamera,hitSource,depthReader} from './aim.js'
import {strip} from './tape-draw.js'

// Whole centimetres (half inches). More digits than that would be made up.
export const tidy=cm=>imperial()?Math.round(cm/2.54*2)/2*2.54:cm<30?Math.round(cm*2)/2:Math.round(cm)
const names=['Width','Depth','Height']

// The live tape. Point at one end, tap +, point at the other end, tap +.
export async function liveTape({icon='',done,failed}){
 const root=document.createElement('section')
 root.id='tape'
 root.innerHTML=`<canvas aria-hidden="true"></canvas>
 <div class="tapeTop"><button type="button" data-t="close">Close</button><button type="button" data-t="undo" disabled>Undo</button><button type="button" data-t="clear" disabled>Clear</button></div>
 <div class="tapeBottom"><p class="tapeHint" role="status" aria-live="polite"></p>
 <div class="tapeResult" hidden><strong></strong><span>Save it as</span><div>${names.map((n,i)=>'<button type="button" data-axis="'+i+'" aria-pressed="false">'+n+'<small></small></button>').join('')}</div></div>
 <div class="tapeBar"><span></span><button type="button" class="tapeAdd" data-t="add" aria-label="Add point" disabled><i></i></button><button type="button" class="tapeUse" data-t="use" hidden>Use sizes</button></div></div>`
 document.body.append(root)
 const $=s=>root.querySelector(s),hint=$('.tapeHint'),add=$('.tapeAdd'),result=$('.tapeResult')
 const aim=makeAim(),lines=[],sizes=[null,null,null]
 let session,source,gl,start=null,point=null,normal=null,ended=false,waiting=0,seen=0,since=0,sawDepth=false,snap=null
 const draw=strip($('canvas'))
 const say=text=>{if(hint.textContent!==text)hint.textContent=text}
 const buzz=ms=>{try{navigator.vibrate?.(ms)}catch{}}
 function refresh(){
 const last=lines.at(-1)
 $('[data-t=undo]').disabled=$('[data-t=clear]').disabled=!lines.length&&!start
 result.hidden=!last||!!start
 if(last){
 result.querySelector('strong').textContent=lengthText(tidy(last.cm))
 result.querySelectorAll('[data-axis]').forEach((b,i)=>{
 b.setAttribute('aria-pressed',String(last.axis===i))
 b.querySelector('small').textContent=sizes[i]?lengthText(tidy(sizes[i])):''
 })
 }
 $('[data-t=use]').hidden=!sizes.some(Boolean)||!!start
 }
 function place(p,frame,local){
 const spot={p:{...p},anchor:null}
 // Anchors keep a point on the desk when the phone corrects its own position.
 try{frame.createAnchor?.(new XRRigidTransform(spot.p),local)?.then(a=>{spot.anchor=a},()=>{})}catch{}
 if(!start){
 start=snap||spot
 aim.hold(start.p,normal)
 }else{
 const end=snap||spot,cm=between(start.p,end.p)*100
 if(cm<1.5)return say('Move to the other end, then tap +')
 lines.push({a:start,b:end,cm,axis:null});start=null;aim.hold(null)
 }
 buzz(14);add.classList.remove('hit');void add.offsetWidth;add.classList.add('hit')
 refresh()
 }
 function finish(use){
 if(ended)return
 ended=true;draw.dispose()
 try{source?.cancel()}catch{}
 gl?.getExtension('WEBGL_lose_context')?.loseContext()
 root.remove()
 done(use&&sizes.some(Boolean)?sizes:null,lines.at(-1)?.cm||null)
 }
 let using=false
 const leave=async use=>{using=use;try{await session?.end()}catch{}finish(use)}
 root.addEventListener('beforexrselect',e=>e.preventDefault())
 root.onclick=e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return
 if(b.dataset.axis){
 const i=+b.dataset.axis,last=lines.at(-1)
 if(!last)return
 const off=last.axis===i
 if(last.axis!=null)sizes[last.axis]=null
 last.axis=off?null:i
 if(!off)sizes[i]=last.cm
 buzz(8);return refresh()
 }
 switch(b.dataset.t){
 case 'close':return leave(false)
 case 'use':return leave(true)
 case 'clear':lines.length=0;sizes.fill(null);start=null;aim.hold(null);return refresh()
 case 'undo':
 if(start){start=null;aim.hold(null)}
 else{const gone=lines.pop();if(gone?.axis!=null)sizes[gone.axis]=null}
 return refresh()
 case 'add':if(point&&!waiting)waiting=performance.now()
 }
 }
 refresh();say('Move your phone slowly from side to side')
 try{
 session=await openCamera(root)
 if(ended)return session.end()
 session.addEventListener('end',()=>finish(using),{once:true})
 gl=document.createElement('canvas').getContext('webgl2',{alpha:true,xrCompatible:true})
 if(!gl)throw Error('WebGL unavailable')
 await gl.makeXRCompatible()
 const layer=new XRWebGLLayer(session,gl,{alpha:true})
 session.updateRenderState({baseLayer:layer})
 const local=await session.requestReferenceSpace('local'),viewer=await session.requestReferenceSpace('viewer')
 source=await hitSource(session,viewer)
 // The phone lost its place completely. Old points would be in the wrong spot.
 local.addEventListener('reset',()=>{start=null;aim.hold(null);aim.clear();refresh()})
 const step=(_,frame)=>{
 if(ended)return
 session.requestAnimationFrame(step)
 const now=performance.now()
 gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer)
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
 const pose=frame.getViewerPose(local),view=pose?.views?.[0],ray=sight(view)
 const lost=!ray||pose.emulatedPosition
 if(lost){
 aim.clear();point=null;waiting=0;add.disabled=true
 root.dataset.state='lost'
 if(now-seen>500)say(seen?'Lost track. Point back at it and move slowly':'Move your phone slowly from side to side')
 return draw(null)
 }
 for(const spot of new Set([start,...lines.flatMap(l=>[l.a,l.b])])){
 if(!spot?.anchor)continue
 try{const at=frame.getPose(spot.anchor.anchorSpace,local)?.transform.position;if(at)spot.p={x:at.x,y:at.y,z:at.z}}catch{}
 }
 const found=frame.getHitTestResults(source).map(h=>h.getPose(local)).filter(Boolean)
 const hits=found.map(h=>between(h.transform.position,ray.o))
 const read=depthReader(frame,view)
 if(read&&!sawDepth)sawDepth=true
 point=aim.update(now,ray,hits,read)
 normal=null
 if(point){
 const flat=found.find(h=>h.transform.matrix&&between(h.transform.position,point)<.05)?.transform.matrix
 if(flat)normal={x:flat[4],y:flat[5],z:flat[6]}
 seen=now;since||=now
 }
 // Close to a point you already placed, the dot jumps onto it.
 snap=null
 if(point){
 const far=between(point,ray.o)
 for(const spot of new Set(lines.flatMap(l=>[l.a,l.b])))if(spot!==start&&between(spot.p,point)<Math.max(.012,far*.022))snap=spot
 }
 const ready=!!point&&now-since>250
 if(add.disabled===ready)add.disabled=!ready
 const steady=ready&&(!!snap||aim.steady(now))
 root.dataset.state=!ready?'looking':snap?'snap':steady?'steady':'moving'
 if(waiting&&ready&&(steady||now-waiting>900)){
 const p=snap?snap.p:aim.pick(steady?waiting:now)
 waiting=0
 if(p)place(p,frame,local)
 }
 const live=start&&point?between(start.p,snap?snap.p:point)*100:0
 if(!ready)say('Move your phone slowly from side to side')
 else if(waiting)say('Hold still')
 else if(between(point,ray.o)>3.5)say('Too far away. Step closer')
 else if(start)say(live<1.5?'Now go to the other end':steady?'Tap + at the other end':'Slowly now')
 else if(lines.length)say('Tap + to measure something else')
 else say('Put the dot on one end and tap +')
 draw(view,{lines,start,end:snap?snap.p:point,live,state:root.dataset.state,label:cm=>lengthText(tidy(cm))})
 }
 session.requestAnimationFrame(step)
 }catch(e){
 try{await session?.end()}catch{}
 const reason=e.name==='NotAllowedError'?'The camera was blocked. Allow it for this site, or measure with a photo.':'The live camera didn’t start. Measure with a photo instead.'
 finish(false);failed?.(reason)
 }
}
