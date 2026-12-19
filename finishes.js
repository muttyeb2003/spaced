export function finishesPanel(r,modal,change){
 const menu=(label,k,opts)=>'<label>'+label+'<select name="'+k+'">'+opts.map((v,i)=>'<option value="'+i+'" '+(r[k]===i?'selected':'')+'>'+v+'</option>').join('')+'</select></label>'
 modal('Windows & materials',menu('Floor','floor',['Natural oak','Walnut','Porcelain tiles','Smoked oak'])+
 '<div class="pair"><label>Wall colour<input type="color" name="paint" value="'+(r.wallColor||'#d9e6da')+'"></label><label>Accent light<input type="color" name="glow" value="'+(r.led||'#8b5cf6')+'"></label></div>'+
 '<label><input type="checkbox" name="slats" '+(r.slats?'checked':'')+'> Timber accent wall</label><label><input type="checkbox" name="led" '+(r.led?'checked':'')+'> LED lighting</label>'+
 '<label>Window width (% of wall)<input type="number" min="0" max="85" name="win" required value="'+(r.win??33)+'"></label><label>Window centre (% from left)<input name="center" type="range" min="0" max="100" value="'+(r.center??74)+'"></label><label><input type="checkbox" name="blinds" '+(r.blinds?'checked':'')+'> Close blinds</label><p>Set width to zero for a solid wall. Centre stays inside the wall. Changes appear in 3D and Walk.</p>',f=>{
 const win=+f.get('win'),center=Math.max(win/2+3,Math.min(97-win/2,+f.get('center')))
 change(()=>Object.assign(r,{wallColor:f.get('paint'),floor:+f.get('floor'),led:f.has('led')?f.get('glow'):'',slats:f.has('slats'),blinds:f.has('blinds'),win,center:Math.round(center)}))
 },'Apply finishes')
}
