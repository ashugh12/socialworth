const DAY=86400000, RETRY=6*3600000
const supported=['X','GitHub','GitLab','Bluesky','Mastodon','DEV Community','LinkedIn','YouTube','Threads','Reddit','Instagram','TikTok']
function publicProfile(raw){
 let u
 try{u=new URL(String(raw))}catch{throw Error('Enter a valid public profile URL.')}
 if(u.protocol!=='https:'||u.username||u.password||u.port||String(raw).length>250)throw Error('Use a public HTTPS profile URL.')
 const host=u.hostname.toLowerCase().replace(/^www\./,''),parts=u.pathname.split('/').filter(Boolean)
 if(parts.some(x=>!/^@?[a-zA-Z0-9_.-]+$/.test(x)))throw Error('Use a profile URL, without extra parameters.')
 let n,id=parts.at(-1)?.replace(/^@/,'').toLowerCase(),pathname
 const simple={'github.com':'GitHub','gitlab.com':'GitLab','dev.to':'DEV Community','x.com':'X','twitter.com':'X','mastodon.social':'Mastodon','threads.com':'Threads','threads.net':'Threads','instagram.com':'Instagram','tiktok.com':'TikTok'}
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
async function measure(profile){
 let info,scope
 if(profile.live){
  info=await readProfile(profile)
  scope='Public API'
 }else{
  const page=await readPublicSocial(profile)
  if(page.blocked||!page.xRows?.length)throw Error(profile.n+' did not expose recent public performance metrics. Try another profile.')
  info={...profile,a:page.audience,checked:new Date().toISOString(),e:0,xRows:page.xRows,scan:page.scan,reachOnly:true}
  scope='Partial public activity'
 }
 const sample=xSample(info)
 const summary={audience:info.a??null,posts:sample?.posts??info.metrics?.posts??null,interactions:sample?.hasActions?sample.events:info.events??null,views:sample?.views??null,repositoryStars:info.track?.stars??null}
 return {worth:rankMetric(info),scope,summary}
}
function json(value,status=200){
 return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'}})
}
async function getRank(env,key){
 const entry=await env.DB.prepare('SELECT worth FROM ranked_profiles WHERE profile_key=?').bind(key).first()
 if(!entry)return null
 const row=await env.DB.prepare('SELECT COUNT(*)+1 AS rank FROM ranked_profiles WHERE worth>? OR (worth=? AND profile_key<?)').bind(entry.worth,entry.worth,key).first()
 return Number(row?.rank||1)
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
async function entryUsername(env,key){
 const row=await env.DB.prepare('SELECT username FROM ranked_profiles WHERE profile_key=?').bind(key).first()
 return row?.username||null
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
async function listRankings(env){
 const rows=await env.DB.prepare('SELECT ROW_NUMBER() OVER(ORDER BY worth DESC,profile_key ASC) AS rank,url,platform,handle,username,worth,previous_worth AS previousWorth,scope,checked_at AS checkedAt,status FROM ranked_profiles ORDER BY worth DESC,profile_key ASC LIMIT 200').all()
 return rows.results||[]
}
async function leaderboard(request,env,ctx){
 const url=new URL(request.url)
 if(request.method==='GET'){
  // A cache-refresh request is idempotent and only measures already-submitted public profiles.
  // It never accepts a client-provided score or arbitrary update to an entry.
  const refresh=url.searchParams.get('refresh')==='1'?await refreshDue(env):null
  if(!refresh)ctx.waitUntil(refreshDue(env).catch(()=>{}))
  let profile=null
  const username=url.searchParams.get('username')
  if(username&&/^[a-z0-9-]{2,100}$/.test(username)){
   profile=await env.DB.prepare('SELECT * FROM (SELECT ROW_NUMBER() OVER(ORDER BY worth DESC,profile_key ASC) AS rank,url,platform,handle,username,worth,previous_worth AS previousWorth,scope,checked_at AS checkedAt,status,metrics_json AS metrics FROM ranked_profiles) WHERE username=?').bind(username).first()
   if(profile?.metrics){try{profile.metrics=JSON.parse(profile.metrics)}catch{profile.metrics=null}}
  }
  return json({rows:await listRankings(env),profile,refresh})
 }
 if(request.method!=='POST')return json({error:'Method not allowed'},405)
 const origin=request.headers.get('Origin')
 if(origin&&origin!==url.origin)return json({error:'Submit from Socialworth.'},403)
 if(!(request.headers.get('Content-Type')||'').includes('application/json'))return json({error:'Submit a profile URL.'},415)
 let profile
 try{
  const body=await request.text()
  if(body.length>1500)throw Error('Profile URL is too long.')
  profile=publicProfile(JSON.parse(body).url)
 }catch(e){return json({error:e.message||'Use a public profile URL.'},400)}
 const previous=await env.DB.prepare('SELECT checked_at,worth FROM ranked_profiles WHERE profile_key=?').bind(profile.key).first()
 if(previous&&Date.now()-previous.checked_at<3600000){
  const username=await entryUsername(env,profile.key)
  if(username)return json({rank:await getRank(env,profile.key),worth:previous.worth,username})
 }
 try{
  const measured=await measure(profile)
  await saveMeasurement(env,profile,measured)
  return json({rank:await getRank(env,profile.key),worth:measured.worth,username:await entryUsername(env,profile.key)})
 }catch(e){return json({error:e.message||'Public activity is unavailable for this profile.'},422)}
}
export {publicProfile,measure,rankMetric}
export default {
 async fetch(request,env,ctx){
  const url=new URL(request.url)
  if(url.pathname==='/api/leaderboard'){
   try{return await leaderboard(request,env,ctx)}catch(e){console.error('Leaderboard operation failed',e?.message);return json({error:'Leaderboard temporarily unavailable.'},503)}
  }
  if(env.ASSETS)return env.ASSETS.fetch(request)
  return new Response('Website assets unavailable',{status:404})
 }
}
