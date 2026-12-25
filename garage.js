import {findCars,findCar,popular,carName,carYears,bootOf,remember,forget} from './vehicles.js'
import {dimensions,lengthText,lengthField,cmValue} from './units.js'

// Choosing a car, and measuring the ones nobody has published.
export function garage({modal,dialog,esc,icon,icons,dims,notify,choose,other}){
 const boot=c=>{
 const b=bootOf(c)
 return b.w?dimensions([b.w,b.d]):''
 }
 const row=c=>`<button type="button" class="carRow" data-car="${c.id}"><span><strong>${esc(carName(c))}</strong>${carYears(c)}</span><em>${c.litres?'<b>'+c.litres+' L</b>':''}${boot(c)||'Measure once'}</em></button>`
 function pick(query=''){
 modal('Which car?',`<div class="carSearch">${icon('search')}<input id="carQuery" type="search" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" placeholder="Honda Civic, Swift, Alto" aria-label="Car brand and model"></div>
 <p id="carNote" role="status"></p><div id="carList"></div>
 <div class="elsewhere"><button type="button" data-car="mine">Add my car</button><button type="button" data-car="other">It’s not a car</button></div><p class="credit">Sizes measured by <a href="https://ridc.org.uk/" target="_blank" rel="noopener">RiDC</a> and <a href="https://www.km77.com/" target="_blank" rel="noopener">km77</a>. Litres from PakWheels.</p>`)
 const input=dialog.querySelector('#carQuery'),list=dialog.querySelector('#carList'),note=dialog.querySelector('#carNote')
 let shown=[]
 const search=()=>{
 const q=input.value.trim(),found=findCars(q)
 shown=q?found.list.slice(0,12):popular
 note.textContent=!q?'Common cars':!shown.length?'We don’t have that one yet. Add it with a tape measure.':found.exact?'':'No exact match. The closest we have:'
 note.hidden=!note.textContent
 list.innerHTML=shown.map(row).join('')
 }
 input.oninput=search
 input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();if(shown.length&&input.value.trim())take(shown[0])}}
 list.onclick=e=>{const b=e.target.closest('[data-car]');if(b)take(findCar(b.dataset.car))}
 dialog.querySelector('[data-car=mine]').onclick=()=>custom(input.value.trim())
 dialog.querySelector('[data-car=other]').onclick=()=>other()
 input.value=query;search()
 if(!matchMedia('(pointer:coarse)').matches)input.focus()
 }
 function take(c){
 if(!bootOf(c).w)return measure(c)
 dialog.close();choose(c)
 }
 const bootFields=(b,photo=true)=>dims([b.w||'',b.d||'',b.h||''],{labels:['Floor width','Floor length','Height'],photo:photo?'the boot floor':'',axes:'0,1'})
 +'<p>Width at the narrowest point, length with the seats up, height to the shelf.</p>'
 +lengthField('fold',b.fold||0,'Length with the seats folded (cm), 0 if they don’t fold',0,500)
 function measure(c){
 const b=bootOf(c)
 modal('Measure your '+esc(c.model)+' once',(c.litres?'<p class="fact"><strong>'+c.litres+' litres</strong> on paper. Litres don’t say what shape it is, so we need three sizes.</p>':'<p class="fact">Nobody publishes this boot’s size, so we need three sizes.</p>')+bootFields({...b,h:b.mine?b.h:null}),f=>{
 const [w,d,h]=f.getAll('d').map(Number),fold=cmValue(f.get('fold'))
 remember(c.id,{w,d,h,fold:fold>d?fold:null})
 choose(c);notify('Saved for next time')
 },'Use my boot')
 }
 function custom(name=''){
 modal('Add my car','<label>Brand and model<input name="name" required maxlength="40" placeholder="Toyota Prado" value="'+esc(name)+'"></label>'+bootFields({}),f=>{
 const [w,d,h]=f.getAll('d').map(Number),fold=cmValue(f.get('fold')),name=f.get('name').trim()
 const id='my-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')
 remember(id,{name,w,d,h,fold:fold>d?fold:null})
 choose(ownCar(id));notify('Saved for next time')
 },'Use my boot')
 }
 function height(c){
 const b=bootOf(c)
 modal('How high is your boot?',`<svg viewBox="0 0 300 130" class="bootArt" aria-hidden="true"><path class="ground" d="M20 112H280"/><path class="big" d="M40 112V52Q42 30 66 28H214Q246 30 252 60V112"/><path class="shelf" d="M52 40H238"/><g class="tape"><path pathLength="1" d="M146 112V40"/><path d="M138 112H154M138 40H154"/></g></svg>
 <p>Floor to the shelf, or to the top of the back seats if there’s no shelf.</p>`+lengthField('height',b.guessed?'':b.h,'Height (cm)',10,200),f=>{
 remember(c.id,{h:cmValue(f.get('height'),true)});choose(c,true)
 },'Use this height')
 }
 function sizes(c){
 modal(esc(carName(c)),bootFields(bootOf(c))+(bootOf(c).mine&&c.w?'<button type="button" id="forgetBoot">Go back to the published sizes</button>':''),f=>{
 const [w,d,h]=f.getAll('d').map(Number),fold=cmValue(f.get('fold'))
 remember(c.id,{w,d,h,fold:fold>d?fold:null});choose(c,true)
 },'Use these sizes')
 const back=dialog.querySelector('#forgetBoot')
 if(back)back.onclick=()=>{forget(c.id);dialog.close();choose(c,true)}
 }
 return {pick,measure,height,sizes}
}
// A car the person typed in themselves lives only in this browser.
export function ownCar(id){
 const b=bootOf({id})
 return b.w?{id,brand:'',model:b.name||'My car',body:'',from:0,to:0,url:'',custom:true}:null
}
export const anyCar=id=>id?findCar(id)||ownCar(id):null
