export function sunlight({hour=12,month=3,latitude=31,facing=180}){
 const rad=Math.PI/180,lat=latitude*rad,dec=23.44*rad*Math.sin((month-3.3)*Math.PI/6),t=(hour-12)*15*rad
 const east=-Math.cos(dec)*Math.sin(t)
 const north=Math.cos(lat)*Math.sin(dec)-Math.sin(lat)*Math.cos(dec)*Math.cos(t)
 const up=Math.sin(lat)*Math.sin(dec)+Math.cos(lat)*Math.cos(dec)*Math.cos(t)
 const out=north*Math.cos(facing*rad)+east*Math.sin(facing*rad)
 const right=east*Math.cos(facing*rad)-north*Math.sin(facing*rad)
 return {up,right,out,lit:up>.02&&out>.01}
}
export function sunPatch(room){
 if(!room.sun||room.night||room.blinds||room.win===0)return ''
 const {up,right,out,lit}=sunlight(room.sun)
 if(!lit)return ''
 const [w,d,h]=room.size
 const mid=(room.center??74)/100,r=(room.win??33)/200
 const points=[[mid-r,.39],[mid+r,.39],[mid+r,.91],[mid-r,.91]].map(([x,y])=>[w*x-y*h*right/up,h*y*out/up])
 return `<defs><clipPath id="roomSun"><rect width="${w}" height="${d}"/></clipPath></defs><polygon points="${points.map(p=>p.join(',')).join(' ')}" fill="#ffcd4a" opacity=".53" clip-path="url(#roomSun)" pointer-events="none"/>`
}
export function preferences(room,{modal,change,esc,notify,engine,list}){
 const {hour=12,month=3,latitude=31,facing=180}=room.sun||{}
 const themes=['Japandi','Modern','Industrial','Scandinavian']
 modal('Light & style',`<label>Interior style<select name="interior"><option value="">Keep finishes</option>${themes.map((s,i)=>'<option value="'+i+'">'+s+'</option>').join('')}</select></label>
 <label>Layout preference<select name="pref">${['Balanced','Minimalist','Gaming','Study','Luxury'].map((s,i)=>'<option value="'+i+'" '+(room.pref===i?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 <small>Minimalist favours the perimeter. Gaming moves the desk away from the window. Study favours daylight. Luxury centres the bed. Applying a preference rearranges furniture.</small>
 <label>Back window faces<select name="facing">${['North','East','South','West'].map((s,i)=>'<option value="'+i*90+'" '+(facing===i*90?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 <div class="pair"><label>Latitude (°)<input name="latitude" type="number" step="any" required min="-89" max="89" value="${latitude}"></label>
 <label>Month<select name="month">${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').map((s,i)=>'<option value="'+(i+1)+'" '+(month===i+1?'selected':'')+'>'+s+'</option>').join('')}</select></label></div>
 <label>Solar time <output id="sunResult"></output><input name="hour" type="range" min="5" max="20" step="1" value="${hour}"></label>
 <small>Yellow on the floor plan estimates sunlight through one back window. Uses approximate seasonal angles and solar time. Ignores obstructions. Default latitude is 31° N.</small>`,f=>{
 const theme=f.get('interior'),pref=+f.get('pref')
 change(()=>{
 if(theme!==''){
 room.theme=[0,3,1,2][theme];room.rug=theme!=='2'
 room.items.filter(t=>t.kind==='bed').forEach(t=>t.style=[0,1,2,3][theme])
 room.interior=themes[theme]
 }
 room.pref=pref
 room.sun={hour:+f.get('hour'),month:+f.get('month'),facing:+f.get('facing'),latitude:+f.get('latitude')}
 room.night=false
 },pref!==(room.pref||0))
 },'Apply design')
 const form=document.querySelector('dialog form')
 form.oninput=()=>{
 const f=new FormData(form)
 const {lit,up}=sunlight(Object.fromEntries(['hour','month','facing','latitude'].map(k=>[k,+f.get(k)])))
 form.querySelector('output').textContent=f.get('hour')+':00 · '+(lit?'Direct light':up<=0?'After dark':'Indirect light')
 }
 form.oninput()
}
export function budget(room,{modal,esc,change}){
 const money=n=>'Rs '+n.toLocaleString('en-PK')
 modal('Furnishing budget','<p>Enter your own prices in PKR. Blank prices stay out of the total.</p><label>Room budget<input type="number" min="0" max="999999999" name="limit" value="'+(room.budget??'')+'"></label><div class="pair">'+room.items.map((t,i)=>'<label>'+esc(t.name)+'<input min="0" max="999999999" type="number" inputmode="numeric" name="cost'+i+'" value="'+(t.cost??'')+'"></label>').join('')+'</div><div id="amount" class="good"></div>',f=>change(()=>{
 room.budget=f.get('limit')===''?null:+f.get('limit')
 room.items.forEach((t,i)=>t.cost=f.get('cost'+i)===''?null:+f.get('cost'+i))
 }),'Keep prices')
 const form=document.querySelector('dialog form')
 form.oninput=()=>{
 const f=new FormData(form),costs=room.items.map((_,i)=>f.get('cost'+i)),total=costs.reduce((a,b)=>a+Number(b),0),left=+f.get('limit')-total
 const out=form.querySelector('#amount')
 out.textContent=money(total)+(f.get('limit')!==''?' · '+money(Math.abs(left))+(left<0?' over':' remaining'):'')+' · '+costs.filter(v=>v==='').length+' unpriced'
 out.className=f.get('limit')!==''&&left<0?'bad':'good'
 }
 form.oninput()
}
