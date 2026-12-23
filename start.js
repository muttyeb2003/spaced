import {mark} from './motion.js'
import roomBase from './art/start-room-base.webp'
import roomPart from './art/start-room-part.webp'
import carBase from './art/start-car-base.webp'
import carPart from './art/start-car-part.webp'

// One question, two answers. The pictures come from the app's own 3D.
export function startPage({icon,actions}){
 const card=(key,title,text,base,part)=>`<button type="button" class="choice ${key}" data-go="${key}"><span class="picture" aria-hidden="true"><img src="${base}" width="720" height="500" alt=""><img class="part" src="${part}" width="720" height="500" alt=""></span><strong>${title}</strong><span class="what">${text}</span></button>`
 document.body.insertAdjacentHTML('afterbegin',`<main id="start" hidden><header class="startBar"><span class="logo"><b>${mark}</b>Spaced</span><button type="button" data-go="projects">${icon('folder-open')}Projects</button><button type="button" data-go="settings" aria-label="Settings">${icon('settings')}</button></header>
 <h1>What do you want to fit?</h1>
 <div class="choices">${card('room','Furniture in a room','Will it fit, and will its doors still open?',roomBase,roomPart)}${card('car','Bags in a car','Pick your car and see what goes in the boot.',carBase,carPart)}</div>
 <button type="button" class="peek" data-go="house">${icon('move-3d')}Walk around a sample house</button></main>`)
 const page=document.getElementById('start')
 page.addEventListener('click',e=>{
 const b=e.target.closest('[data-go]')
 if(b)actions[b.dataset.go]()
 })
 return page
}
