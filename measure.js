import {floorEstimate} from './sweep.js'
const names=['Width','Depth','Height']
export function distance(a,b){
 return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*100
}
// Project depth perpendicular to the first floor edge, using WebXR metres.
export function scanSize([a,b,c,top]){
 const x=b.x-a.x,z=b.z-a.z,width=Math.hypot(x,z)
 if(width<.01||Math.abs(b.y-a.y)>.08||Math.abs(c.y-a.y)>.08)return null
 const d=Math.abs(x*(c.z-a.z)-z*(c.x-a.x))/width
 const result=[width,d,top.y-a.y].map(n=>Math.round(n*1e6)/1e4)
 return result.every(n=>n>=1&&n<=1500)?result:null
}
export function setupMeasure(dialog){
 const button=dialog.querySelector('[data-a=measure]')
 if(!button)return
 const fields=[...dialog.querySelectorAll('[name=d]')]
 const inside=!!dialog.querySelector('[name=type]')
 const note=button.nextElementSibling
 const scan=document.createElement('button')
 scan.type='button';scan.className='dark';scan.id='scanSize';scan.textContent='Scan 3 dimensions · 4 points'
 button.before(scan)
 const sweep=document.createElement('button')
 sweep.type='button';sweep.className='light';sweep.id='sweep';sweep.textContent='Auto scan floor · Experimental'
 if(dialog.querySelector('[name=type]')?.value==='room')button.before(sweep)
 sweep.onclick=()=>start(true,true)
 const available=window.isSecureContext&&navigator.xr&&location.protocol!=='file:'
 if(!available){
 sweep.disabled=scan.disabled=button.disabled=true
 note.textContent='AR needs a supported phone over HTTPS or localhost. Enter measurements above.'
 return
 }
 scan.onclick=()=>start(true)
 button.onclick=()=>start(false)
 async function start(scanning,auto=false){
 let sampledAt=0,sweeping=false
 const prompts=['Mark the front left corner at floor level.','Mark the front right corner at floor level.','Mark a back corner at floor level.','Mark the highest point on top.']
 let points=[],result
 
 const overlay=document.createElement('section')
 overlay.id='ar'
 overlay.innerHTML=`<div class="arHead"><strong>Measure · Experimental</strong><button id="leave">Exit</button></div>
 <span id="aim"></span><div class="arPanel">
 <div id="axes">${names.map((n,i)=>'<button data-axis="'+i+'">'+n+'</button>').join('')}</div>
 <p role="status"></p>
 <label hidden>Review estimate (cm)<input type="number" min="1" max="1500" step="1"></label>
 <div class="row"><button id="again">Retake</button><button id="mark" class="primary" disabled>Set start</button></div>
 <small>Check with a tape before relying on measurements.</small></div>`
 document.body.append(overlay)
 const get=s=>overlay.querySelector(s)
 if(scanning){
 get('#axes').outerHTML='<strong id="progress"></strong><div class="dims" hidden>'+names.map(n=>'<label>'+n+'<input type="number" min="1" max="1500" required></label>').join('')+'</div>'
 }
 const label=get('p'),mark=get('#mark'),input=get('.arPanel>label input')
 let session,source,gl,first,point,stamp,axis=0,review=false,ended=false
 const done=new Set()
 function reset(i){
 points=[];axis=i;first=point=null;review=false;mark.disabled=true
 mark.textContent=scanning?'Mark point':'Set start';get('.arPanel>label').hidden=true
 if(scanning){get('#progress').textContent='Point 1 of 4';get('.dims').hidden=true}
 overlay.querySelectorAll('[data-axis]').forEach((b,j)=>{
 b.classList.toggle('active',i===j)
 b.textContent=names[j]+(done.has(j)?' ✓':'')
 })
 if(auto){
 get('#progress').textContent='Aim down at the floor to start'
 sweeping=false;mark.textContent='Start at floor'
 }
 label.textContent='Move slowly to find a surface.'
 }
 function cleanup(){
 if(ended)return
 ended=true
 try{source?.cancel()}catch{}
 gl?.getExtension('WEBGL_lose_context')?.loseContext()
 overlay.remove()
 if(!dialog.open)dialog.showModal()
 sweep.disabled=scan.disabled=button.disabled=false
 }
 async function leave(){
 try{await session?.end()}catch{}finally{cleanup()}
 }
 sweep.disabled=scan.disabled=button.disabled=true
 dialog.close()
 reset(0)
 get('#leave').onclick=leave
 get('#again').onclick=()=>reset(axis)
 overlay.querySelectorAll('[data-axis]').forEach((b,i)=>b.onclick=()=>reset(i))
 overlay.addEventListener('beforexrselect',e=>e.preventDefault())
 mark.onclick=()=>{
 if(scanning){
 const inputs=[...overlay.querySelectorAll('.dims input')]
 if(review){
 if(!inputs.every(f=>f.reportValidity()))return
 fields.forEach((f,i)=>{if(!auto||i<2){f.value=inputs[i].value;f.dispatchEvent(new Event('change'))}})
 note.textContent=auto?'Visible floor estimate only. Check both axes, swap width and depth if needed, and enter height.':'Three AR estimates applied. Verify against a tape.'
 return leave()
 }
 if(auto){
 if(!sweeping){
 if(!point||performance.now()-stamp>300)return
 points=[point];sweeping=true;mark.disabled=true;mark.textContent='Review floor'
 get('#progress').textContent='1 samples · Sweep the perimeter'
 return
 }
 result=floorEstimate(points);if(!result)return
 review=true
 inputs[0].value=result[0];inputs[1].value=result[1]
 inputs[2].required=false;inputs[2].closest('label').hidden=true
 get('.dims').hidden=false;get('#progress').textContent='Observed floor (cm)'
 label.textContent='Check orientation and missing edges. Height stays unchanged.'
 mark.textContent='Use floor';return
 }
 if(!point||performance.now()-stamp>300)return
 points.push(point);point=null;mark.disabled=true
 if(points.length<4){get('#progress').textContent='Point '+(points.length+1)+' of 4';return}
 result=scanSize(points)
 review=true
 if(!result){label.textContent='Check the floor corners and height. Retake all four points.';return}
 inputs.forEach((f,i)=>f.value=inside?Math.floor(result[i]):Math.ceil(result[i]))
 get('.dims').hidden=false;get('#progress').textContent='Review measurements (cm)'
 label.textContent='Measured '+result.map(n=>n.toFixed(1)).join(' × ')+' cm'
 mark.disabled=false;mark.textContent='Use dimensions'
 return
 }
 if(review){
 if(!input.reportValidity()||!input.value)return
 fields[axis].value=input.value;fields[axis].dispatchEvent(new Event('change'));done.add(axis)
 note.textContent='AR estimate applied. Verify with a tape and edit as needed.'
 if(done.size===3)return leave()
 return reset(names.findIndex((_,i)=>!done.has(i)))
 }
 if(!point||performance.now()-stamp>300)return
 if(!first){first=point;mark.textContent='Set end';return}
 const cm=distance(first,point)
 if(cm<1||cm>1500){label.textContent='Use a distance of 1–1500 cm.';return}
 review=true
 label.textContent=names[axis]+' ≈ '+cm.toFixed(1)+' cm'
 input.value=inside?Math.floor(cm):Math.ceil(cm)
 get('label').hidden=false;mark.textContent='Use '+names[axis].toLowerCase()
 }
 try{
 session=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root:overlay}})
 if(ended){await session.end();return}
 session.addEventListener('end',cleanup,{once:true})
 gl=document.createElement('canvas').getContext('webgl2',{alpha:true,xrCompatible:true})
 if(!gl)throw Error('WebGL unavailable')
 await gl.makeXRCompatible()
 const layer=new XRWebGLLayer(session,gl,{alpha:true})
 session.updateRenderState({baseLayer:layer})
 const local=await session.requestReferenceSpace('local')
 const viewer=await session.requestReferenceSpace('viewer')
 source=await session.requestHitTestSource({space:viewer})
 local.addEventListener('reset',()=>reset(axis))
 function frame(_,f){
 if(ended)return
 try{
 gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer)
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT)
 const pose=f.getViewerPose(local)&&f.getHitTestResults(source)[0]?.getPose(local)
 point=pose?.transform.position;stamp=performance.now()
 get('#aim').classList.toggle('ready',!!point)
 if(scanning&&!point&&points.length&&!review&&!f.getViewerPose(local))reset(0)
 if(!review&&auto){
 const viewerPose=f.getViewerPose(local)
 const level=point&&viewerPose&&pose.transform.matrix?.[5]>.92&&viewerPose.transform.position.y-point.y>.45
 if(!sweeping)mark.disabled=!level
 if(sweeping&&level&&stamp-sampledAt>100&&points.length<450&&(!points.length||Math.abs(points[0].y-point.y)<.065)){
 sampledAt=stamp
 if(points.every(p=>distance(p,point)>6))points.push(point)
 const dims=floorEstimate(points)
 mark.disabled=!dims
 get('#progress').textContent=points.length+' samples'+(dims?' · '+dims.join(' × ')+' cm':'')
 }
 const msg=level&&!sweeping?'Aim at the floor, away from tables and raised surfaces.':level?'Sweep the visible floor edges and corners slowly. Retake if the starting surface was wrong.':'Point down at a flat floor. Move slowly to regain tracking.'
 if(label.textContent!==msg)label.textContent=msg
 }else if(!review){
 mark.disabled=!point
 const text=scanning&&point?prompts[points.length]:!point?'Tracking lost · Move slowly over a textured surface.':first?'Aim at the end · '+distance(first,point).toFixed(1)+' cm':'Aim the centre ring at the start of the edge.'
 if(label.textContent!==text)label.textContent=text
 }
 session.requestAnimationFrame(frame)
 }catch{note.textContent='Tracking stopped. Retry or enter measurements manually.';leave()}
 }
 session.requestAnimationFrame(frame)
 }catch(e){
 note.textContent=e.name==='NotAllowedError'?'Camera permission declined. Enter measurements manually.':'AR unavailable. Use a compatible phone or enter measurements manually.'
 await leave()
 }
 }
}
