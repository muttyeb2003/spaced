import {setDimension,lengthText,dimensions} from './units.js'
export const cars=[
 {
  "name": "Honda Jazz 1.3 i-VTEC Elegance · 2015 hatch",
  "w": 101,
  "d": 70.1,
  "fold": 149.5,
  "h": 88.6,
  "opening": 81.4,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/jazz-13-i-vtec-elegance-5dr-hatch-2015"
 },
 {
  "name": "Toyota Corolla 1.8 Hybrid · 2019 hatch",
  "w": 66.5,
  "d": 80.5,
  "fold": 152,
  "h": 76.5,
  "opening": 99,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/corolla-18-hybrid-5dr-hatch-2019"
 },
 {
  "name": "Suzuki Swift 1.2 · 2018 hatch",
  "w": 100.6,
  "d": 67.5,
  "fold": 126,
  "h": 86.8,
  "opening": 86.5,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/swift-12-5dr-hatch-2018"
 },
 {
  "name": "Toyota Yaris T3 1.0 · 3-door hatch",
  "w": 98,
  "d": 61,
  "fold": 103,
  "h": 89,
  "opening": 83.9,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/toyota-yaris-vvt-i-sport-t3-10-3dr-hatch"
 },
 {
  "name": "Honda Civic 1.6 i-DTEC · 2018 hatch",
  "w": 86.5,
  "d": 92.4,
  "fold": 172,
  "h": 70.5,
  "opening": 92.4,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/civic-16-i-dtec-5dr-hatch-2018"
 },
 {
  "name": "Kia Sportage GT-Line AWD · 2022",
  "w": 103.5,
  "d": 90,
  "fold": 168.5,
  "h": 73,
  "opening": 105,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/sportage-16-t-gdi-ecodynamics-gt-line-awd-dct-5dr"
 },
 {
  "name": "Suzuki Baleno 1.0 · 2016 hatch",
  "w": 100.7,
  "d": 71,
  "fold": 139,
  "h": 83,
  "opening": 83.5,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/baleno-10-5dr-hatch-2016"
 },
 {
  "name": "Toyota Prius Executive Hybrid · 2016",
  "w": 84.6,
  "d": 91.5,
  "fold": 169.5,
  "h": 71.7,
  "opening": 91.3,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/prius-18-hybrid-executive-5dr-hatch-2016"
 },
 {
  "name": "Toyota RAV4 · 2019",
  "w": 100,
  "d": 101,
  "fold": 180.5,
  "h": 86.5,
  "opening": 104,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/rav4-5dr-saloon-2019"
 },
 {
  "name": "Hyundai Tucson 1.6 Hybrid · 2021",
  "w": 104,
  "d": 91,
  "fold": 172.5,
  "h": 80.8,
  "opening": 102,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/tucson-16-hybrid-5dr-saloon-2021-1"
 },
 {
  "name": "Honda CR-V 1.5 · 2019",
  "w": 100.8,
  "d": 96,
  "fold": 180,
  "h": 91.8,
  "opening": 106,
  "url": "https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/cr-v-15-5dr-saloon-2019"
 }
]
export function vehicleForm(dialog,plan,esc){
 const type=dialog.querySelector('[name=type]'),fields=[...dialog.querySelectorAll('[name=d]')]
 const box=document.createElement('section')
 box.className='garage'
 box.innerHTML=`<label>Car model and year<input autocomplete="off" type="search" maxlength="65" name="vehicle" placeholder="Search Swift, Civic, Corolla…" value="${esc(plan.vehicle||'')}"></label>
 <div id="models"></div><div id="details"></div><small>Can't find your car? Type its name, then scan or enter usable dimensions. Saving the plan keeps the model and size.</small>`
 type.parentElement.after(box)
 const q=box.querySelector('input'),results=box.querySelector('#models'),info=box.querySelector('#details')
 function find(){
 const matches=cars.filter(c=>q.value.toLowerCase().trim().split(/\s+/).every(word=>c.name.toLowerCase().includes(word)))
 info.replaceChildren()
 results.replaceChildren()
 for(const c of matches){
 const btn=document.createElement('button')
 btn.type='button';btn.textContent=c.name
 btn.onclick=()=>choose(c)
 results.append(btn)
 }
 }
 function choose(c){
 q.value=c.name;results.replaceChildren()
 info.innerHTML=`<p>Narrowest floor width <b>${lengthText(c.w)}</b> · depth <b>${lengthText(c.d)}</b> upright, <b>${lengthText(c.fold)}</b> folded. Opening <b>${dimensions([c.opening,c.h])}</b>.</p>
 <a href="${c.url}" target="_blank" rel="noopener noreferrer">RiDC test vehicle</a> · Check your trim and market.
 <div class="row"><button type="button">Seats up</button><button type="button">Folded</button></div>
 <small>Use a seat setting to fill floor dimensions. Measure the usable height inside with the lid closed. Opening height is different.</small>`
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
 setDimension(fields[0],Math.floor(c.w));setDimension(fields[1],Math.floor(i?c.fold:c.d));setDimension(fields[2],'')
 fields[2].placeholder='Measure';fields[2].focus()
 info.querySelectorAll('button').forEach(b=>b.classList.toggle('dark',b===btn))
 })
 }
 q.oninput=q.onfocus=find
 const match=cars.find(c=>c.name===q.value)
 if(match)choose(match)
 function sync(){box.hidden=+type.value!==0}
 type.addEventListener('change',sync);sync()
}
