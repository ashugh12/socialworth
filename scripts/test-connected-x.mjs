import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import fs from 'node:fs'
import {connectedX,parseAnalyticsText,connectedCard} from '../creator/connected-x.js'
import {rankMetric} from '../dist-creator/server/index.js'
const db=new DatabaseSync(':memory:')
db.exec(fs.readFileSync(new URL('../creator/0001_x_connections.sql',import.meta.url),'utf8'))
const DB={prepare(sql){return {bind(...args){const st=db.prepare(sql);return {first:()=>st.get(...args),run:()=>st.run(...args),all:()=>({results:st.all(...args)})}}}}}
const fixture=(impressions='6.6K',likes=89,replies=58,reposts=4,interactions=202)=>`Account overview\nLikes\n0\n8\nImpressions\n${impressions}\n6\n.\n6\nK\nEngagement rate\n3%\nEngagements\n${interactions}\nProfile visits\n35\nReplies\n${replies}\nLikes\n${likes}\nReposts\n${reposts}\nBookmarks\n16\nShares\n0\nFollowers\nVerified followers\n35\n3\n5\n/\n71\n7\n1`
const week=parseAnalyticsText(fixture(),7)
assert.equal(week.impressions,6600);assert.equal(week.audience,71);assert.equal(week.likes,89);assert.equal(week.engagementRate,3)
assert.equal(parseAnalyticsText('Account overview\nImpressions\n10',7),null)
assert.equal(connectedCard('Fixture',week,null,rankMetric).worth,63.35)
const origin='https://socialworth.test',env={DB,X_BROWSERBASE_API_KEY:'test-secret',X_BROWSERBASE_ENABLED:'true'}
let sessions=0,contexts=0,releases=0,deletes=0,range='7D'
class Socket extends EventTarget{
 accept(){}
 close(){}
 send(raw){const msg=JSON.parse(raw);let result={}
  if(msg.method==='Target.getTargets')result={targetInfos:[{type:'page',url:'about:blank',targetId:'page'}]}
  if(msg.method==='Target.attachToTarget')result={sessionId:'page-session'}
  if(msg.method==='Page.captureScreenshot')result={data:'a'.repeat(101)}
  if(msg.method==='Runtime.evaluate'){
   const e=msg.params.expression
   let v=true
   if(e==='location.href')v='https://x.com/i/account_analytics'
   else if(e.includes('const switcher='))v={handle:'Fixture',text:range==='3M'?fixture('18.8K',197,110,44,477):fixture()}
   else if(e.includes('node.click'))range=e.includes('"3M"')?'3M':'7D'
   result={result:{value:v}}
  }
  queueMicrotask(()=>this.dispatchEvent(new MessageEvent('message',{data:JSON.stringify({id:msg.id,result})})))
 }
}
const realFetch=globalThis.fetch
try{
 globalThis.fetch=async (input,options)=>{
  const url=new URL(input)
  if(url.hostname==='connect.browserbase.com')return {webSocket:new Socket()}
  assert.equal(options.headers['X-BB-API-Key'],'test-secret')
  if(url.pathname==='/v1/contexts'&&options.method==='POST')return Response.json({id:'context-'+(++contexts)})
  if(url.pathname==='/v1/sessions'&&options.method==='POST'){
   const body=JSON.parse(options.body);assert.equal(body.browserSettings.recordSession,false);assert.equal(body.browserSettings.logSession,false);assert.equal(body.browserSettings.context.id,'context-1');assert.equal(body.keepAlive,undefined);assert.equal(body.browserSettings.solveCaptchas,false)
   return Response.json({id:'session-'+(++sessions),connectUrl:'wss://connect.browserbase.com/secret'})
  }
  if(url.pathname.endsWith('/debug'))return Response.json({debuggerFullscreenUrl:'https://www.browserbase.com/live/session'})
  if(url.pathname.startsWith('/v1/sessions/')){releases++;return Response.json({})}
  if(url.pathname.startsWith('/v1/contexts/')){deletes++;return Response.json({})}
  throw Error('Unexpected provider request')
 }
 const request=(path,method='GET',cookie='',body={})=>new Request(origin+path,{method,headers:{Origin:origin,'Content-Type':'application/json',Cookie:cookie},...(method==='POST'?{body:JSON.stringify(body)}:{})})
 let r=await connectedX(request('/api/x/connected-status'),{DB},rankMetric);assert.deepEqual(await r.json(),{available:false,connected:false})
 r=await connectedX(request('/api/x/connect','POST','',{handle:'Fixture'}),env,rankMetric);assert.equal(r.status,200)
 const cookie=r.headers.get('Set-Cookie').split(';')[0];assert.ok(cookie.startsWith('__Host-socialworth-x='));assert.match(r.headers.get('Set-Cookie'),/HttpOnly; SameSite=Strict/)
 const events=(await r.text()).trim().split('\n').map(JSON.parse),result=events.find(e=>e.type==='result');assert.equal(result.account.worth,63.35);assert.equal(result.account.summary.quarter.impressions,18800);assert.equal(result.account.summary.screenCaptured,true);assert.equal(releases,1)
 assert.ok(!JSON.stringify(events).includes('test-secret'));assert.ok(!JSON.stringify(events).includes('connect.browserbase.com'))
 r=await connectedX(request('/api/x/connected-status','GET',cookie),env,rankMetric);assert.deepEqual(await r.json(),{available:true,connected:true,handle:'Fixture'})
 r=await connectedX(request('/api/x/connected-status'),env,rankMetric);assert.deepEqual(await r.json(),{available:true,connected:false,handle:null})
 r=await connectedX(request('/api/x/connect','POST',cookie,{handle:'Fixture'}),env,rankMetric);assert.equal((await r.text()).includes('"type":"result"'),true);assert.equal(contexts,1);assert.equal(sessions,2);assert.equal(releases,2)
 r=await connectedX(request('/api/x/disconnect','POST',cookie),env,rankMetric);assert.equal(r.status,200);assert.equal(deletes,1)
 r=await connectedX(request('/api/x/connected-status','GET',cookie),env,rankMetric);assert.equal((await r.json()).connected,false)
 console.log('Connected X fixture: analytics, market valuation, private cookie, hosted stream, context reuse, session release, and disconnect passed.')
}finally{globalThis.fetch=realFetch;db.close()}
