// Boot sizes in centimetres. Measured cars come from RiDC, a UK charity that
// measures real cars: narrowest floor width, floor length with the seats up,
// floor length with them folded, then the opening's width and height.
// Cars nobody publishes sizes for carry the litres on PakWheels, or nothing.
const R='https://ridc.org.uk/features-reviews/out-and-about/choosing-car/car/'
const P='https://www.pakwheels.com/new-cars/'
const car=(brand,model,body,from,to,sizes,link,more={})=>{
 const [w,d,fold,opening,h]=sizes||[]
 const url=!link?'':link.startsWith('http')?link:sizes?R+link:P+link+'/specifications/'
 return {id:[brand,model,body,from].filter(Boolean).join('-').toLowerCase().replace(/[^a-z0-9]+/g,'-'),brand,model,body,from,to,...sizes&&{w,d,fold,opening,h},url,...more}
}
export const cars=[
 car('Honda','Civic','sedan',2016,2021,[102.5,90.1,182.5,87.4,55.5],'civic-limousine-4dr-saloon-2019',{litres:'355',also:'civic x oriel rs turbo 1.8 1.5 tenth generation',shelf:55,noFold:true}),
 car('Honda','Civic','sedan',2022,0,null,'honda/civic',{litres:'409',also:'rs oriel eleventh generation'}),
 car('Honda','Civic','sedan',2012,2015,null,'',{also:'rebirth oriel vti prosmatec ninth generation'}),
 car('Honda','Civic','sedan',2006,2012,null,'',{also:'reborn oriel vti prosmatec eighth generation'}),
 car('Honda','Civic','hatchback',2017,2021,[86.5,92.4,172,92.4,70.5],'civic-16-i-dtec-5dr-hatch-2018'),
 car('Honda','City','sedan',2009,0,null,'honda/city',{litres:'506 to 510',also:'aspire ivtec'}),
 car('Honda','BR-V','',2017,0,null,'honda/br-v',{litres:'223',also:'brv ivtec'}),
 car('Honda','HR-V / Vezel','',2014,2021,[101,80.5,159,113,86.1],'honda-hr-v-15-i-vtec-executive-5dr-saloon-2016',{also:'hrv vezel hybrid',shelf:55}),
 car('Honda','HR-V','',2022,0,null,'honda/hr-v',{litres:'319 to 335',also:'hrv'}),
 car('Honda','Fit / Jazz','',2008,2013,[101.6,64,136,89,87.6],'honda-jazz-14-5dr-hatchback-2009'),
 car('Honda','Fit / Jazz','',2014,2020,[101,70.1,149.5,81.4,88.6],'jazz-13-i-vtec-elegance-5dr-hatch-2015',{also:'hybrid',shelf:56}),
 car('Honda','Fit / Jazz','',2020,0,[99.7,65.5,143,85.9,84.6],'jazz-15-i-mmd-5dr-hatch-2020',{also:'hybrid',shelf:57}),
 car('Honda','CR-V','',2012,2017,[97,97,162,107.8,91],'cr-v-16-i-dtec-executive-4wd-5dr-saloon-2016',{also:'crv',shelf:54}),
 car('Honda','CR-V','',2018,2022,[100.8,96,180,106,91.8],'cr-v-15-5dr-saloon-2019',{also:'crv',shelf:53}),
 car('Honda','N-WGN','',2013,0,null,'',{also:'nwgn n wagon'}),
 car('Suzuki','Alto','',2019,0,null,'suzuki/alto',{litres:'125',also:'660 vx vxr vxl ags'}),
 car('Suzuki','Mehran','',1989,2019,null,'',{also:'vx vxr'}),
 car('Suzuki','Cultus / Celerio','',2015,0,[98.9,62.9,121,83.6,87.5],'https://ridc.org.uk/5254',{litres:'254',also:'vxr vxl ags new shape'}),
 car('Suzuki','Cultus','older shape',2000,2017,null,'',{also:'vxr vxl'}),
 car('Suzuki','Wagon R','',2014,0,null,'suzuki/wagon-r',{litres:'180',also:'wagonr vxr vxl ags'}),
 car('Suzuki','Swift','',2017,2024,[100.6,67.5,126,86.5,86.8],'swift-12-5dr-hatch-2018',{litres:'265',also:'gl glx cvt',shelf:54}),
 car('Suzuki','Baleno','',2016,2022,[100.7,71,139,83.5,83],'baleno-10-5dr-hatch-2016'),
 car('Suzuki','Ciaz','sedan',2017,0,null,'suzuki/ciaz',{litres:'490'}),
 car('Suzuki','Every','',2024,0,null,'suzuki/every',{litres:'650',also:'van'}),
 car('Suzuki','Bolan','',1982,2024,null,'suzuki/bolan',{litres:'550',also:'van carry daba'}),
 car('Suzuki','Vitara','',2015,2018,[97.5,77.8,150.5,108.4,84.6],'vitara-16-ddis-comfort-allrad-5dr-saloon-2015',{litres:'375',also:'glx',shelf:55}),
 car('Suzuki','Vitara','',2019,0,[103,76,151,100.8,84.9],'vitara-5dr-saloon-2019',{litres:'375',also:'glx',shelf:55}),
 car('Suzuki','S-Cross','',2013,2021,[103.4,80.6,155,102.2,83],'sx4-s-cross-5dr-saloon-2017',{also:'sx4 scross',shelf:45}),
 car('Suzuki','Jimny','',2018,0,[102.4,22,94.8,101,76.9],'jimny-3dr-4x4-2018'),
 car('Toyota','Corolla','sedan',2014,0,null,'toyota/corolla',{litres:'470',also:'altis grande gli xli x'}),
 car('Toyota','Corolla','sedan',2008,2014,null,'',{also:'altis gli xli older shape'}),
 car('Toyota','Corolla','hatchback',2019,0,[66.5,80.5,152,99,76.5],'corolla-18-hybrid-5dr-hatch-2019'),
 car('Toyota','Corolla Cross','',2021,0,null,'toyota/corolla-cross',{litres:'436 to 487',also:'hybrid'}),
 car('Toyota','Yaris','sedan',2020,0,null,'toyota/yaris',{litres:'476',also:'ativ gli'}),
 car('Toyota','Vitz / Yaris','hatchback',2011,2020,[100.5,67.9,132.9,87.9,86.6],'yaris-15-5dr-hatch-2017',{shelf:48}),
 car('Toyota','Vitz / Yaris','3-door',2005,2010,[98,61,103,83.9,89],'toyota-yaris-vvt-i-sport-t3-10-3dr-hatch'),
 car('Toyota','Aqua','',2011,0,null,'',{also:'hybrid prius c'}),
 car('Toyota','Passo','',2004,0,null,''),
 car('Toyota','Raize','',2019,0,null,'toyota/raize',{litres:'369',also:'rocky'}),
 car('Toyota','Premio','sedan',2007,2021,null,'toyota/premio',{litres:'475',also:'allion'}),
 car('Toyota','Prius','',2009,2015,[98,85.1,178.5,99.4,59.7],'toyota-prius-18-hybrid-5dr-hatch-2012',{also:'hybrid'}),
 car('Toyota','Prius','',2016,2022,[84.6,91.5,169.5,91.3,71.7],'prius-18-hybrid-executive-5dr-hatch-2016',{also:'hybrid'}),
 car('Toyota','C-HR','',2016,2023,[71,82,154.6,96.3,79.4],'c-hr-18-hybrid-5dr-saloon-2017',{litres:'377',also:'chr hybrid',shelf:43}),
 car('Toyota','RAV4','',2019,0,[100,101,180.5,104,86.5],'rav4-5dr-saloon-2019',{also:'rav',shelf:43}),
 car('Toyota','Fortuner','',2016,0,null,'toyota/fortuner',{litres:'296',also:'legender sigma'}),
 car('Daihatsu','Mira','',2006,0,null,'',{also:'es'}),
 car('Daihatsu','Cuore','',2000,2012,null,''),
 car('Nissan','Dayz','',2013,0,null,''),
 car('Kia','Sportage','older shape',2016,2025,[103.5,87,167,103.9,80.5],'sportage-20-5dr-saloon-2018',{also:'alpha fwd awd',shelf:42}),
 car('Kia','Sportage','new shape, UK model',2022,0,[103.5,90,168.5,105,73],'sportage-16-t-gdi-ecodynamics-gt-line-awd-dct-5dr',{also:'l',shelf:47}),
 car('Kia','Picanto','sold in Pakistan',2019,0,null,'kia/picanto',{litres:'200'}),
 car('Kia','Picanto','UK model',2017,0,[98.5,46,110,91,82.8],'picanto-12-5dr-hatch-2021',{shelf:51}),
 car('Kia','Stonic','',2017,0,[104.5,68.9,136.5,99.3,78.5],'https://ridc.org.uk/5665',{litres:'352',also:'ex',shelf:51}),
 car('Kia','Sorento','third row folded',2015,2024,[105.3,118.3,197.1,107,77.4],'sorento-22-5dr-saloon-2018',{also:'7 seater'}),
 car('Kia','Carnival','',2021,0,null,'kia/carnival',{litres:'990',also:'van'}),
 car('Hyundai','Tucson','older shape',2015,2024,[99,90,154.5,106.4,82],'tucson-16-5dr-saloon-2018',{also:'fwd awd gls',shelf:46}),
 car('Hyundai','Tucson','new shape',2021,0,[104,91,172.5,102,80.8],'tucson-16-hybrid-5dr-saloon-2021-1',{also:'hybrid',shelf:42}),
 car('Hyundai','Elantra','sedan',2016,0,null,'hyundai/elantra',{litres:'402',also:'gl gls'}),
 car('Hyundai','Sonata','sedan',2020,0,null,'hyundai/sonata',{litres:'480 to 510'}),
 car('Hyundai','Santa Fe','',2018,2023,[107.3,117.5,198,104.8,76.8],'santa-fe-5dr-saloon-2018',{also:'hybrid'}),
 car('Hyundai','Ioniq','',2016,2022,[97.7,94.4,164,93.5,76.2],'ioniq-hybrid-premium-5dr-hatch-2016',{also:'hybrid'}),
 car('Changan','Alsvin','sedan',2021,0,null,'changan/alsvin',{litres:'436',also:'lumiere'}),
 car('Changan','Oshan X7','',2022,0,null,'',{also:'futuresense 7 seater'}),
 car('MG','ZS','',2018,0,null,'mg/zs',{litres:'443'}),
 car('MG','ZS EV','',2019,0,[87.8,79,152,95.2,88.5],'zs-ev-luxury-5dr-saloon-2021',{also:'electric'}),
 car('MG','HS','',2019,0,null,'',{also:'phev trophy essence'}),
 car('MG','3','',2024,0,[77,67.5,138,88,74.5],'mg3-15-hybrid-5dr-hatch-2024',{also:'mg3'}),
 car('Haval','H6','',2021,0,null,'',{also:'hev'}),
 car('Haval','Jolion','',2021,0,null,'haval/jolion',{litres:'337 to 390',also:'hev'}),
 car('Proton','Saga','sedan',2021,0,null,''),
 car('Proton','X70','',2020,0,null,'proton/x70',{litres:'515'}),
 car('BYD','Atto 3','',2022,0,[96,80.5,160.5,102,82.9],'atto-3-design-5dr-saloon-2023',{also:'electric'}),
 car('Peugeot','3008','',2016,2023,[105.4,91.9,165,105.9,80.8],'3008-5dr-saloon-2017',{shelf:52}),
 car('Tesla','Model 3','',2017,0,[94.5,106.5,184.5,99.5,51.3],'model-3-5dr-hatch-2019',{also:'electric',shelf:45}),
 car('Mercedes','C-Class','sedan',2014,2021,[95.6,100.6,178.6,76.6,46.3],'c-200-4dr-saloon-2018',{also:'benz c200 c180'}),
 car('BMW','X3','',2018,2024,[109.6,95.2,177.5,112,78.7],'x3-xdrive-5dr-saloon-2022'),
 car('Audi','Q3 Sportback','',2019,0,[100,91,167,113.6,73.5],'q3-sportback-5dr-saloon-2020')
]
export const carName=c=>[c.brand,c.model,c.body].filter(Boolean).join(' ')
export const findCar=id=>cars.find(c=>c.id===id)
export const carYears=c=>c.to?c.from+' to '+c.to:c.from+' on'
// shelf is the height from floor to parcel shelf, mostly measured by km77 in Spain
// (lowest figure). The Civic sedan's was taped by an owner on CivicX.
// noFold: sold in Pakistan with back seats that don't fold.
// Where nobody has measured the height, start low until it is.
export const guessHeight=40
const plain=s=>s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9. ]+/g,' ').trim()
// Words people add that don't pick out a model.
const filler=/^(car|cars|model|the|my|a|and|auto|automatic|manual|gari|new|old|boot|trunk|dickey|digi|petrol|diesel|cvt|litres?|liters?|cc|l|saloon|\d\.\d+l?|\d{3,4}cc|\d)$/
// Best matches first. exact is false when a word matched nothing we know.
export function findCars(query){
 const words=plain(query).split(/\s+/).filter(Boolean).map(w=>w==='saloon'?'sedan':w==='hatch'?'hatchback':w)
 if(!words.length)return {list:[],exact:true}
 let exact=false
 const list=cars.map((c,i)=>{
 const name=plain(carName(c)),parts=name.split(' '),extra=plain(c.also||'').split(' ')
 let score=0,real=0,missed=0
 words.forEach((w,j)=>{
 if(/^(19|20)\d\d$/.test(w)){const y=+w;if(y>=c.from&&(!c.to||y<=c.to))score+=3;else{score-=6;missed++}return}
 if(parts.includes(w)){score+=5;real++}
 else if(parts.some(t=>t.startsWith(w))){score+=3;real++}
 else if(extra.includes(w)){score+=2;real++}
 else if(w.length>1&&(name.replaceAll(' ','').includes(w)||extra.some(t=>t.startsWith(w)))){score+=1.5;real++}
 // "wagon r", "h r v": letters split across words
 else if(j&&name.replaceAll(' ','').includes(words[j-1]+w)){score+=1;real++}
 else if(!filler.test(w)){score-=5;missed++}
 })
 if(!real)return null
 if(!missed)exact=true
 return {c,missed,score:score-i/1000}
 }).filter(Boolean).sort((a,b)=>a.missed-b.missed||b.score-a.score)
 return {list:list.filter(r=>exact?!r.missed:r.score>-4).map(r=>r.c),exact}
}
export const popular=['honda-civic-sedan-2016','toyota-corolla-sedan-2014','suzuki-alto-2019','honda-city-sedan-2009','suzuki-cultus-celerio-2015','suzuki-swift-2017','suzuki-wagon-r-2014','toyota-yaris-sedan-2020','kia-sportage-older-shape-2016','hyundai-tucson-older-shape-2015','honda-hr-v-vezel-2014','toyota-vitz-yaris-hatchback-2011'].map(id=>cars.find(c=>c.id===id))
// Sizes people measured themselves always win over the published ones.
const shelf='spacedBoots'
function own(){try{return JSON.parse(localStorage[shelf]||'{}')||{}}catch{return {}}}
export function remember(id,sizes){try{localStorage[shelf]=JSON.stringify({...own(),[id]:{...own()[id],...sizes}})}catch{}}
export function forget(id){try{const all=own();delete all[id];localStorage[shelf]=JSON.stringify(all)}catch{}}
export function bootOf(c){
 const mine=own()[c.id]||{}
 const at=(key,round=Math.floor)=>mine[key]??(c[key]?round(c[key]):null)
 return {w:at('w'),d:at('d'),fold:mine.fold!==undefined?mine.fold:c.noFold?null:at('fold'),h:mine.h??c.shelf??guessHeight,name:mine.name,mine:Object.keys(mine).length>0,guessed:mine.h==null&&!c.shelf}
}
// Can the item go through the opening, whichever way you turn it?
export function throughOpening(size,c){
 if(!c?.opening)return true
 const [a,b]=[...size].sort((x,y)=>x-y),hole=[c.opening,c.h].sort((x,y)=>x-y)
 return a<=hole[0]&&b<=hole[1]
}
