import {setDimension} from './units.js'
import {catalog} from './layout.js'
const map={chair:'chair',couch:'sofa',bed:'bed','dining table':'table','potted plant':'plant',refrigerator:'fridge',toilet:'toilet',sink:'sink'}
function walls(ctx,w,h){
 const pixels=ctx.getImageData(0,0,w,h).data
 const xs=new Uint32Array(w),ys=new Uint32Array(h)
 for(let i=0;i<w*h;i++)if(pixels[4*i]+pixels[4*i+1]+pixels[4*i+2]<465){xs[i%w]++;ys[Math.floor(i/w)]++}
 const edges=a=>{
 const threshold=Math.max(5,Math.max(...a)*.52)
 return [a.findIndex(n=>n>=threshold),a.findLastIndex(n=>n>=threshold)]
 }
 const [x,X]=edges(xs),[y,Y]=edges(ys)
 return X-x>w*.18&&Y-y>h*.18?[x,y,X,Y]:null
}
export function photo(plan,{modal,dialog,edit,size,B}){
 modal(plan?'Read a blueprint':'Find furniture',`<p>${plan?'Crop to one rectangular room with dark walls on a light background. Use a straight, overhead image.':'Choose a clear room photo. The detector looks for beds, sofas, chairs, tables, plants, fridges, sinks and toilets.'}</p>
 <label>Photo or image<input id="sourceImage" type="file" accept="image/*"></label>
 <small>Images stay on this device.${plan?'':' First use downloads about 20 MB over the internet.'}</small>
 <canvas id="scanned" hidden style="width:100%;max-height:36svh;object-fit:contain;border-radius:12px"></canvas>
 <div id="statusImage" role="status"></div><div id="matches" class="hub"></div>`+(plan?B('size','pencil','Enter dimensions','light'):B('catalog','plus','Browse furniture','light')))
 const canvas=dialog.querySelector('#scanned'),ctx=canvas.getContext('2d',{willReadFrequently:true}),status=dialog.querySelector('#statusImage'),results=dialog.querySelector('#matches')
 let seq=0
 dialog.querySelector('#sourceImage').onchange=async e=>{
 const token=++seq,file=e.target.files[0]
 if(!file)return
 canvas.hidden=true;results.setAttribute('aria-busy','true');results.replaceChildren();status.textContent='Reading image…'
 try{
 const img=await createImageBitmap(file)
 if(token!==seq||!canvas.isConnected){img.close();return}
 const s=Math.min(1,960/Math.max(img.width,img.height))
 const w=canvas.width=Math.round(img.width*s),h=canvas.height=Math.round(img.height*s)
 ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);img.close();canvas.hidden=false
 ctx.lineWidth=Math.max(2,w/165);ctx.strokeStyle='#04bea5'
 if(plan){
 const rect=walls(ctx,w,h)
 if(!rect){status.textContent='Could not isolate the walls. Crop closer or enter dimensions.';return}
 const [x,y,X,Y]=rect
 ctx.strokeRect(x,y,X-x,Y-y)
 status.textContent='Check the green outline. Enter the actual width to estimate depth from the image.'
 results.innerHTML='<label>Width (cm)<input type="number" id="known" min="1" max="1500" placeholder="e.g. 420"></label><strong id="scaled"></strong><button type="button" class="primary" disabled>Review room dimensions</button><small>Wall thickness and perspective can affect the estimate. Applying dimensions rearranges this room.</small>'
 const input=results.querySelector('input'),btn=results.querySelector('button')
 input.oninput=()=>{
 const depth=Math.round(+input.value*(Y-y)/(X-x))
 btn.disabled=!input.checkValidity()||depth<1||depth>1500
 results.querySelector('strong').textContent=btn.disabled?'Check dimensions (1–1500 cm)':'Estimated depth · '+depth+' cm'
 btn.onclick=()=>{size();const fields=dialog.querySelectorAll('[name=d]');setDimension(fields[0],input.value);setDimension(fields[1],depth)}
 }
 return
 }
 status.textContent='Loading detector…'
 const {recognize}=await import(new URL('./detector/vision.js',location.href).href)
 if(token!==seq||!canvas.isConnected)return
 status.textContent='Looking for furniture…'
 const found=(await recognize(canvas)).filter(t=>map[t.class])
 if(token!==seq||!canvas.isConnected)return
 status.textContent=found.length?'Choose a match and check its size. Dimensions start at catalog defaults.':'No confident matches. Try a closer view or browse furniture.'
 found.forEach(({bbox,class:label,score},i)=>{
 const [x,y]=bbox,kind=map[label],n=Math.max(16,w/22)
 ctx.strokeRect(...bbox);ctx.fillStyle='#123646';ctx.fillRect(x,y,n*1.5,n*1.25);ctx.fillStyle='white';ctx.font='bold '+n+'px sans-serif';ctx.fillText(i+1,x+3,y+n)
 const b=document.createElement('button');b.type='button';b.className='light';b.textContent=(i+1)+' · '+catalog[kind][0]+' · '+Math.round(score*100)+'%';b.onclick=()=>edit(null,kind);results.append(b)
 })
 }catch(err){if(token===seq)status.textContent=plan?'Try a smaller JPG or PNG image.':'Could not analyze this image. Check your connection, try a smaller JPG or use the catalog.'}
 finally{if(token===seq)results.removeAttribute('aria-busy')}
 }
}
