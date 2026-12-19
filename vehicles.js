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
 info.innerHTML=`<p>Narrowest floor width <b>${c.w} cm</b> · depth <b>${c.d} cm</b> upright, <b>${c.fold} cm</b> folded. Opening <b>${c.opening} × ${c.h} cm</b>.</p>
 <a href="${c.url}" target="_blank" rel="noopener noreferrer">RiDC test vehicle</a> · Check your trim and market.
 <div class="row"><button type="button">Seats up</button><button type="button">Folded</button></div>
 <small>Use a seat setting to fill floor dimensions. Measure the usable height inside with the lid closed. Opening height is different.</small>`
 info.querySelectorAll('button').forEach((btn,i)=>btn.onclick=()=>{
 fields[0].value=Math.floor(c.w);fields[1].value=Math.floor(i?c.fold:c.d);fields[2].value=''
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
