import assert from 'node:assert/strict'
import {drawSocialFrame} from '../creator/social-film.js'
function render(summary){
 const labels=[]
 const ctx=new Proxy({fillText:t=>labels.push(t),createRadialGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*10})},{get:(o,k)=>k in o?o[k]:()=>{}})
 drawSocialFrame(ctx,{}, {account:{n:'X',id:'example',summary},data:{posts:[],comments:[],summary}},.4,null)
 return labels
}
assert.deepEqual(render({}),[])
const labels=render({likes:12,views:100})
assert(labels.includes('Likes')&&labels.includes('Views'))
assert(!labels.some(t=>/unavailable/i.test(t)))
console.log('Empty X post omitted and measured activity retained')
