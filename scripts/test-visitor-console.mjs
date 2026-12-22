import assert from 'node:assert/strict'
import {Readable} from 'node:stream'
import {sessionToken,validSession,handleVisitors} from './visitor-console.mjs'
process.env.VISITOR_CONSOLE_SECRET='test-only-secret'
const now=Date.now(),token=sessionToken(now)
assert(validSession(token,now))
assert(!validSession(token+'x',now))
assert(!validSession(token,now+13*3600000))
async function request(path,method='GET',headers={},data=''){
 const req=Readable.from(data?[data]:[])
 req.method=method;req.headers={host:'socialworth.test',...headers}
 const res={headers:{},statusCode:200,setHeader(k,v){this.headers[k]=v},end(v){this.body=v}}
 await handleVisitors(req,res,path);return res
}
assert.equal((await request('/api/visitor-stats')).statusCode,401)
assert.equal((await request('/api/visitor-stats','GET',{cookie:'sw_owner='+token+'x'})).statusCode,401)
assert.equal((await request('/api/visitor-login','POST',{origin:'https://evil.test'},'password=test-only-secret')).statusCode,403)
assert.equal((await request('/api/visitor-login','POST',{origin:'https://socialworth.test'},'password=wrong')).statusCode,401)
const login=await request('/api/visitor-login','POST',{origin:'https://socialworth.test'},'password=test-only-secret')
assert.equal(login.statusCode,303)
assert.match(login.headers['Set-Cookie'],/HttpOnly; Secure; SameSite=Strict/)
const page=await request('/visitor-console','GET',{cookie:'sw_owner='+token})
assert.match(page.body,/Unique visitors/)
const personal=await request('/my-analytics','GET',{cookie:'sw_owner='+token})
assert.match(personal.body,/My analytics/)
assert.match(personal.body,/Last 7 days/)
assert.equal(login.headers.Location,'/my-analytics')
assert.match((await request('/my-analytics')).body,/Sign in/)
assert.equal((await request('/api/pulse','POST',{origin:'https://evil.test'})).statusCode,403)
console.log('Visitor console authorization and session tests passed')
