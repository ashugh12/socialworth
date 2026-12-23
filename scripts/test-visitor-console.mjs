import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {sessionToken,validSession,handleVisitors,makeAccessKey,presenceBuckets,countPresence} from './visitor-console.mjs'
process.env.VISITOR_CONSOLE_SECRET='test-only-secret'
const now=Date.now(),token=sessionToken(now)
assert(validSession(token,now))
assert(!validSession(token+'x',now))
assert(!validSession(token,now+31*86400000))
async function request(path,method='GET',headers={},data=''){
 const req=Readable.from(data?[data]:[])
 req.method=method;req.headers={host:'socialworth.test',...headers}
 const res={headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},end(v){this.body=v}}
 await handleVisitors(req,res,path);return res
}
assert.equal((await request('/api/visitor-stats')).statusCode,401)
assert.equal((await request('/api/visitor-stats','GET',{cookie:'sw_owner='+token+'x'})).statusCode,401)
assert.equal((await request('/api/visitor-access','POST',{origin:'https://evil.test'},'{}')).statusCode,403)
const headers={origin:'https://socialworth.test','content-type':'application/json'}
assert.equal((await request('/api/visitor-access','POST',headers,JSON.stringify({access:'wrong'}))).statusCode,401)
const login=await request('/api/visitor-access','POST',headers,JSON.stringify({access:makeAccessKey(process.env.VISITOR_CONSOLE_SECRET)}))
assert.equal(login.statusCode,200)
assert.match(login.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict/)
const page=await request('/visitor-console','GET',{cookie:'sw_owner='+token})
assert.match(page.body,/Unique visitors/)
const personal=await request('/my-analytics','GET',{cookie:'sw_owner='+token})
assert.match(personal.body,/My analytics/)
assert.match(personal.body,/Last 7 days/)
assert.match(login.headers['Set-Cookie'],/Max-Age=2592000/)
assert.match((await request('/my-analytics')).body,/private access link/)
assert.equal((await request('/api/pulse','POST',{origin:'https://evil.test'})).statusCode,403)
assert.equal((await request('/api/presence','POST',{origin:'https://evil.test'})).statusCode,403)
const buckets=presenceBuckets(120000)
assert.deepEqual(buckets,['presence/2/','presence/1/'])
const id='a'.repeat(64),other='b'.repeat(64)
assert.equal(countPresence([{blobs:[{pathname:buckets[0]+id+'.json'},{pathname:buckets[1]+id+'.json'},{pathname:buckets[1]+other+'.json'},{pathname:'invalid'}]}]),2)
console.log('Visitor console authorization and session tests passed')
