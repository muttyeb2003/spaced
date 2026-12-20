import {unit,displayNumber,dimensions,lengthText,configureField,cmValue,setDimension} from './units.js'
import {cornerIssue,footprint,floorY,makeGuide} from './ar-guide.js'
import {floorEstimate} from './sweep.js'
const names=['Width','Depth','Height']
export function distance(a,b){
 return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)*100
}
export function scanSize(points){
 if(points.length!==5||points.some((p,i)=>cornerIssue(points.slice(0,i),p)))return null
 const result=[...footprint(points),(points[4].y-floorY(points))*100].map(n=>Math.round(n*1e4)/1e4)
 return result.every(n=>n>=1&&n<=1500)?result:null
}
export function setupMeasure(dialog){
 const quick=dialog.querySelector('#quickMeasure')
 const button=quick||dialog.querySelector('[data-a=measure]')
 if(!button)return
 const fields=[...dialog.querySelectorAll('[name=d]')]
 if(!quick){
 const bed=dialog.querySelector('#bedScan')
 const hints=bed?['Across foot','Foot to head','Floor to top']:['Left to right','Front to back','Bottom to top']
 fields.forEach((f,i)=>{
 const hint=document.createElement('small')
 hint.textContent=hints[i];hint.className='sizeHint'
 f.after(hint)
 })
 button.textContent='Measure one edge'
 const swap=document.createElement('button')
 swap.type='button';swap.className='swapSize';swap.textContent='Swap width and depth'
 swap.onclick=()=>{
 const [w,d]=fields
 ;[w.value,d.value]=[d.value,w.value]
 for(const f of [w,d])f.dispatchEvent(new Event('change'))
 swap.textContent='Swapped · Tap to reverse'
 }
 fields[0].closest('.dims').after(swap)
 }
 const inside=!!dialog.querySelector('[name=type]')
 const note=button.nextElementSibling
 const scan=document.createElement('button')
 scan.type='button';scan.className='dark';scan.id='scanSize';scan.textContent='Scan 4 corners + height'
 if(!quick)button.before(scan)
 const sweep=document.createElement('button')
 sweep.type='button';sweep.className='light';sweep.id='sweep';sweep.textContent='Auto scan floor · Experimental'
 if(dialog.querySelector('[name=type]')?.value==='room')button.before(sweep)
 sweep.onclick=()=>start(true,true)
 const available=window.isSecureContext&&navigator.xr&&location.protocol!=='file:'
 if(!available){
 sweep.disabled=scan.disabled=button.disabled=true
 sweep.hidden=scan.hidden=button.hidden=true
 note.textContent=quick?'Quick measure needs a compatible AR browser. Choose a piece to enter its size.':'Camera measuring needs a compatible AR browser over HTTPS. Use the ruler or type dimensions above.'
 return
 }
 scan.onclick=()=>start(true)
 button.onclick=()=>start(false)
 async function start(scanning,auto=false){
 let sampledAt=0,sweeping=false
 const bed=!!dialog.querySelector('#bedScan')
 const room=dialog.querySelector('[name=type]')?.value==='room'
 const prompts=bed?[
 'Face the bed from the foot. Aim at the floor under the left foot.',
 'Move across to the right foot. Aim where it meets the floor.',
 'Follow the right side to the headboard. Aim at its base.',
 'Move across to the left end of the headboard at floor level.',
 'Aim at the very top of the headboard, above the floor.']
 :['Face the front. Aim at the bottom left corner.',
 'Move across the front to the bottom right corner.',
 'Follow the right side to the back right corner at the base.',
 'Move across the back to the left end at the base.',
 room?'Aim where the wall meets the ceiling.':inside?'Aim at the top inside edge, above the base.':'Aim at the highest edge above the base.']
 const directions=bed?['Across the foot','Foot to headboard','Floor to top']:['Left to right','Front to back',room?'Floor to ceiling':'Bottom to top']
 const steps=['Start at the front','Width · Left to right','Depth · Front to back','Check the back edge','Height · Bottom to top']
 const single=[[0,1],[1,2],[3,4]]
 const measureEdge=(a,b)=>axis===2?(b.y-a.y)*100:Math.hypot(b.x-a.x,b.z-a.z)*100
 let points=[],result
 
 const overlay=document.createElement('section')
 overlay.id='ar'
 overlay.innerHTML=`<div class="arHead"><strong>Measure · Experimental</strong><button id="leave">Exit</button></div>
 <canvas id="measureLines" aria-hidden="true"></canvas><span id="aim"></span><div class="arPanel">
 <div id="axes">${names.map((n,i)=>'<button data-axis="'+i+'">'+n+'</button>').join('')}</div>
 <div id="pointTask" aria-live="polite"></div><p id="scanStatus" role="status"></p>
 <label hidden>Review estimate (${unit})<input type="number" min="1" max="1500" step="1"></label>
 <div class="row"><button id="again">Retake</button><button id="mark" class="primary" disabled>Set start</button></div>
 <small>Check with a tape before relying on measurements.</small></div>`
 document.body.append(overlay)
 const get=s=>overlay.querySelector(s)
 const guided=scanning&&!auto
 const head=get('.arHead strong'),task=get('#pointTask')
 const locations=bed?[
 'Start at the front left foot of the bed, on the floor.',
 'Mark the front right foot on the floor.',
 'Mark the back right corner at the base of the headboard.',
 'Mark the back left corner at the base of the headboard.',
 'Mark the top edge of the headboard.']
 :room?[
 'Stand inside facing the far wall. Start at the floor corner nearest you on the left.',
 'Mark the nearest right floor corner.',
 'Mark the far right floor corner.',
 'Mark the far left floor corner.',
 'Mark where the wall meets the ceiling.']
 :[
 'Face the front. Start at the bottom left corner.',
 'Mark the bottom right corner on the front edge.',
 'Mark the bottom right corner at the back.',
 'Mark the bottom left corner at the back.',
 inside?'Mark the highest usable inside edge.':'Mark the highest point on top.']
 const guidePoints=[[12,64],[73,64],[97,35],[36,35],[36,9]]
 function instruct(title,body,index=-1,from=-1){
 task.textContent=index>=0?locations[index]:''
 const [x,y]=guidePoints[index]||[]
 const [sx,sy]=guidePoints[from]||[]
 const diagram=index<0?'':'<svg viewBox="0 0 110 78" aria-hidden="true"><path d="M12 64H73L97 35H36ZM36 35V9H97V35" fill="none" stroke="#94aba6" stroke-width="2.5"/>'+
 (from<0?'':'<path d="M'+sx+' '+sy+'L'+x+' '+y+'" stroke="#7bffce" stroke-width="5" stroke-linecap="round"/><circle cx="'+sx+'" cy="'+sy+'" r="4" fill="white"/>')+
 '<circle cx="'+x+'" cy="'+y+'" r="8" fill="#ffcc62" stroke="#152b28" stroke-width="2"/></svg>'
 head.innerHTML=diagram+'<span><b>'+title+'</b>'+body+'</span>'
 }
 function cornerPrompt(){
 const i=points.length
 instruct(steps[i],room?locations[i]:prompts[i],i,i-1)
 }
 function axisPrompt(){
 const [start,end]=single[axis]
 instruct(names[axis]+' · '+directions[axis],prompts[first?end:start],first?end:start,first?start:-1)
 }
 head.setAttribute('aria-live','polite')
 const guide=auto?null:makeGuide(get('#measureLines'))
 if(guided)get('#again').textContent='Restart'
 if(guided)get('.arPanel').insertAdjacentHTML('afterbegin','<div class="scanTools"><button id="undoMark">Undo point</button><button id="typeHeight" hidden>Type height</button><output id="liveLength"></output></div>')
 if(scanning){
 get('#axes').outerHTML='<strong id="progress"></strong><div class="dims" hidden>'+names.map(n=>'<label>'+n+'<input type="number" min="1" max="1500" required></label>').join('')+'</div>'
 }
 if(quick){
 overlay.classList.add('quickTape')
 get('.arHead strong').textContent='Quick measure'
 get('#axes').outerHTML='<strong id="pathTotal"></strong><div id="lastEdge"></div>'
 get('#mark').insertAdjacentHTML('afterend','<button id="pathUndo">Undo</button>')
 get('#mark').setAttribute('aria-label','Add point')
 get('#again').textContent='Clear'
 }
 overlay.querySelectorAll('input').forEach(configureField)
 const aim=get('#aim'),live=get('#liveLength')
 const label=get('p'),mark=get('#mark'),input=get('.arPanel>label input')
 let session,source,gl,first,point,stamp,axis=0,review=false,ended=false
 const done=new Set()
 function pathSummary(){
 const n=points.length
 instruct(!n?'1 · Choose a starting point':n===1?'2 · Mark the other end':'Continue or finish',!n?'For width, face the front. For any other distance, start at either end.':n===1?'Follow the dotted line to the other end of the edge.':'Tap + at the next corner, or tap Done to keep the total.')
 task.textContent=!n?'Start at the bottom left corner of the front edge. Tap +.':n===1?'Move to the bottom right corner of the same edge. Tap +.':'Tap + at the next corner or Done to finish.'
 get('#leave').textContent=n>1?'Done':'Exit'
 get('#lastEdge').textContent=n>1?'Last edge '+lengthText(distance(points[n-2],points[n-1])):''
 const total=points.reduce((s,p,i)=>i?s+distance(points[i-1],p):0,0)
 get('#pathTotal').textContent=points.length>1?'Total '+lengthText(total)+' · '+(points.length-1)+(points.length===2?' segment':' segments'):points.length?'Start marked':'Measure a path'
 get('#pathUndo').disabled=get('#again').disabled=!points.length
 }
 if(quick)get('#pathUndo').onclick=()=>{points.pop();pathSummary()}
 function reset(i){
 mark.classList.remove('marked')
 if(guided){get('#undoMark').hidden=true;get('#undoMark').disabled=true;get('#typeHeight').hidden=true;live.textContent=''}
 points=[];axis=i;first=point=null;review=false;aim.hidden=false;mark.disabled=true
 mark.textContent=scanning?'Mark point':'Set start';get('.arPanel>label').hidden=true
 if(quick){mark.textContent='+';pathSummary()}
 else if(guided)cornerPrompt()
 else if(auto)instruct('Floor scan','Start on the floor and slowly trace the outer edges.')
 else axisPrompt()
 if(scanning){get('#progress').textContent='Point 1 of 5';get('.dims').hidden=true;get('#swapAxes').hidden=true}
 overlay.querySelectorAll('[data-axis]').forEach((b,j)=>{
 b.classList.toggle('active',i===j)
 b.textContent=names[j]+(done.has(j)?' ✓':'')
 })
 if(auto){
 task.textContent='Start on clear floor near the front left corner.'
 get('#progress').textContent='Aim down at the floor to start'
 sweeping=false;mark.textContent='Start at floor'
 }
 label.textContent='Move slowly to find a surface.'
 }
 function cleanup(){
 if(ended)return
 ended=true
 if(quick&&points.length>1){
 note.textContent=get('#pathTotal').textContent+' · '+get('#lastEdge').textContent
 note.classList.add('tapeResult')
 }
 guide?.dispose()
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
 get('#leave').onclick=leave
 get('#again').onclick=()=>reset(axis)
 overlay.querySelectorAll('[data-axis]').forEach((b,i)=>b.onclick=()=>reset(i))
 overlay.addEventListener('beforexrselect',e=>e.preventDefault())
 function feedback(){
 mark.classList.remove('marked')
 void mark.offsetWidth
 mark.classList.add('marked')
 clearTimeout(mark.feedbackTimer)
 mark.feedbackTimer=setTimeout(()=>mark.classList.remove('marked'),680)
 try{if(JSON.parse(localStorage.prefs2||'{}').buzz)navigator.vibrate?.(12)}catch{}
 }
 function nextCorner(){
 review=false;aim.hidden=false;point=null;mark.disabled=true;sampledAt=0;live.textContent=''
 mark.classList.remove('marked')
 mark.textContent=points.length===4?'Mark height':'Mark point'
 get('#progress').textContent='Point '+(points.length+1)+' of 5'
 get('#undoMark').hidden=!points.length
 get('#undoMark').disabled=!points.length
 get('#typeHeight').hidden=points.length!==4
 get('.dims').hidden=true;get('#swapAxes').hidden=true
 cornerPrompt()
 label.textContent=prompts[points.length]
 }
 function reviewSize(manual){
 const inputs=[...overlay.querySelectorAll('.dims input')]
 const values=manual?footprint(points):scanSize(points)
 if(!values||values.some(v=>v<1||v>1500)){
 points.pop();nextCorner()
 label.textContent='Outside the 1 to 1500 cm range. Try that point again.'
 return
 }
 review=true;aim.hidden=true
 inputs.forEach((f,i)=>f.value=i>=values.length?'':displayNumber(inside?Math.floor(values[i]):Math.ceil(values[i])))
 get('#typeHeight').hidden=true;live.textContent=''
 if(manual)mark.classList.remove('marked')
 get('#swapAxes').hidden=false;get('.dims').hidden=false;get('#progress').textContent='Review measurements ('+unit+')'
 instruct('Check your measurements',bed?'Width goes across the foot. Depth runs to the headboard. Height goes from the floor to its top.':'Width goes left to right. Depth runs front to back. Height goes bottom to top.')
 label.textContent=manual?(bed?'Enter floor to top of headboard in '+unit+'.':'Enter the height in '+unit+'.'):'Check these estimates before applying.'
 mark.disabled=false;mark.textContent='Use dimensions'
 }
 if(scanning){
 get('.dims').insertAdjacentHTML('afterend','<button id="swapAxes" hidden>Swap width and depth</button>')
 get('#swapAxes').onclick=()=>{
 const [w,d]=get('.dims').querySelectorAll('input')
 ;[w.value,d.value]=[d.value,w.value]
 label.textContent='Width and depth swapped.'+(get('.dims').lastElementChild.querySelector('input').value===''&&!auto?' Enter the height below the Height label.':'')
 }
 }
 if(guided){
 get('#undoMark').onclick=()=>{
 if(!review||points.length===5)points.pop()
 nextCorner()
 }
 get('#typeHeight').onclick=()=>reviewSize(true)
 }
 reset(0)
 mark.onclick=()=>{
 if(quick){
 if(!point||performance.now()-stamp>300||points.length&&distance(points.at(-1),point)<1)return
 points.push(point);pathSummary();feedback()
 return
 }
 if(scanning){
 const inputs=[...overlay.querySelectorAll('.dims input')]
 if(review){
 if(!inputs.every(f=>f.reportValidity()))return
 fields.forEach((f,i)=>{if(!auto||i<2){setDimension(f,cmValue(inputs[i].value,inside))}})
 note.textContent=auto?'Visible floor estimate only. Check both axes, swap width and depth if needed, and enter height.':'Three AR estimates applied. Verify against a tape.'
 return leave()
 }
 if(auto){
 if(!sweeping){
 if(!point||performance.now()-stamp>300)return
 task.textContent='Move slowly along the floor edges to each corner.';points=[point];sweeping=true;mark.disabled=true;mark.textContent='Review floor'
 get('#progress').textContent='1 samples · Sweep the perimeter'
 return
 }
 result=floorEstimate(points);if(!result)return
 review=true;aim.hidden=true
 inputs[0].value=displayNumber(result[0]);inputs[1].value=displayNumber(result[1])
 inputs[2].required=false;inputs[2].closest('label').hidden=true
 get('#swapAxes').hidden=false;get('.dims').hidden=false;get('#progress').textContent='Observed floor ('+unit+')'
 instruct('Check your floor','Width goes left to right. Depth runs front to back.')
 label.textContent='Height stays unchanged.'
 mark.textContent='Use floor';return
 }
 if(!point||performance.now()-stamp>300)return
 if(cornerIssue(points,point))return
 points.push(point)
 if(points.length<5)nextCorner()
 else reviewSize(false)
 feedback()
 return
 }
 if(review){
 if(!input.reportValidity()||!input.value)return
 setDimension(fields[axis],cmValue(input.value,inside));done.add(axis)
 note.textContent='AR estimate applied. Verify with a tape and edit as needed.'
 if(done.size===3)return leave()
 return reset(names.findIndex((_,i)=>!done.has(i)))
 }
 if(!point||performance.now()-stamp>300)return
 if(!first){first=point;points=[point];axisPrompt();mark.textContent='Set end';feedback();return}
 const cm=measureEdge(first,point)
 if(cm<1||cm>1500){label.textContent='Use a distance of 1–1500 cm.';return}
 review=true;aim.hidden=true
 points.push(point)
 instruct(names[axis]+' · '+directions[axis],'Check the result, then tap Use '+names[axis].toLowerCase()+'.')
 label.textContent=names[axis]+' ≈ '+lengthText(cm)
 input.value=displayNumber(inside?Math.floor(cm):Math.ceil(cm))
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
 const viewerPose=f.getViewerPose(local)
 const pose=viewerPose&&f.getHitTestResults(source)[0]?.getPose(local)
 point=pose?.transform.position;stamp=performance.now()
 aim.classList.toggle('ready',!!point)
 if(guide)guide.draw(viewerPose?.views?.[0],points,point,guided?'floor':quick?'path':axis===2?'height':'horizontal',review)
 if(quick){
 const last=points.at(-1),cm=point&&last?distance(last,point):0
 const blocked=!point||!!last&&cm<1
 if(mark.disabled!==blocked)mark.disabled=blocked
 const text=!point?'Move slowly to find a surface.':!last?'Center the dot on your starting point.':cm<1?'Move the dot along the edge.':'Next edge · '+lengthText(cm)
 if(label.textContent!==text)label.textContent=text
 }else if(guided&&!review){
 const issue=point?cornerIssue(points,point):points.length?'Move slowly to regain tracking. Earlier points kept.':'Move slowly to find the floor.'
 let text=issue||'Center the dot on the yellow corner.'
 if(issue&&point){
 if(points.length===4)text='Aim higher or tap Type height.'
 else if(distance(points.at(-1),point)<.03)text='Move the center dot to the highlighted corner.'
 }
 if(label.textContent!==text)label.textContent=text
 if(mark.disabled!==!!issue)mark.disabled=!!issue
 aim.classList.toggle('invalid',!!point&&!!issue)
 if(stamp-sampledAt>85){
 sampledAt=stamp
 const cm=!point||!points.length?0:points.length===4?(point.y-floorY(points))*100:distance(points.at(-1),point)
 const value=cm>0?lengthText(cm):''
 if(live.textContent!==value)live.textContent=value
 }
 }else if(!review&&auto){
 const level=point&&viewerPose&&pose.transform.matrix?.[5]>.92&&viewerPose.transform.position.y-point.y>.45
 if(!sweeping)mark.disabled=!level
 if(sweeping&&level&&stamp-sampledAt>100&&points.length<450&&(!points.length||Math.abs(points[0].y-point.y)<.065)){
 sampledAt=stamp
 if(points.every(p=>distance(p,point)>6))points.push(point)
 const dims=floorEstimate(points)
 mark.disabled=!dims
 get('#progress').textContent=points.length+' samples'+(dims?' · '+dimensions(dims):'')
 }
 const msg=level&&!sweeping?'Aim at the floor, away from tables and raised surfaces.':level?'Sweep the visible floor edges and corners slowly. Retake if the starting surface was wrong.':'Point down at a flat floor. Move slowly to regain tracking.'
 if(label.textContent!==msg)label.textContent=msg
 }else if(!review){
 const cm=first&&point?measureEdge(first,point):0
 const blocked=!point||!!first&&(cm<1||cm>1500)
 if(mark.disabled!==blocked)mark.disabled=blocked
 const text=!point?'Move slowly to find a surface.':!first?'Place the center dot and tap Set start.':cm<1?(axis===2?'Aim higher than the starting point.':'Move to the other end.'):cm>1500?'The limit is 15 m. Start closer.':lengthText(cm)+' · Tap Set end.'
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
