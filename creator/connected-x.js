// Browserbase's Live View is a provider-hosted sign-in surface. This worker
// never receives passwords, cookies, verification codes or session recordings.
const ANALYTICS = 'https://x.com/i/account_analytics'
const COOKIE = '__Host-socialworth-x'
const SESSION_SECONDS = 300
const MONTHLY_SECONDS = 3600
class ConnectionError extends Error {}
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))
const now = () => Date.now()
const headers = {'Cache-Control':'private, no-store','Content-Type':'application/json; charset=utf-8','Referrer-Policy':'no-referrer'}
const reply = (body, status=200, extra={}) => new Response(JSON.stringify(body),{status,headers:{...headers,...extra}})
const enabled = env => Boolean(env.X_BROWSERBASE_API_KEY && env.X_BROWSERBASE_ENABLED==='true' && env.DB)
const keyOf = async token => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('')
const cookieOf = (token,age=2592000) => `${COOKIE}=${token}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Strict`
const tokenOf = request => request.headers.get('Cookie')?.split(';').map(s=>s.trim()).find(s=>s.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)
const validToken = token => /^[a-f0-9]{64}$/.test(token||'')
function freshToken(){return Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('')}
function allowedProviderUrl(value, protocol){
 const url=new URL(value)
 if(url.protocol!==protocol||!(url.hostname==='browserbase.com'||url.hostname.endsWith('.browserbase.com'))||url.username||url.password||url.port)throw new ConnectionError('Unexpected hosted browser address.')
 return url
}
async function provider(env,path,method='GET',body){
 const response=await fetch('https://api.browserbase.com/v1/'+path,{method,headers:{'X-BB-API-Key':env.X_BROWSERBASE_API_KEY,'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(15000)})
 if(!response.ok){if(response.status===429||response.status===402)throw new ConnectionError('Hosted browser capacity is currently exhausted. Try again later.');throw new ConnectionError('Hosted browser is currently unavailable.')}
 return response.status===204?{}:response.json()
}
const resource = id => encodeURIComponent(id)
const release = (env,id) => provider(env,`sessions/${resource(id)}`,'POST',{status:'REQUEST_RELEASE'})
const dropContext = (env,id) => provider(env,`contexts/${resource(id)}`,'DELETE')

// Only the rendered analytics route is read. Values come from the first
// displayed number after each metric label, including X's abbreviated totals.
const metricLabels={impressions:'Impressions',engagementRate:'Engagement rate',interactions:'Engagements',profileVisits:'Profile visits',replies:'Replies',likes:'Likes',reposts:'Reposts',bookmarks:'Bookmarks',shares:'Shares'}
function numberLabel(value){
 const match=String(value||'').trim().match(/^([\d,]+(?:\.\d+)?)\s*([KMB%]?)$/i)
 if(!match)return null
 const n=Number(match[1].replaceAll(',',''))*({K:1000,M:1e6,B:1e9}[match[2].toUpperCase()]||1)
 return Number.isFinite(n)&&n>=0&&n<=1e12?n:null
}
export function parseAnalyticsText(text,days){
 const lines=String(text).split('\n').map(s=>s.trim()).filter(Boolean)
 const start=lines.indexOf('Impressions')
 if(start<0||!lines.includes('Account overview'))return null
 const metrics={}
 for(const [key,label] of Object.entries(metricLabels)){
  const i=lines.indexOf(label,start)
  metrics[key]=i<0?null:numberLabel(lines[i+1])
 }
 if(['impressions','likes','replies','reposts','interactions'].some(k=>metrics[k]===null))return null
 const follower=lines.indexOf('Verified followers',start),slash=lines.indexOf('/',follower+1)
 metrics.audience=follower>=0&&slash>follower&&slash-follower<12?numberLabel(lines[slash+1]):null
 metrics.verifiedFollowers=follower<0?null:numberLabel(lines[follower+1])
 return {...metrics,windowDays:days}
}
export function connectedCard(handle,week,quarter,valuation){
 if(!/^[a-z0-9_]{1,15}$/i.test(handle)||!week||week.windowDays!==7)throw new ConnectionError('Analytics could not be verified.')
 const shot={days:7,impressions:week.impressions,likes:week.likes,replies:week.replies,reposts:week.reposts}
 return {id:handle,n:'X',u:'https://x.com/'+handle,worth:valuation({n:'X',shot}),scope:'Connected X analytics',summary:{...week,quarter,coverage:'X account analytics · 7 days',source:'Connected X creator analytics',observed:now()},film:null}
}

// A single CDP connection stays open throughout the user's sign-in, which
// works without Browserbase's paid keepAlive feature. No network or storage
// inspection is performed. CDP addresses remain server-side.
async function connectBrowser(address){
 const url=allowedProviderUrl(address,'wss:');url.protocol='https:'
 const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),15000)
 let response
 try{response=await fetch(url,{headers:{Upgrade:'websocket'},redirect:'error',signal:timeout.signal})}finally{clearTimeout(timer)}
 const socket=response.webSocket
 if(!socket)throw new ConnectionError('Could not connect to the hosted browser.')
 socket.accept()
 let sequence=0,closed=false
 const pending=new Map()
 function end(){closed=true;for(const p of pending.values()){clearTimeout(p.timer);p.reject(new ConnectionError('Hosted browser disconnected.'))}pending.clear()}
 socket.addEventListener('close',end);socket.addEventListener('error',end)
 socket.addEventListener('message',event=>{
  if(typeof event.data!=='string')return
  let data;try{data=JSON.parse(event.data)}catch{return}
  const p=pending.get(data.id);if(!p)return
  pending.delete(data.id);clearTimeout(p.timer)
  if(data.error)p.reject(new ConnectionError('Hosted browser command failed.'));else p.resolve(data.result)
 })
 function send(method,params={},sessionId){
  if(closed)return Promise.reject(new ConnectionError('Hosted browser disconnected.'))
  return new Promise((resolve,reject)=>{
   const id=++sequence,timer=setTimeout(()=>{pending.delete(id);reject(new ConnectionError('Hosted browser did not respond.'))},12000)
   pending.set(id,{resolve,reject,timer})
   try{socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}))}catch{clearTimeout(timer);pending.delete(id);reject(new ConnectionError('Hosted browser disconnected.'))}
  })
 }
 return {send,close(){end();try{socket.close(1000,'Scan finished')}catch{}}}
}
const trustedX = url => {try{const u=new URL(url);return u.protocol==='https:'&&['x.com','twitter.com','analytics.x.com'].includes(u.hostname)}catch{return false}}
function analyticsPage(url){try{const u=new URL(url);return u.origin==='https://x.com'&&u.pathname==='/i/account_analytics'}catch{return false}}
async function attachPage(browser){
 const targets=(await browser.send('Target.getTargets')).targetInfos||[]
 const target=targets.find(t=>t.type==='page'&&t.url==='about:blank')||targets.find(t=>t.type==='page'&&trustedX(t.url))
 if(!target)throw new ConnectionError('Hosted browser page unavailable.')
 const {sessionId}=await browser.send('Target.attachToTarget',{targetId:target.targetId,flatten:true})
 const send=(method,params)=>browser.send(method,params,sessionId)
 const evaluate=async expression=>(await send('Runtime.evaluate',{expression,returnByValue:true})).result?.value
 return {send,evaluate,navigate:()=>send('Page.navigate',{url:ANALYTICS}),location:()=>evaluate('location.href')}
}
export const accountExpression=`(()=>{if(location.origin!=='https://x.com'||location.pathname!=='/i/account_analytics')return null;const switcher=document.querySelector('button[aria-label="Account menu"], [data-testid="SideNav_AccountSwitcher_Button"]');const profile=document.querySelector('[data-testid="AppTabBar_Profile_Link"]');const fromSwitcher=switcher?.getBoundingClientRect().width?switcher.innerText.match(/@([A-Za-z0-9_]{1,15})\\b/):null;const fromProfile=profile?.getAttribute('href')?.match(/^\\/([A-Za-z0-9_]{1,15})$/);return {handle:fromSwitcher?.[1]||fromProfile?.[1]||null,text:document.body.innerText.slice(0,20000)}})()`
async function selectRange(page,label){
 return page.evaluate(`(()=>{if(location.origin!=='https://x.com'||location.pathname!=='/i/account_analytics')return false;const node=[...document.querySelectorAll('button,[role="button"]')].find(e=>e.innerText.trim()===${JSON.stringify(label)}&&e.getBoundingClientRect().width>0);if(!node)return false;node.click();return true})()`)
}
async function readRange(page,label,days,handle,previous){
 if(!await selectRange(page,label))return null
 for(let attempt=0;attempt<5;attempt++){
  await sleep(2000)
  const selected=await page.evaluate(`(()=>{const range=[...document.querySelectorAll('button,[role="button"]')].find(e=>e.innerText.trim()===${JSON.stringify(label)}&&e.getBoundingClientRect().width>0);return !!range&&(range.getAttribute('aria-pressed')==='true'||range.getAttribute('aria-selected')==='true'||getComputedStyle(range).backgroundColor!=='rgba(0, 0, 0, 0)')})()`)
  if(!selected)continue
  const snap=await page.evaluate(accountExpression)
  if(snap?.handle?.toLowerCase()!==handle.toLowerCase())return null
  const metrics=parseAnalyticsText(snap.text,days)
  if(metrics&&(!previous||['impressions','interactions','likes','replies','reposts'].some(k=>metrics[k]!==previous[k])))return metrics
 }
 return null
}
async function scan(env,row,expected,emit,cancelled,valuation){
 let context=row.context_id,session,browser,finished=false,newContext=!context
 try{
  if(!context){context=(await provider(env,'contexts','POST',{})).id;if(!context)throw new ConnectionError('Could not create a private browser context.');await env.DB.prepare('UPDATE x_connections SET context_id=? WHERE owner=?').bind(context,row.owner).run()}
  if(cancelled())throw new ConnectionError('Connection cancelled.')
  session=await provider(env,'sessions','POST',{timeout:SESSION_SECONDS,browserSettings:{allowedDomains:['x.com','*.x.com','twitter.com','*.twitter.com','twimg.com','*.twimg.com'],context:{id:context,persist:true},recordSession:false,logSession:false,solveCaptchas:false,advancedStealth:false,viewport:{width:1280,height:900}}})
  browser=await connectBrowser(session.connectUrl)
  const page=await attachPage(browser)
  await page.navigate()
  const debug=await provider(env,`sessions/${resource(session.id)}/debug?expiresIn=${SESSION_SECONDS}`)
  const live=allowedProviderUrl(debug.debuggerFullscreenUrl,'https:')
  emit({type:'live',url:live.href})
  const expires=now()+(SESSION_SECONDS-30)*1000
  let matched=null,redirected=false
  while(now()<expires&&!cancelled()){
   const url=await page.location()
   if(analyticsPage(url)){
    const snap=await page.evaluate(accountExpression)
    if(snap?.handle&&parseAnalyticsText(snap.text,7)){matched=snap.handle;break}
   }else if(!redirected&&trustedX(url)&&new URL(url).pathname==='/home'){
    redirected=true;await page.navigate()
   }
   await sleep(2500)
  }
  if(cancelled())throw new ConnectionError('Connection cancelled.')
  if(!matched)throw new ConnectionError('X analytics was unavailable or sign-in was incomplete. Try again when X analytics is accessible.')
  if((expected&&expected.toLowerCase()!==matched.toLowerCase())||(row.handle&&row.handle.toLowerCase()!==matched.toLowerCase()))throw new ConnectionError('This X account does not match the profile being connected. Disconnect and connect the correct account.')
  emit({type:'scanning',handle:matched})
  const week=await readRange(page,'7D',7,matched)
  if(!week)throw new ConnectionError('The seven-day analytics could not be verified.')
  // Scroll the visible analytics cards into view and capture no login screens.
  await page.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:950,y:700,deltaX:0,deltaY:650})
  await sleep(500)
  await page.send('Input.dispatchMouseEvent',{type:'mouseWheel',x:950,y:700,deltaX:0,deltaY:-1200})
  const quarter=await readRange(page,'3M',90,matched,week).catch(()=>null)
  if(quarter)await selectRange(page,'7D').catch(()=>false)
  const account=connectedCard(matched,week,quarter,valuation)
  // Screen evidence is captured only after identity and analytics are established.
  // Retain the observation flag, never the image or a private login recording.
  try{const frame=await page.send('Page.captureScreenshot',{format:'jpeg',quality:55,captureBeyondViewport:false});account.summary.screenCaptured=typeof frame?.data==='string'&&frame.data.length>100}catch{account.summary.screenCaptured=false}
  await env.DB.prepare('UPDATE x_connections SET handle=?,updated=? WHERE owner=?').bind(matched,now(),row.owner).run()
  finished=true
  return account
 }finally{
  if(session?.id)await release(env,session.id).catch(()=>{})
  browser?.close()
  if(!finished&&newContext&&context){try{await dropContext(env,context);await env.DB.prepare('UPDATE x_connections SET context_id=NULL WHERE owner=?').bind(row.owner).run()}catch{}}
  await env.DB.prepare('UPDATE x_connections SET busy_until=0 WHERE owner=?').bind(row.owner).run()
 }
}
async function expiredContexts(env){
 const cutoff=now()-30*86400000
 const rows=await env.DB.prepare('SELECT owner FROM x_connections WHERE updated<? AND busy_until<? LIMIT 5').bind(cutoff,now()).all()
 for(const candidate of rows.results||[]){
  const row=await env.DB.prepare('UPDATE x_connections SET busy_until=? WHERE owner=? AND updated<? AND busy_until<? RETURNING owner,context_id').bind(now()+60000,candidate.owner,cutoff,now()).first()
  if(!row)continue
  try{if(row.context_id)await dropContext(env,row.context_id);await env.DB.prepare('DELETE FROM x_connections WHERE owner=?').bind(row.owner).run()}catch{await env.DB.prepare('UPDATE x_connections SET busy_until=0 WHERE owner=?').bind(row.owner).run()}
 }
}
export async function connectedX(request,env,valuation){
 const url=new URL(request.url),path=url.pathname
 let token=tokenOf(request),owner=validToken(token)?await keyOf(token):null
 if(path==='/api/x/connected-status'&&request.method==='GET'){
  if(!enabled(env))return reply({available:false,connected:false})
  const row=owner?await env.DB.prepare('SELECT handle FROM x_connections WHERE owner=?').bind(owner).first():null
  return reply({available:true,connected:Boolean(row?.handle),handle:row?.handle||null})
 }
 if(request.method!=='POST'||request.headers.get('Origin')!==url.origin||!request.headers.get('Content-Type')?.startsWith('application/json'))return reply({error:'Use the Socialworth connection form.'},403)
 if(!enabled(env))return reply({error:'Hosted X connection is awaiting browser provider setup.'},503)
 if(path==='/api/x/disconnect'){
  if(!owner)return reply({ok:true})
  const row=await env.DB.prepare('UPDATE x_connections SET busy_until=? WHERE owner=? AND busy_until<? RETURNING context_id').bind(now()+60000,owner,now()).first()
  if(!row){const exists=await env.DB.prepare('SELECT 1 AS active FROM x_connections WHERE owner=?').bind(owner).first();if(exists)return reply({error:'Wait for the active scan to finish before disconnecting.'},409);return reply({ok:true},200,{'Set-Cookie':cookieOf('',0)})}
  try{if(row.context_id)await dropContext(env,row.context_id);await env.DB.prepare('DELETE FROM x_connections WHERE owner=?').bind(owner).run()}catch{await env.DB.prepare('UPDATE x_connections SET busy_until=0 WHERE owner=?').bind(owner).run();return reply({error:'Could not disconnect. Try again.'},503)}
  return reply({ok:true},200,{'Set-Cookie':cookieOf('',0)})
 }
 if(path!=='/api/x/connect')return reply({},404)
 if(Number(request.headers.get('content-length'))>2048)return reply({error:'Invalid request.'},413)
 const body=await request.json(),expected=body.handle||null
 if(expected&&!/^[a-z0-9_]{1,15}$/i.test(expected))return reply({error:'Invalid X handle.'},400)
 if(!owner){token=freshToken();owner=await keyOf(token)}
 await expiredContexts(env)
 const started=now(),lock=started+(SESSION_SECONDS+60)*1000
 const row=await env.DB.prepare('INSERT INTO x_connections(owner,context_id,handle,updated,busy_until) VALUES(?,NULL,NULL,?,?) ON CONFLICT(owner) DO UPDATE SET busy_until=excluded.busy_until,updated=excluded.updated WHERE x_connections.busy_until<? RETURNING *').bind(owner,started,lock,started).first()
 if(!row)return reply({error:'A scan is already running in this browser.'},409)
 const month=new Date().toISOString().slice(0,7)
 const budget=await env.DB.prepare('INSERT INTO x_browser_budget(month,seconds) VALUES(?,?) ON CONFLICT(month) DO UPDATE SET seconds=seconds+excluded.seconds WHERE seconds+excluded.seconds<=? RETURNING seconds').bind(month,SESSION_SECONDS,MONTHLY_SECONDS).first()
 if(!budget){await env.DB.prepare('UPDATE x_connections SET busy_until=0 WHERE owner=?').bind(owner).run();return reply({error:'The free hosted browser quota is used up for this month.'},429)}
 let cancelled=false
 const encoder=new TextEncoder()
 const stream=new ReadableStream({start(controller){
  const emit=message=>{if(!cancelled){try{controller.enqueue(encoder.encode(JSON.stringify(message)+'\n'))}catch{cancelled=true}}}
  emit({type:'starting'})
  scan(env,row,expected,emit,()=>cancelled,valuation).then(account=>emit({type:'result',account})).catch(error=>emit({type:'error',message:error instanceof ConnectionError?error.message:'The hosted X connection could not finish. Please try again.'})).finally(()=>{if(!cancelled){try{controller.close()}catch{}}})
 },cancel(){cancelled=true}})
 return new Response(stream,{headers:{...headers,'Content-Type':'application/x-ndjson; charset=utf-8','Set-Cookie':cookieOf(token),'X-Content-Type-Options':'nosniff'}})
}
