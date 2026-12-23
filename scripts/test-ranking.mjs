import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
const {default:app}=await import(pathToFileURL(path.resolve('dist/server/index.js')))
const db=new DatabaseSync(':memory:')
function migrate(n){
 const file=fs.readdirSync('drizzle').sort()[n]
 db.exec(fs.readFileSync('drizzle/'+file,'utf8'))
}
migrate(0);migrate(1)
function seed(host,platform,handle,worth){
 const key=host+'/'+handle
 db.prepare("INSERT INTO ranked_profiles(profile_key,url,platform,handle,worth,scope,metrics_json,checked_at,next_at,status,username) VALUES(?,?,?,?,?,'Public API','{}',?,?,'fresh',?)").run(key,'https://'+key,platform,handle,worth,Date.now(),Date.now()+86400000,handle+'-'+platform.toLowerCase())
}
seed('github.com','GitHub','sample',112)
seed('dev.to','DEV Community','sample',84)
seed('github.com','GitHub','nova',121)
migrate(2);migrate(3);migrate(4)
const DB={
 prepare(sql){
  const q=db.prepare(sql)
  return {args:[],bind(...args){this.args=args;return this},all(){return {results:q.all(...this.args)}},first(){return q.get(...this.args)},run(){return {meta:q.run(...this.args)}}}
 },
 batch(stmts){db.exec('BEGIN');try{const res=stmts.map(s=>s.run());db.exec('COMMIT');return res}catch(e){db.exec('ROLLBACK');throw e}}
}
const ctx={waitUntil(p){p.catch(console.error)}}
let bio=''
globalThis.fetch=async(url)=>Response.json({bio,summary:bio,followers:10,login:'sample'})
async function request(body,query='',status=200){
 const r=await app.fetch(new Request('https://example.com/api/leaderboard'+query,body?{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://example.com'},body:JSON.stringify(body)}:{}),{DB},ctx)
 const data=await r.json()
 assert.equal(r.status,status,JSON.stringify(data).slice(0,240))
 return data
}
const url='https://github.com/sample',username='orbit'
assert.equal((await request()).rows.length,3)
assert.equal((await request({url})).rank,2)
const proof=await request({action:'begin',url,username})
const check={action:'verify',requestId:proof.requestId}
await request(check,'',422)
bio=proof.proof
const {token}=await request(check)
assert.ok(token)
await request(check,'',422)
await request({action:'begin',url:'https://github.com/nova',username},'',422)
const attach={action:'begin',attach:true,url:'https://dev.to/sample',username}
await request(attach,'',422)
const proof2=await request({...attach,token})
bio=proof2.proof
await request({action:'verify',requestId:proof2.requestId,token})
const page=await request(null,'?username=orbit')
assert.equal(page.rows.length,2)
assert.equal(page.profile.worth,133)
assert.equal(page.profile.rank,1)
assert.equal(page.profile.platforms.length,2)
assert.equal((await request(null,'?username=sample-github')).profile.username,'orbit')
assert.equal((await request(null,'?platform=GitHub')).rows[1].worth,112)
assert.equal((await request(null,'?platform=DEV%20Community')).rows[0].username,'orbit')
assert.equal(JSON.stringify(page).includes(token),false)
await request({...attach,token},'',422)
await request({...attach,token,url:'https://github.com/nova'},'',422)
console.log('Pass: migration, ranking, verification, replay, duplicate claims, account linking, old URLs and platform scores')

// Browser-derived rankings persist exactly two fields and reject private evidence.
const creatorOrigin='https://socialworth-cards.dotingferry32.chatgpt.site'
async function connected(body,status=200,origin=creatorOrigin){
 const init=body===null?{}:{method:'POST',headers:{'Origin':origin,'Content-Type':'application/json'},body:JSON.stringify(body)}
 const response=await app.fetch(new Request('https://example.com/api/connected-x',init),{DB},ctx)
 assert.equal(response.status,status)
 return response.json()
}
assert.deepEqual(db.prepare('PRAGMA table_info(connected_x_scores)').all().map(x=>x.name),['username','worth'])
await connected({username:'Fixture',worth:63.8,impressions:6700},400)
await connected({username:'Fixture',worth:300})
await connected({username:'TooHigh',worth:1000001},400)
await connected({username:'Fixture',worth:63.8},403,'https://unrelated.example')
await connected({username:'Fixture',worth:63.8})
await connected({username:'fixture',worth:64})
assert.deepEqual((await connected(null)).rows,[{username:'Fixture',worth:64}])
console.log('Connected X: only username and worth stored, validated origin and shape, case-insensitive score update.')
