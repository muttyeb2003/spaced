const names=['Width','Depth','Height']
export function distance(a,b){
 return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*100
}
export function setupMeasure(dialog){
 const button=dialog.querySelector('[data-a=measure]')
 if(!button)return
 const fields=[...dialog.querySelectorAll('[name=d]')]
 const inside=!!dialog.querySelector('[name=type]')
 const note=button.nextElementSibling
 const available=window.isSecureContext&&navigator.xr&&location.protocol!=='file:'
 if(!available){
 button.disabled=true
 note.textContent='AR needs a supported phone over HTTPS or localhost. Enter measurements above.'
 return
 }
 button.onclick=async()=>{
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
 const label=get('p'),mark=get('#mark'),input=get('input')
 let session,source,gl,first,point,stamp,axis=0,review=false,ended=false
 const done=new Set()
 function reset(i){
 axis=i;first=point=null;review=false;mark.disabled=true
 mark.textContent='Set start';get('label').hidden=true
 overlay.querySelectorAll('[data-axis]').forEach((b,j)=>{
 b.classList.toggle('active',i===j)
 b.textContent=names[j]+(done.has(j)?' ✓':'')
 })
 label.textContent='Move slowly to find a surface.'
 }
 function cleanup(){
 if(ended)return
 ended=true
 try{source?.cancel()}catch{}
 gl?.getExtension('WEBGL_lose_context')?.loseContext()
 overlay.remove()
 if(!dialog.open)dialog.showModal()
 button.disabled=false
 }
 async function leave(){
 try{await session?.end()}catch{}finally{cleanup()}
 }
 button.disabled=true
 dialog.close()
 reset(0)
 get('#leave').onclick=leave
 get('#again').onclick=()=>reset(axis)
 overlay.querySelectorAll('[data-axis]').forEach((b,i)=>b.onclick=()=>reset(i))
 overlay.onbeforexrselect=e=>e.preventDefault()
 mark.onclick=()=>{
 if(review){
 if(!input.reportValidity()||!input.value)return
 fields[axis].value=input.value;done.add(axis)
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
 if(!review){
 mark.disabled=!point
 const text=!point?'Tracking lost · Move slowly over a textured surface.':first?'Aim at the end · '+distance(first,point).toFixed(1)+' cm':'Aim the centre ring at the start of the edge.'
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
