export const kinds=['Study','Gaming','Nursery','Pet friendly','Guest suite','Kitchen','Family lounge','Accessible bedroom']
const sets=['desk chair shelf lamp plant','gaming chair sofa shelf lamp','crib wardrobe chair nightstand lamp','pet sofa table plant','bed nightstand wardrobe lamp','counter counter fridge table chair chair','sofa sofa table shelf plant lamp','bed nightstand wardrobe']
export function templateRoom(n,item){
 const r={name:kinds[n],size:[470,410,270],theme:n%4,mode:n===7?2:0,door:n===7?100:85,right:false,items:sets[n].split(' ').map(item),pref:[3,2,0,1,4,0,0,0][n],rug:n===3||n===6}
 if(n===1)r.led='#8764ed'
 return r
}
