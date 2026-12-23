export const units={mm:['Millimetres',.1],cm:['Centimetres',1],m:['Metres',100],in:['Inches',2.54],ft:['Feet (decimal)',30.48]}
export let unit='cm'
try{
 const saved=localStorage.getItem('spacedUnit')
 if(Object.hasOwn(units,saved))unit=saved
}catch{}
export function setUnit(key){
 if(!Object.hasOwn(units,key))return
 localStorage.setItem('spacedUnit',key)
 unit=key
 document.dispatchEvent(new Event('unitschange'))
}
export function displayNumber(cm,key=unit){
 const decimals={mm:0,cm:1,m:3,in:2,ft:3}
 return +(+cm/units[key][1]).toFixed(decimals[key])
}
export const lengthText=(cm,key=unit)=>displayNumber(cm,key)+' '+key
export const dimensions=(values,separator=' × ')=>values.map(n=>displayNumber(n)).join(separator)+' '+unit
export const imperial=()=>unit==='in'||unit==='ft'
export const areaText=(sqm,digits=1)=>(imperial()?sqm/.09290304:sqm).toFixed(digits)+(imperial()?' ft²':' m²')
// Keep the solver and saved designs in whole cm. Display rounding must never
// add or lose a centimetre when an unchanged form is submitted.
export function cmValue(value,inside=false){
 const cm=Number(value)*units[unit][1]
 const nearest=Math.round(cm)
 if(displayNumber(nearest)===Number(value))return nearest
 return inside?Math.floor(cm):Math.ceil(cm)
}
export function configureField(field){
 field.min=displayNumber(1)
 field.max=displayNumber(1500)
 field.step=unit==='cm'?'1':'any'
 field.inputMode=unit==='cm'||unit==='mm'?'numeric':'decimal'
}
export function setDimension(field,cm){
 field.value=cm===''?'':displayNumber(cm)
 field.dispatchEvent(new Event('change'))
}
export function readForm(form){
 const data=new FormData(form)
 if(unit!=='cm'&&data.has('d')){
 const values=data.getAll('d')
 data.delete('d')
 values.forEach(v=>data.append('d',cmValue(v,data.has('type'))))
 }
 return data
}
export function lengthField(name,cm,title,min=0,max=1500){
 return '<label>'+title.replace('(cm)','('+unit+')')+'<input name="'+name+'" type="number" step="'+(unit==='cm'?'1':'any')+'" inputmode="decimal" min="'+displayNumber(min)+'" max="'+displayNumber(max)+'" required value="'+(cm===''?'':displayNumber(cm))+'"></label>'
}
