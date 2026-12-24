const DAY=86400000, RETRY=6*3600000
const supported=['X','GitHub','GitLab','Bluesky','Mastodon','DEV Community','LinkedIn','YouTube','Threads','Reddit','Instagram','TikTok']
function publicProfile(raw){
 let u
 try{u=new URL(String(raw))}catch{throw Error('Enter a valid public profile URL.')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||String(raw).length>250)throw Error('Use a public HTTPS profile URL.')
 const host=u.hostname.toLowerCase().replace(/^www\./,''),parts=u.pathname.split('/').filter(Boolean)
 if(parts.some(x=>!/^@?[a-zA-Z0-9_.-]+$/.test(x)))throw Error('Use a profile URL, without extra parameters.')
 let n,id=parts.at(-1)?.replace(/^@/,'').toLowerCase(),pathname
 const simple=Object.assign(Object.create(null),{'github.com':'GitHub','gitlab.com':'GitLab','dev.to':'DEV Community','x.com':'X','twitter.com':'X','mastodon.social':'Mastodon','threads.com':'Threads','threads.net':'Threads','instagram.com':'Instagram','tiktok.com':'TikTok'})
 if(simple[host]&&parts.length===1&&id&&/^[a-zA-Z0-9_.-]{1,100}$/.test(id)){
  n=simple[host]
  if(n==='X'&&!/^[a-z0-9_]{1,15}$/.test(id))throw Error('Invalid X handle.')
  pathname=(['Mastodon','Threads','TikTok'].includes(n)?'/@':'/')+id
 }else if(host==='bsky.app'&&parts.length===2&&parts[0]==='profile'&&id){n='Bluesky';pathname='/profile/'+id}
 else if(host==='linkedin.com'&&parts.length===2&&['in','company'].includes(parts[0])&&id){n='LinkedIn';pathname='/'+parts[0]+'/'+id}
 else if(host==='youtube.com'&&parts.length===1&&parts[0].startsWith('@')&&id){n='YouTube';pathname='/@'+id}
 else if(host==='youtube.com'&&parts.length===2&&['channel','c','user'].includes(parts[0])&&id){n='YouTube';id=parts[1];pathname='/'+parts[0]+'/'+id}
 else if(host==='reddit.com'&&parts.length===2&&['u','user'].includes(parts[0])&&id){n='Reddit';pathname='/user/'+id}
 if(!n||!supported.includes(n)||!id||/^(login|signup|account|settings|search|home|explore|feed|notifications|messages)$/.test(id))throw Error('Use a supported public profile link.')
 const domain=n==='X'?'x.com':n==='Threads'?'threads.com':host
 return {n,id,u:'https://'+domain+pathname,key:domain+pathname.toLowerCase(),live:['GitHub','GitLab','Bluesky','Mastodon','DEV Community'].includes(n)}
}
function rankMetric(x){
 const estimate=quote(x)
 if(!Number.isFinite(estimate.raw)||estimate.raw<0)throw Error('Insufficient measurable public activity.')
 return Math.round(estimate.raw*100)/100
}
function estimatePublicX(sample){
 if(!sample||![sample.views,sample.likes,sample.replies,sample.reposts].every(v=>Number.isFinite(v)&&v>=0))return null
 const impressions=sample.views,interactions=sample.likes+sample.replies+sample.reposts
 const rate=impressions>0?interactions/impressions:0
 const monthly=impressions*30/7
 return Math.round((monthly/1000*8.04*(1+Math.min(.5,rate))*2.76+Number.EPSILON)*100)/100
}
async function measure(profile){
 let info,scope
 if(profile.live){
  info=await readProfile(profile)
  scope='Public API'
 }else{
  const page=await readPublicSocial(profile)
  if(page.blocked||(!page.xRows?.length && !(page.audience>0)))throw Error(profile.n+' did not expose recent public performance metrics. Try another profile.')
  info={...profile,a:page.audience,checked:new Date().toISOString(),e:0,xRows:page.xRows,scan:page.scan,reachOnly:true}
  scope=page.xRows?.length?'Visible activity':'Audience only'
 }
 const sample=xSample(info)
 const summary={audience:info.a??null,posts:sample?.posts??info.metrics?.posts??null,interactions:sample?.hasActions?sample.events:info.events??null,views:sample?.views??null,repositoryStars:info.track?.stars??null}
 const worth=profile.n==='X'?estimatePublicX(sample):rankMetric(info)
 if(!Number.isFinite(worth))throw Error('Insufficient measurable public activity.')
 return {worth,scope,summary}
}
function json(value,status=200){
 return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'}})
}
async function usernameFor(env,p){
 const existing=await env.DB.prepare('SELECT username FROM ranked_profiles WHERE profile_key=?').bind(p.key).first()
 if(existing?.username)return existing.username
 const base=(p.id.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,46)||'creator')+'-'+p.n.toLowerCase().replace(/[^a-z0-9]+/g,'')
 const taken=await env.DB.prepare('SELECT profile_key FROM ranked_profiles WHERE username=?').bind(base).first()
 if(!taken||taken.profile_key===p.key)return base
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p.key)))).map(x=>x.toString(16).padStart(2,'0')).join('').slice(0,12)
 return base+'-'+hash
}
async function saveMeasurement(env,p,data){
 const now=Date.now(),username=await usernameFor(env,p)
 await env.DB.prepare(`INSERT INTO ranked_profiles(profile_key,url,platform,handle,worth,previous_worth,scope,metrics_json,checked_at,next_at,status,username) VALUES(?,?,?,?,?,NULL,?,?,?,?, 'fresh',?) ON CONFLICT(profile_key) DO UPDATE SET previous_worth=ranked_profiles.worth,worth=excluded.worth,scope=excluded.scope,metrics_json=excluded.metrics_json,checked_at=excluded.checked_at,next_at=excluded.next_at,status='fresh',username=COALESCE(ranked_profiles.username,excluded.username)`).bind(p.key,p.u,p.n,p.id,data.worth,data.scope,JSON.stringify(data.summary),now,now+DAY,username).run()
}
async function refreshDue(env){
 const now=Date.now(),res=await env.DB.prepare('SELECT profile_key,url FROM ranked_profiles WHERE next_at<=? ORDER BY next_at LIMIT 3').bind(now).all()
 let refreshed=0,failed=0
 for(const row of res.results||[]){
  // Claim work once, making concurrent public reads and scheduled refreshes harmless.
  const claim=await env.DB.prepare('UPDATE ranked_profiles SET next_at=? WHERE profile_key=? AND next_at<=?').bind(now+RETRY,row.profile_key,now).run()
  if(!claim.meta?.changes)continue
  try{const profile=publicProfile(row.url);await saveMeasurement(env,profile,await measure(profile));refreshed++}
  catch{await env.DB.prepare("UPDATE ranked_profiles SET status='stale' WHERE profile_key=?").bind(row.profile_key).run();failed++}
 }
 const pending=await env.DB.prepare('SELECT COUNT(*) AS n FROM ranked_profiles WHERE next_at<=?').bind(Date.now()).first()
 return {refreshed,failed,pending:Number(pending?.n||0)}
}

// A URL keeps its original alias after it joins a verified creator.
const accountFields = `a.url,a.handle,a.platform,a.username,a.verified,a.scope,a.status,
 a.worth,a.checked_at AS checkedAt,a.platform_rank AS platformRank,
 g.global_rank AS globalRank,g.total AS globalWorth,g.accounts`
const scored = ' FROM account_scores a JOIN global_scores g ON g.person=a.person '

async function listRankings(env, platform) {
 const global = !platform
 const fields = global
   ? `g.global_rank AS rank,g.total AS worth,g.username,g.accounts,g.verified,
      CASE WHEN g.stale THEN 'stale' ELSE 'fresh' END AS status,
      a.platform,a.url,a.handle,a.scope,a.platform_rank AS platformRank`
   : accountFields+',a.platform_rank AS rank'
 const query = global
   ? 'SELECT '+fields+' FROM (SELECT *, ROW_NUMBER() OVER(PARTITION BY person ORDER BY worth DESC,profile_key) AS lead FROM account_scores) a JOIN global_scores g ON g.person=a.person WHERE a.lead=1'
   : 'SELECT '+fields+scored+'WHERE a.platform=?'
 const statement=env.DB.prepare(query+' ORDER BY rank LIMIT 200')
 const rows=await (global?statement:statement.bind(platform)).all()
 return rows.results || []
}

async function person(env, name) {
 const rows=await env.DB.prepare('SELECT '+accountFields+`,
    a.profile_key=a.person AS primaryAccount,a.metrics_json AS metrics`+scored+`
    WHERE a.person=(SELECT person FROM account_scores WHERE username=? OR alias=? LIMIT 1)
    ORDER BY a.worth DESC,a.profile_key`).bind(name,name).all()
 const accounts=rows.results||[]
 if(!accounts.length)return null
 for(const account of accounts)account.metrics=JSON.parse(account.metrics)
 const first=accounts[0]
 return {...first,rank:first.globalRank,worth:first.globalWorth,platforms:accounts}
}

async function submit(env,p) {
 const previous=await env.DB.prepare('SELECT checked_at FROM ranked_profiles WHERE profile_key=?').bind(p.key).first()
 if(!previous||Date.now()-previous.checked_at>=3600000){
   await saveMeasurement(env,p,await measure(p))
 }
 return env.DB.prepare('SELECT '+accountFields+',g.global_rank AS rank'+scored+'WHERE a.profile_key=?').bind(p.key).first()
}

// Only inspect owner-controlled profile fields, never posts, replies or the entire page.
async function publicBio(p) {
 const id=encodeURIComponent(p.id)
 switch(p.n){
  case 'GitHub':return (await get('https://api.github.com/users/'+id)).bio
  case 'Bluesky':return (await get('https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor='+id)).description
  case 'DEV Community':return (await get('https://dev.to/api/users/by_username?url='+id)).summary
  case 'Mastodon':return publicDocument((await get('https://mastodon.social/api/v1/accounts/lookup?acct='+id)).note||'').textContent
  case 'GitLab':{
   const user=(await get('https://gitlab.com/api/v4/users?username='+id)).find(u=>u.username.toLowerCase()===p.id)
   if(!user)return null
   return (await get('https://gitlab.com/api/v4/users/'+user.id)).bio
  }
 }
 const res=await fetch('https://r.jina.ai/'+p.u,{headers:{'X-Respond-With':'html','Cache-Control':'no-cache'},signal:AbortSignal.timeout(20000)})
 if(!res.ok)throw Error('The public bio is unavailable. Retry when the profile is visible.')
 const doc=publicDocument(await res.text())
 if(p.n==='X'){
  const name=doc.querySelector('[data-testid="UserName"]')?.textContent||''
  if(!(name.toLowerCase().match(/@[a-z0-9_]+/g)||[]).includes('@'+p.id))return null
  return doc.querySelector('[data-testid="UserDescription"]')?.textContent
 }
 const selectors={
   LinkedIn:'#about .show-more-less-text__text--less, .top-card-layout__headline',
   Reddit:'[data-testid="profile-description"]',
   Threads:'header [dir="auto"]',
   Instagram:'header section h1',
   TikTok:'[data-e2e="user-bio"]',
   YouTube:'yt-description-preview-view-model'
 }
 const selector=selectors[p.n]
 if(!selector)return null
 return [...doc.querySelectorAll(selector)].filter(el=>!el.closest('article')).map(el=>el.textContent).join(' ')
}

async function managerHash(token){
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))
 return Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
}

async function beginClaim(env,body){
 const p=publicProfile(body.url)
 const account=await env.DB.prepare('SELECT owner_key,claimed_name FROM ranked_profiles WHERE profile_key=?').bind(p.key).first()
 if(!account&&!body.attach)throw Error('Join the leaderboard with this link first.')
 const target=String(body.username||'').trim().toLowerCase().replace(/^@/,'')
 if(!/^[a-z0-9_]{3,24}$/.test(target))throw Error('Use 3–24 letters, numbers or underscores.')
 let owner=p.key
 const taken=await env.DB.prepare('SELECT profile_key,manager_hash FROM ranked_profiles WHERE claimed_name=?').bind(target).first()
 if(body.attach){
  if(!taken || !body.token || taken.manager_hash!==await managerHash(body.token))throw Error('Verify your primary account again on this device.')
  if(account?.owner_key)throw Error('This account already belongs to a profile.')
  owner=taken.profile_key
  const prior=await env.DB.prepare('SELECT 1 FROM ranked_profiles WHERE owner_key=? AND platform=?').bind(owner,p.n).first()
  if(prior)throw Error('You already have a '+p.n+' account linked.')
 }else{
  if(account.owner_key && account.owner_key!==p.key)throw Error('Verify the primary account to manage this profile.')
  if(account.claimed_name && target!==account.claimed_name)throw Error('Use the existing username to restore access.')
  if(taken && taken.profile_key!==p.key)throw Error('That username is taken. Try another.')
 }
 const requestId=crypto.randomUUID()
 const proof='sw-'+crypto.randomUUID().replaceAll('-','').slice(0,16)
 const now=Date.now()
 await env.DB.batch([
  env.DB.prepare('DELETE FROM claim_requests WHERE expires<=?').bind(now),
  env.DB.prepare('INSERT INTO claim_requests VALUES(?,?,?,?,?,?,?)').bind(requestId,p.u,p.key,owner,target,proof,now+1800000)
 ])
 return {requestId,proof,platform:p.n,handle:p.id}
}

async function verifyClaim(env,body){
 const request=await env.DB.prepare(`SELECT * FROM claim_requests WHERE request_id=? AND expires>?`).bind(body.requestId,Date.now()).first()
 if(!request)throw Error('Code expired. Start a new claim.')
 const bio=await publicBio(publicProfile(request.url))
 if(!bio?.includes(request.proof))throw Error('Code not visible yet. Check your public bio and try again in a minute.')
 const {owner_key:owner,profile_key:key,wanted_name:name}=request
 const primary=key===owner
 if(!primary){
  const exists=await env.DB.prepare('SELECT 1 FROM ranked_profiles WHERE profile_key=?').bind(key).first()
  if(!exists)await submit(env,publicProfile(request.url))
 }
 const token=primary?crypto.randomUUID():body.token
 if(!token)throw Error('Verify the primary account first.')
 const hash=await managerHash(token)
 // Check ownership and challenge expiry again at write time. Only one competing claim may succeed.
 const guard=' AND EXISTS(SELECT 1 FROM claim_requests WHERE request_id=? AND expires>?)'
 const statement=primary
  ? env.DB.prepare(`UPDATE ranked_profiles SET owner_key=profile_key,claimed_name=?,manager_hash=?
     WHERE profile_key=? AND (owner_key IS NULL OR (owner_key=profile_key AND claimed_name=?))`+guard)
     .bind(name,hash,key,name,body.requestId,Date.now())
  : env.DB.prepare(`UPDATE ranked_profiles SET owner_key=? WHERE profile_key=? AND owner_key IS NULL
     AND EXISTS(SELECT 1 FROM ranked_profiles WHERE profile_key=? AND manager_hash=? AND claimed_name=?)`+guard)
     .bind(owner,key,owner,hash,name,body.requestId,Date.now())
 let result
 try{
  const writes=await env.DB.batch([statement,env.DB.prepare('DELETE FROM claim_requests WHERE request_id=?').bind(body.requestId)])
  result=writes[0]
 }catch{throw Error('Username or platform already linked. Start a new claim.')}
 if(!result.meta.changes)throw Error('This claim is no longer active. Start again.')
 return {username:name,token:primary?token:undefined}
}

// Private browser captures supply exactly these two creator-reported fields.
// The score is not verified ownership or an independently measured X profile.
const creatorOrigins=new Set(['https://socialworth-cards.dotingferry32.chatgpt.site','https://socialworth-six.vercel.app'])
async function connectedXLeaderboard(request,env){
 const origin=request.headers.get('Origin'),same=new URL(request.url).origin
 const headers={'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store','Vary':'Origin'}
 if(creatorOrigins.has(origin))headers['Access-Control-Allow-Origin']=origin
 const respond=(body,status=200)=>new Response(JSON.stringify(body),{status,headers})
 if(request.method==='OPTIONS'){
  if(!creatorOrigins.has(origin))return respond({error:'Origin not allowed'},403)
  return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}})
 }
 if(request.method==='GET'){
  const data=await env.DB.prepare('SELECT username,worth FROM connected_x_scores ORDER BY worth DESC,username COLLATE NOCASE ASC LIMIT 200').all()
  return respond({rows:data.results||[]})
 }
 if(request.method!=='POST')return respond({error:'Method not allowed'},405)
 if(!creatorOrigins.has(origin)&&origin!==same)return respond({error:'Submit from Socialworth.'},403)
 if(!request.headers.get('Content-Type')?.startsWith('application/json')||Number(request.headers.get('Content-Length'))>256)return respond({error:'Invalid score'},400)
 let body;try{const input=await request.text();if(input.length>256)throw Error();body=JSON.parse(input)}catch{return respond({error:'Invalid score'},400)}
 if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).sort().join(',')!=='username,worth'||typeof body.username!=='string'||!(/^[a-z0-9_]{1,15}$/i.test(body.username))||typeof body.worth!=='number'||!Number.isFinite(body.worth)||body.worth<0||body.worth>1e6)return respond({error:'Only a valid X username and estimated worth are accepted.'},400)
 const worth=Math.round(body.worth*100)/100
 await env.DB.prepare('INSERT INTO connected_x_scores(username,worth) VALUES(?,?) ON CONFLICT(username) DO UPDATE SET worth=excluded.worth').bind(body.username,worth).run()
 return respond({username:body.username,worth})
}

async function leaderboard(request,env,ctx){
 const url=new URL(request.url)
 if(request.method==='GET'){
  const platform=url.searchParams.get('platform')||''
  if(platform&&!supported.includes(platform))return json({error:'Unknown platform.'},400)
  const refresh=url.searchParams.get('refresh')==='1'?await refreshDue(env):null
  if(!refresh)ctx.waitUntil(refreshDue(env).catch(()=>{}))
  const name=url.searchParams.get('username')?.toLowerCase()
  const profile=name&&/^[a-z0-9_-]{2,100}$/.test(name)?await person(env,name):null
  return json({rows:await listRankings(env,platform),profile,refresh,platforms:supported})
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405)
 const origin=request.headers.get('Origin')
 if(origin!==url.origin)return json({error:'Submit from Socialworth.'},403)
 if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json({error:'Submit a profile URL.'},415)
 const input=await request.text()
 if(input.length>1500)return json({error:'Request too long.'},400)
 let body
 try{body=JSON.parse(input)}catch{return json({error:'Invalid request.'},400)}
 try{
  if(body.action==='begin')return json(await beginClaim(env,body))
  if(body.action==='verify')return json(await verifyClaim(env,body))
  return json(await submit(env,publicProfile(body.url)))
 }catch(error){
  const message=error.message||''
  return json({error:/D1|SQL|database|undefined|JSON|<html/i.test(message)?'Could not read this profile. Please retry.':message},422)
 }
}

export {publicProfile,measure,rankMetric}
export default {
 async fetch(request,env,ctx){
  if(new URL(request.url).pathname==='/api/connected-x'){
   try{return await connectedXLeaderboard(request,env)}catch{return json({error:'Connected X rankings unavailable'},503)}
  }
  if(new URL(request.url).pathname==='/api/leaderboard'){
   try{return await leaderboard(request,env,ctx)}
   catch{return json({error:'Leaderboard temporarily unavailable.'},503)}
  }
  return env.ASSETS.fetch(request)
 }
}
