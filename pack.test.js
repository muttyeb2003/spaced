import {pack,valid} from './pack.js'
import test from 'node:test'
import assert from 'node:assert/strict'
test('rotation restrictions',()=>{
const a={d:[2,4,6]},s=[6,2,4]
assert.equal(pack([a],s).length,1)
assert.equal(pack([{...a,up:true}],s).length,0)
})
test('stacking',()=>{
for(const fragile of [true,false])assert.equal(pack(Array(3).fill({d:[2,2,2],fragile}),[2,2,4]).length,fragile?1:2)
})
test('no floating or overlapping boxes',()=>{
let s=[30,30,30]
for(let i=0;i<40;i++){
 let l=pack(Array.from({length:16},()=>({d:s.map(()=>Math.ceil(Math.random()*20)||1),fragile:Math.random()<.3})),s)
 l.forEach((t,j)=>assert.ok(valid(t,l.slice(0,j),s)))
}
})
