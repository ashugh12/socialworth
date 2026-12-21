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
 return {worth:rankMetric(info),scope,summary}
}
function json(value,status=200){
 return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':'no-store'}})
}

const privatePath='/visitor-console'
const analyticsPage=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Socialworth · Visitors</title>
<style>@font-face{font-family:d;src:url('/fonts/bricolage.ttf')}*{box-sizing:border-box}body{margin:0;min-height:100svh;background:radial-gradient(ellipse at 50% 110%,#302149,transparent 60%),#08080b;color:white;display:grid;place-items:center;text-align:center;font:16px d,system-ui}main{width:100%;padding:4vw}header{display:flex;align-items:center;justify-content:center;gap:10px;font-size:22px;font-weight:700}h1{font-size:clamp(24px,4vw,52px);font-weight:480;letter-spacing:-.04em;margin:8vh 0 0;color:#d2b1ff}strong{display:block;font:750 clamp(70px,21vw,350px)/1.1 d;letter-spacing:-.07em;font-variant-numeric:tabular-nums}p{font-size:clamp(16px,2vw,28px)}small{color:#bcb7c6}button{color:#eee;border:1px solid #555;background:#18181c;padding:10px 18px;border-radius:22px;cursor:pointer}</style>
<main><header><img src="/brand/mark.svg" width="34" alt="">Socialworth</header><h1>Unique visitors</h1><strong>—</strong><p id="active">Connecting…</p><small id="updated"></small><p><button>Full screen</button></p></main>
<script>
const button=document.querySelector('button'),count=document.querySelector('strong')
button.hidden=!document.fullscreenEnabled
button.onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
document.onfullscreenchange=()=>button.textContent=document.fullscreenElement?'Full screen off':'Full screen'
let prev=0
async function poll(){
 try{
 const r=await fetch(location.pathname+'/live',{cache:'no-store'})
 if(!r.ok)throw Error()
 const data=await r.json()
 const start=performance.now(),from=prev
 prev=data.total
 function frame(now){const f=Math.min(1,(now-start)/680);count.textContent=Math.round(from+(data.total-from)*f).toLocaleString();if(f<1)requestAnimationFrame(frame)}
 requestAnimationFrame(frame)
 document.querySelector('#active').textContent=data.online+' online now · '+data.today+' today'
 document.querySelector('#updated').textContent='Distinct browsers · UTC day · Updated '+new Date().toLocaleTimeString()
 }catch{document.querySelector('#active').textContent='Connection interrupted. Retrying…'}
 setTimeout(poll,5000)
}
poll()
</script></html>`
function cleanSnapshot(body){
 if(!Array.isArray(body.accounts)||!body.accounts.length||body.accounts.length>12)throw Error()
 const known=new Set()
 const accounts=body.accounts.map(a=>{
  const p=publicProfile(a.u)
  if(known.has(p.key))throw Error()
  known.add(p.key)
  const id=typeof a.id==='string'&&a.id.toLowerCase()===p.id.toLowerCase()?a.id:p.id
  const worth=Number.isFinite(a.worth)&&a.worth>=0&&a.worth<=1e7?Math.round(a.worth*100)/100:null
  return {u:p.u,n:p.n,id,worth,scope:a.scope==='Audience only'?'Audience only':'Estimate'}
 })
 const num=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi?v:0
 return {accounts,artworkVersion:body.artworkVersion===2?2:1,theme:String(body.theme||'').slice(0,120),variation:num(body.variation,1000000),sessionSeed:num(body.sessionSeed,4294967295),motion:num(body.motion,4),overlay:num(body.overlay,4),strength:num(body.strength,100)}
}
async function production(request,env){
 const {pathname:path,origin}=new URL(request.url),db=env.DB,now=Date.now()
 if(path===privatePath||path===privatePath+'/live'){
  const identity=request.headers.get('oai-authenticated-user-email')
  const headers={'Cache-Control':'private,no-store','X-Robots-Tag':'noindex','X-Frame-Options':'DENY'}
  if(!identity&&path===privatePath)return new Response(null,{status:302,headers:{...headers,Location:'/signin-with-chatgpt?return_to='+encodeURIComponent(path)}})
  if(!identity||!env.ANALYTICS_OWNER||identity.toLowerCase()!==env.ANALYTICS_OWNER.toLowerCase())return new Response('Not found',{status:404,headers})
  if(path===privatePath)return new Response(analyticsPage,{headers:{...headers,'Content-Type':'text/html;charset=utf-8'}})
  return json(await db.prepare('SELECT (SELECT count(*) FROM visitors) total, (SELECT count(*) FROM visitors WHERE seen>=?) today, (SELECT count(*) FROM visitors WHERE seen>=?) online').bind(now-now%86400000,now-90000).first())
 }
 if(path.startsWith('/api/cards/')){
  const id=path.slice(11)
  if(!/^[a-f0-9]{32}$/.test(id))return json({},404)
  const row=await db.prepare('SELECT snapshot FROM public_cards WHERE id=?').bind(id).first()
  return row?json(JSON.parse(row.snapshot)):json({},404)
 }
 if(path!=='/api/pulse'&&path!=='/api/cards')return null
 if(request.method!=='POST'||request.headers.get('origin')!==origin||!request.headers.get('content-type')?.startsWith('application/json'))return json({},403)
 if(Number(request.headers.get('content-length'))>8192)return json({},413)
 const body=await request.json()
 if(path==='/api/pulse'){
  if(!/^[a-f0-9]{32}$/.test(body.browser))return json({},400)
  await db.prepare('INSERT INTO visitors(id,seen) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET seen=excluded.seen WHERE visitors.seen<excluded.seen-20000').bind(body.browser,now).run()
  return json({ok:true})
 }
 const card=cleanSnapshot(body)
 const slot=Math.floor(now/600000)
 const bucket=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(slot+':'+(request.headers.get('CF-Connecting-IP')||'public'))))).join('-')
 const q=await db.prepare('INSERT INTO quota VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 RETURNING uses').bind(bucket,now+1200000).first()
 if(q.uses>60)return json({error:'Too many links. Try again in a few minutes.'},429)
 const id=crypto.randomUUID().replaceAll('-','')
 await db.batch([db.prepare('INSERT INTO public_cards VALUES(?,?,?)').bind(id,JSON.stringify(card),now),db.prepare('DELETE FROM quota WHERE expires<?').bind(now)])
 return json({id})
}

export default {
 async fetch(request,env){
  try{const out=await production(request,env);if(out)return out}catch{return json({error:"Unable to complete this request."},400)}
  if(new URL(request.url).pathname!='/api/card')return env.ASSETS.fetch(request)
  if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Use the profile form.'},405)
  let p
  try{p=publicProfile((await request.json()).url)}
  catch{return json({error:'Paste a supported profile link, without a post or project path.'},400)}
  const account={id:p.id,n:p.n,u:p.u}
  try{return json({...account,...await measure(p)})}
  catch{return json({...account,worth:null,scope:'Profile only'})}
 }
}
