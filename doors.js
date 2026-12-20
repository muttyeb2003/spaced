import {entrance,swingMargin} from './layout.js'
export const finishes=['Oak panels','Frosted glass','Midnight','Sliding oak']
export function doorSpec(room){
 const {x,w}=entrance(room)
 return {x,w,z:room.size[1],h:Math.min(room.size[2],room.doorHeight||205),reverse:room.hinge??room.right,slide:room.finish===3}
}
export function setLeaf(leaf,t){
 if(!leaf)return
 const {slide,w}=leaf.userData
 leaf.rotation.y=slide?0:t*Math.PI/2
 leaf.position.x=slide?-w*t:0
}
export function doorModel(room,root,group,box){
 const spec=doorSpec(room),{x,w,z,h,reverse,slide}=spec
 if(!w)return
 const anchor=group(root,x+(reverse?w:0),0,z)
 anchor.scale.x=reverse?-1:1
 const leaf=group(anchor,0,0,slide?5:-1)
 leaf.name='doorPanel';leaf.userData=spec
 const ink='#273938',oak='#b88152',frame=room.finish===2?ink:'#f8efe0'
 for(const a of [-2, w+2])box(anchor,frame,a,h/2,0,4,h,8,1)
 box(anchor,frame,w/2,h+2,0,w+8,5,8,1)
 if(slide)box(anchor,ink,0,h+1,6,w*2,3,3)
 const c=room.finish===2?ink:oak
 box(leaf,room.finish===1?'#8fc5cd':c,w/2,h/2,0,w,h,3,1,room.finish===1?.62:1)
 for(const sign of [-1,1]){
 for(const a of [.06,.94])box(leaf,c,w*a,h/2,sign*1.6,w*.1,h,1,1)
 for(const y of [.05,.44,.95])box(leaf,c,w/2,h*y,sign*1.6,w,h*.08,1,1)
 for(const y of [.245,.695])box(leaf,room.finish===1?'#b4dedc':room.finish===2?'#354846':'#ce9965',w/2,h*y,sign*1.7,w*.71,h*(y<.4?.26:.38),1,1,room.finish===1?.38:1)
 box(leaf,'#d6ad66',w*.85,h*.49,sign*3,4,9,3,1)
 box(leaf,ink,w*.80,h*.5,sign*5,slide?3:w*.15,slide?20:3,3,1)
 }
 setLeaf(leaf,+!!room.open)
}
export function doorPlan(room,u){
 const {x,w,z,reverse,slide}=doorSpec(room)
 if(!w)return ''
 return `<g transform="translate(${x+(reverse?w:0)} ${z}) scale(${reverse?-1:1} 1)">
 <path d="M0 0h${w}" stroke="#fffef9" stroke-width="${10*u}"/>
 ${slide?`<path d="M${-w} 0H${w}" stroke="#795832" stroke-dasharray="6 4" stroke-width="${2*u}"/>`:`<path d="M0 0V${-w}A${w} ${w} 0 0 1 ${w} 0Z" fill="#ffecd2" stroke="#b87940" stroke-width="${2*u}" stroke-dasharray="5 3"/>`}
 <path id="doorLine" d="M0 0H${w}" stroke="#945725" stroke-width="${6*u}" transform="${doorTransform(room,+!!room.open)}"/>
 <circle r="${4*u}" fill="#203b38"/></g>`
}
export const doorTransform=(room,t)=>room.finish===3?'translate('+(-room.door*t)+' 0)':'rotate('+(-90*t)+')'
export function doorEditor(room,modal,notify,apply){
 const {x,w,h,reverse}=doorSpec(room)
 modal('Room door',`<label>Style<select name="finish">${finishes.map((s,i)=>'<option value="'+i+'" '+(room.finish===i?'selected':'')+'>'+s+'</option>').join('')}</select></label>
 <div class="pair"><label>Width (cm)<input required type="number" name="width" min="0" max="${room.size[0]}" value="${w}"></label><label>Height (cm)<input required type="number" name="height" min="1" max="${room.size[2]}" value="${h}"></label></div>
 <label>Distance from left corner (cm)<input name="offset" type="number" required min="0" max="${room.size[0]}" value="${x}"></label>
 <label>Hinge or sliding direction<select name="hinge"><option value="0">Left</option><option value="1" ${reverse?'selected':''}>Right</option></select></label>
 <p>Front wall · Set width to 0 to remove. Hinged doors keep furniture ${swingMargin} cm clear of the swing. Sliding panels run outside the room. Furniture stays in place unless it blocks the new door.</p>`,f=>{
 const door=+f.get('width'),offset=+f.get('offset'),finish=+f.get('finish'),hinge=!!+f.get('hinge')
 if(offset+door>room.size[0]||door>room.size[1]){notify('Reduce width or offset to fit the room');return false}
 if(finish===3&&(hinge?room.size[0]-offset-door:offset)<door){notify('Leave one panel width on the sliding side or change direction');return false}
 return apply({door,offset,finish,hinge,doorHeight:+f.get('height'),open:false})
 },'Apply door')
 const fields=document.querySelector('dialog form').elements
 fields.finish.onchange=()=>{
 if(fields.finish.value!=='3')return
 const a=+fields.width.value,left=+fields.offset.value,right=room.size[0]-a-left
 if(left<a&&right>=a)fields.hinge.value='1'
 if(right<a&&left>=a)fields.hinge.value='0'
 }

}
