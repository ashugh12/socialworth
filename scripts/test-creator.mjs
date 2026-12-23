import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import app from '../dist-creator/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync('./creator/0000_cards.sql','utf8'))
const DB={prepare(sql){return {bind(...args){let st=db.prepare(sql);return {first:()=>st.get(...args),run:()=>st.run(...args)}}}},batch:qs=>qs.map(q=>q.run())}
globalThis.fetch=async()=>new Response('unavailable',{status:503})
const origin='https://example.invalid',owner='owner@example.invalid',room='/visitor-console'
async function call(path,data,identity='',code=200){
 const r=await app.fetch(new Request(origin+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,'oai-authenticated-user-email':identity},body:JSON.stringify(data)}),{DB,ANALYTICS_OWNER:owner})
 assert.equal(r.status,code,path)
 if(r.headers.get('Content-Type')?.includes('application/json'))return r.json()
}
await call(room,undefined,'',302)
await call(room+'/live',undefined,'',404)
await call(room,undefined,'somebody@example.invalid',404)
await call(room+'/live',undefined,'somebody@example.invalid',404)
await call(room,undefined,owner)
for(const ch of ['a','b','a'])await call('/api/pulse',{browser:ch.repeat(32)})
assert.deepEqual(await call(room+'/live',undefined,owner),{total:2,today:2,online:2})
const accounts=[{u:'https://github.com/creator',worth:1.25}]
const a=await call('/api/cards',{accounts,theme:'Nova'})
const b=await call('/api/cards',{accounts,theme:'Ronin'})
assert.notEqual(a.id,b.id)
assert.equal((await call('/api/cards/'+a.id)).theme,'Nova')
await call('/api/cards',{accounts:[{u:'https://example.invalid/creator'}]},'',400)
await call('/api/cards',{accounts:[accounts[0],accounts[0]]},'',400)
await call('/api/cards/zz',undefined,'',404)
console.log('Passed owner gate, guest denial, distinct browser count, snapshot separation, invalid links and duplicate rejection')
