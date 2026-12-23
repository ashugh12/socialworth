import {estimatePublicX,estimateFreefall} from './creator/x-worth.js'
import {portfolioInsights} from './creator/agent-insights.js'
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
const READ_TTL=120000
const pageReads=new Map(),analyzed=new Map(),githubFilms=new Map()
async function cachedPublicSocial(item){
 const key=item.key||item.u,hit=pageReads.get(key)
 if(hit?.page&&Date.now()-hit.at<READ_TTL)return hit.page
 if(hit?.pending)return hit.pending
 const pending=readPublicSocial(item).then(page=>{pageReads.set(key,{at:Date.now(),page});return page},error=>{pageReads.delete(key);throw error})
 pageReads.set(key,{at:Date.now(),pending})
 return pending
}
async function measure(profile){
 let info,scope,film=null
 if(profile.live){
  info=await readProfile(profile)
  scope='Public API'
 }else{
  const page=await cachedPublicSocial(profile)
  film=publicFilm(page,profile.n)
  if(page.blocked||(!page.xRows?.length && !(page.audience>0))){
   if(film?.posts?.length)return {worth:null,scope:'Profile only',summary:{audience:page.audience??null,source:film.source,observed:Date.now()},film}
   throw Error(profile.n+' did not expose recent public performance metrics. Try another profile.')
  }
  info={...profile,a:page.audience,checked:new Date().toISOString(),e:0,xRows:page.xRows,scan:page.scan,reachOnly:true}
  scope=page.xRows?.length?'Visible activity':'Audience only'
 }
 const sample=xSample(info)
 const summary={audience:info.a??null,posts:sample?.posts??info.metrics?.posts??null,interactions:sample?.hasActions?sample.events:info.events??null,views:sample?.views??null,likes:sample?.likes??null,replies:sample?.replies??null,reposts:sample?.reposts??null,repositoryStars:info.track?.stars??null,activeProjects:info.track?.active??null,windowDays:sample?7:null,activeDays:sample?new Set(info.xRows.map(row=>new Date(row.at).toISOString().slice(0,10))).size:null,coverage:sample?'Visible public sample':null,source:film?.source||scope,observed:Date.now()}
 return {worth:profile.n==='X'?estimatePublicX(sample):rankMetric(info),scope,summary,film}
}
function publicFilm(page,platform){
 if(!page||!filmPlatforms.has(platform))return null
 const rows=page.filmPosts?.length?page.filmPosts:(page.xRows?.length?page.xRows:page.latestPosts||[])
 const posts=filmItems(rows,platform)
 return posts.length?{posts,source:page.source||null}:null
}
function json(value,status=200,cache='no-store'){
 return new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':cache}})
}

async function analyzeProfile(profile){
 const cached=analyzed.get(profile.key)
 if(cached&&Date.now()-cached.at<READ_TTL)return cached.data
 const account={id:profile.id,n:profile.n,u:profile.u}
 const [result,calendar]=await Promise.allSettled([measure(profile),profile.n==='GitHub'?techCalendar(profile.id):Promise.resolve(null)])
 const data=result.status==='fulfilled'?{...account,...result.value}:{...account,worth:null,scope:'Profile only',summary:{}}
 if(result.status!=='fulfilled'&&!profile.live){
  try{
   const page=await cachedPublicSocial(profile)
   data.film=publicFilm(page,profile.n)
   if(page.audience>0)data.summary={...data.summary,audience:page.audience,source:page.source,observed:Date.now()}
  }catch{}
 }
 if(calendar.status==='fulfilled'&&calendar.value?.days?.length){
  const recent=calendar.value.days.slice(-7)
  data.summary={...data.summary,contributions7d:recent.every(d=>Number.isInteger(d.count))?recent.reduce((sum,d)=>sum+d.count,0):null,activeDays7d:recent.filter(d=>d.level>0).length,source:'GitHub public calendar and API'}
 }
 analyzed.set(profile.key,{at:Date.now(),data})
 return data
}
async function analyzeLinks(urls,origin,collector=analyzeProfile){
 if(!Array.isArray(urls)||urls.length<1||urls.length>12)throw Error('Provide 1–12 public profile links.')
 const profiles=[...new Map(urls.map(url=>{const p=publicProfile(url);return [p.key,p]})).values()]
 const accounts=[]
 for(let offset=0;offset<profiles.length;offset+=3)accounts.push(...await Promise.all(profiles.slice(offset,offset+3).map(collector)))
 return {accounts,analysis:portfolioInsights(accounts),creatorUrl:origin+'/?profiles='+encodeURIComponent(accounts.map(a=>a.u).join(' '))}
}
const profileInput={type:'object',properties:{url:{type:'string'}},required:['url'],additionalProperties:false}
const mcpTools=[{name:'analyze_x_profile',description:'Analyze an X profile, recent observed public posts, views, replies, reposts, likes, strongest post and estimated monthly sponsorship value. Returns a shareable creator link. Missing observations are explicit.',inputSchema:profileInput,annotations:{readOnlyHint:true,openWorldHint:true}}, {name:'analyze_socialworth',description:'Analyze public profile links and return estimated monthly sponsorship value, grounded insights and a link to the worth card creator.',inputSchema:{type:'object',properties:{urls:{type:'array',items:{type:'string'},minItems:1,maxItems:12}},required:['urls'],additionalProperties:false},annotations:{readOnlyHint:true,openWorldHint:true}}, {name:'get_public_profile_activity',description:'Read one public profile and its visible evidence.',inputSchema:profileInput,annotations:{readOnlyHint:true,openWorldHint:true}}]
async function handleMcp(request,collector=analyzeProfile){
 if(request.method!=='POST')return json({error:'Use POST'},405)
 let body;try{body=await readLimitedJson(request)}catch{return json({jsonrpc:'2.0',id:null,error:{code:-32700,message:'Parse error'}},400)}
 const id=body?.id??null,reply=result=>json({jsonrpc:'2.0',id,result}),error=(code,message)=>json({jsonrpc:'2.0',id,error:{code,message}})
 if(body?.jsonrpc!=='2.0'||typeof body.method!=='string')return error(-32600,'Invalid request')
 if(body.method==='server/discover')return reply({supportedVersions:['2026-07-28'],capabilities:{tools:{}}})
 if(body.method==='initialize')return reply({protocolVersion:body.params?.protocolVersion||'2025-06-18',capabilities:{tools:{}},serverInfo:{name:'Socialworth',version:'1.0.0'}})
 if(body.method.startsWith('notifications/'))return new Response(null,{status:202})
 if(body.method==='ping')return reply({})
 if(body.method==='tools/list')return reply({tools:mcpTools})
 if(body.method!=='tools/call')return error(-32601,'Method not found')
 try{
  const name=body.params?.name,args=body.params?.arguments||{},origin=new URL(request.url).origin
  if(!mcpTools.some(t=>t.name===name))return error(-32602,'Unknown tool')
  if(name==='analyze_x_profile'&&publicProfile(args.url).n!=='X')throw Error('Use a public X profile URL.')
  const result=name==='get_public_profile_activity'?await collector(publicProfile(args.url)):await analyzeLinks(name==='analyze_socialworth'?args.urls:[args.url],origin,collector)
  return reply({content:[{type:'text',text:JSON.stringify(result)}],structuredContent:result})
 }catch(e){return reply({isError:true,content:[{type:'text',text:e.message||'Public activity unavailable'}]})}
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
function connectedSummary(value){
 if(!value||value.windowDays!==7)return null
 const impressions=Number(value.impressions),interactions=Number(value.interactions)
 if(!Number.isFinite(impressions)||impressions<0||!Number.isFinite(interactions)||interactions<0)return null
 const summary={windowDays:7,impressions,interactions}
 for(const key of ['likes','replies','reposts','profileVisits','bookmarks','shares','audience','verifiedFollowers','engagementRate','observed','capturedFrames']){
  const current=Number(value[key])
  if(Number.isFinite(current)&&current>=0)summary[key]=current
 }
 return summary
}
function cleanSnapshot(body){
 if(!Array.isArray(body.accounts)||!body.accounts.length||body.accounts.length>12)throw Error()
 const known=new Set()
 const accounts=body.accounts.map(a=>{
  const p=publicProfile(a.u)
  if(known.has(p.key))throw Error()
  known.add(p.key)
  const id=typeof a.id==='string'&&a.id.toLowerCase()===p.id.toLowerCase()?a.id:p.id
  if(a.scope==='Connected X analytics'&&p.n==='X'){
   const summary=connectedSummary(a.summary)
   if(summary){
    try{return {u:p.u,n:p.n,id,worth:estimateFreefall(summary),scope:'Connected X analytics',summary}}catch{}
   }
  }
  const worth=Number.isFinite(a.worth)&&a.worth>=0&&a.worth<=1e7?Math.round(a.worth*100)/100:null
  return {u:p.u,n:p.n,id,worth,scope:a.scope==='Audience only'?'Audience only':'Estimate'}
 })
 const num=(v,hi)=>Number.isInteger(v)&&v>=0&&v<=hi?v:0
 return {accounts,artworkVersion:body.artworkVersion===2?2:1,theme:String(body.theme||'').slice(0,120),variation:num(body.variation,1000000),sessionSeed:num(body.sessionSeed,4294967295),motion:num(body.motion,4),overlay:num(body.overlay,4),strength:num(body.strength,100)}
}
async function priceSnapshot(card){
 const accounts=new Array(card.accounts.length)
 for(let offset=0;offset<card.accounts.length;offset+=3){
  await Promise.all(card.accounts.slice(offset,offset+3).map(async(account,index)=>{
   const at=offset+index
   if(account.scope==='Connected X analytics'){accounts[at]=account;return}
   try{
    const measured=await analyzeProfile(publicProfile(account.u))
    accounts[at]={u:account.u,n:account.n,id:measured.id||account.id,worth:Number.isFinite(measured.worth)?measured.worth:null,scope:measured.scope==='Audience only'?'Audience only':'Estimate'}
   }catch{
    accounts[at]={u:account.u,n:account.n,id:account.id,worth:null,scope:'Estimate'}
   }
  }))
 }
 return {...card,accounts}
}
async function readLimitedJson(request,max=16384){
 const text=await request.text()
 if(text.length>max)throw Error('Request too long.')
 return JSON.parse(text)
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
  return row?json(cleanSnapshot(JSON.parse(row.snapshot))):json({},404)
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
 const card=await priceSnapshot(cleanSnapshot(body))
 const slot=Math.floor(now/600000)
 const bucket=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(slot+':'+(request.headers.get('CF-Connecting-IP')||'public'))))).join('-')
 const q=await db.prepare('INSERT INTO quota VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET uses=uses+1 RETURNING uses').bind(bucket,now+1200000).first()
 if(q.uses>60)return json({error:'Too many links. Try again in a few minutes.'},429)
 const id=crypto.randomUUID().replaceAll('-','')
 await db.batch([db.prepare('INSERT INTO public_cards VALUES(?,?,?)').bind(id,JSON.stringify(card),now),db.prepare('DELETE FROM quota WHERE expires<?').bind(now)])
 return json({id})
}

async function techFetch(url,type='json'){
 const response=await fetch(url,{headers:{'User-Agent':'Socialworth public activity','Accept':type==='json'?'application/vnd.github+json':'text/html'},signal:AbortSignal.timeout(11000)})
 if(!response.ok)throw Error('GitHub unavailable')
 return type==='json'?response.json():response.text()
}
async function techCalendar(id){
 const html=await techFetch('https://github.com/users/'+encodeURIComponent(id)+'/contributions','html')
 const doc=publicDocument(html)
 const counts=new Map()
 for(const tip of doc.querySelectorAll('tool-tip[for]')){
  const text=tip.textContent.trim(),match=text.match(/^(\d[\d,]*) contributions? on/)
  if(match)counts.set(tip.getAttribute('for'),Number(match[1].replaceAll(',','')))
  else if(/^No contributions on/.test(text))counts.set(tip.getAttribute('for'),0)
 }
 const days=[...doc.querySelectorAll('td.ContributionCalendar-day[data-date][data-level]')].flatMap(cell=>{
  const date=cell.getAttribute('data-date'),level=Number(cell.getAttribute('data-level')),count=counts.get(cell.getAttribute('id'))
  return /^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isInteger(level)&&level>=0&&level<=4?[{date,level,count:count??null}]:[]
 }).sort((a,b)=>a.date.localeCompare(b.date)).slice(-371)
 if(!days.length)throw Error('Calendar unavailable')
 const sum=days.every(d=>Number.isInteger(d.count))?days.reduce((total,d)=>total+d.count,0):null
 return {days,total:sum,start:days[0].date,end:days.at(-1).date}
}
const codeFile=/\.(m?js|tsx?|jsx|py|go|rs|java|kt|swift|c|cpp|cs|rb|vue|sh)$/i
async function publicSnippet(base,repo){
 const repoBase=base+'/repos/'+repo.owner.login+'/'+repo.name
 let files=await techFetch(repoBase+'/contents')
 const choose=items=>items.filter(f=>f.type==='file'&&codeFile.test(f.name)&&!/(secret|credential|token|password|config|\.env|lock|vendor|test)/i.test(f.path)&&f.size<100000)
 let candidates=choose(files)
 if(!candidates.length){
  const folder=files.find(f=>f.type==='dir'&&['src','server','scripts','app','lib','web'].includes(f.name))
  if(folder)candidates=choose(await techFetch(repoBase+'/contents/'+encodeURIComponent(folder.name)))
 }
 for(const f of candidates.slice(0,2)){
  const info=await techFetch(repoBase+'/contents/'+f.path.split('/').map(encodeURIComponent).join('/'))
  if(info.encoding!=='base64'||typeof info.content!=='string')continue
  const raw=Uint8Array.from(atob(info.content.replace(/\s/g,'')),ch=>ch.charCodeAt(0))
  const source=new TextDecoder().decode(raw)
  const lines=source.split(/\r?\n/).map(s=>s.trim()).filter(s=>s.length>=5&&s.length<=120&&/^(?:export\s+|async\s+|public\s+)*(?:import\b|from\b|function\b|def\b|class\b|interface\b|struct\b|func\b|fn\b|type\b|package\b|using\b)/.test(s)&&!/(token|secret|password|credential|key\s*=|https?:|\b[A-Z0-9]{24,}\b)/i.test(s)).slice(0,7)
  if(lines.length)return {repo:repo.name,path:f.path,lines,url:f.html_url}
 }
 return null
}
async function githubFilmData(request){
 const input=new URL(request.url).searchParams.get('url')
 const p=publicProfile(input)
 if(p.n!=='GitHub')return json({error:'GitHub profile required'},400)
 const cached=githubFilms.get(p.key)
 if(cached&&Date.now()-cached.at<READ_TTL)return new Response(cached.body,{headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':cached.cache}})
 const base='https://api.github.com',id=encodeURIComponent(p.id)
 const [calendar,projectResult]=await Promise.allSettled([
  techCalendar(p.id),
  techFetch(base+'/users/'+id+'/repos?sort=pushed&per_page=12')
 ])
 const repos=projectResult.status==='fulfilled'&&Array.isArray(projectResult.value)?projectResult.value.filter(r=>!r.fork&&!r.private&&!r.archived&&r.owner?.login?.toLowerCase()===p.id):[]
 const projects=repos.slice(0,5).map(r=>({name:r.name,language:r.language,pushed:r.pushed_at,stars:r.stargazers_count,url:r.html_url}))
 let snippet=null
 for(const repo of repos.filter(r=>r.language).slice(0,2)){
  try{snippet=await publicSnippet(base,repo);if(snippet)break}catch{}
 }
 const body=JSON.stringify({handle:p.id,calendar:calendar.status==='fulfilled'?calendar.value:null,projects,snippet})
 const cache=projects.length?'public,max-age=60':'no-store'
 githubFilms.set(p.key,{at:Date.now(),body,cache})
 return new Response(body,{headers:{'Content-Type':'application/json;charset=utf-8','Cache-Control':cache}})
}


// Short, attributable excerpts from public profile pages. No invented engagement.
const filmPlatforms=new Set(['X','LinkedIn','Instagram','Reddit','YouTube','Threads','TikTok'])
function excerpt(v,n=170){
 if(typeof v!=='string')return ''
 return v.replace(/!?\[([^\]]+)\]\(https?:\/\/[^)]+\)/g,'$1').replace(/https?:\/\/[^\s]+/g,'').replace(/<[^>]{0,200}>/g,'').replace(/\s+/g,' ').trim().slice(0,n)
}
function filmImage(value,platform){
 try{
  const u=new URL(value)
  if(u.protocol!=='https:'||u.username||u.password||u.port||u.href.length>1400)return null
  const host=u.hostname.toLowerCase()
  const domains={X:['pbs.twimg.com'],LinkedIn:['media.licdn.com','media-exp1.licdn.com','media-exp2.licdn.com'],Instagram:['cdninstagram.com','fbcdn.net'],Reddit:['i.redd.it','preview.redd.it','external-preview.redd.it','styles.redditmedia.com']}
  if(!domains[platform]?.some(d=>host===d||host.endsWith('.'+d)))return null
  return u.href
 }catch{return null}
}
function imageFrom(node,platform){
 const values=[]
 if(typeof node==='string')values.push(node)
 else if(Array.isArray(node))for(const n of node){const v=imageFrom(n,platform);if(v)return v}
 else if(node&&typeof node==='object'){
  for(const k of ['url','contentUrl','thumbnailUrl','display_url','src','uri'])if(node[k])values.push(node[k])
  if(node.candidates)values.push(...node.candidates.map(n=>n.url))
 }
 return values.map(v=>filmImage(v,platform)).find(Boolean)||null
}
function filmItems(rows,platform){
 return rows.filter(r=>r&&r.text||r?.image||r?.url).slice(0,4).map(r=>({
  text:excerpt(r.text),image:filmImage(r.image,platform),url:typeof r.url==='string'?r.url.slice(0,350):null,
  at:Number.isFinite(r.at)?r.at:null,likes:numericMetric(r.likes),replies:numericMetric(r.replies),reposts:numericMetric(r.reposts),views:numericMetric(r.views),score:Number.isFinite(r.score)?r.score:null,archived:r.archived===true,observed:Number.isFinite(r.observed)?r.observed:null,
  comment:excerpt(r.comment,110),commentAuthor:excerpt(r.commentAuthor,35)
 }))
}
function filmComment(post){
 const list=[post.comment||[]].flat().filter(c=>c&&typeof c==='object'&&typeof c.text==='string')
 const c=list[0]
 return c?{comment:excerpt(c.text,110),commentAuthor:excerpt(c.author?.name||c.author?.alternateName,35)}:{}
}
function parseInstagramPublic(html,item){
 const root=publicDocument(html),handle=item.id.toLowerCase()
 const desc=root.querySelector('meta[property="og:description"],meta[name="description"]')?.getAttribute('content')||''
 const userMatch=desc.toLowerCase().includes('@'+handle)
 const counter=desc.match(/([\d,.]+[KMB]?)\s+Followers/i)
 let audience=userMatch&&counter?publicCount(counter[1]):null,identity=userMatch
 const rows=[],seen=new Set()
 function visit(node){
  if(!node||typeof node!=='object')return
  if(node.username?.toLowerCase()===handle){
   identity=true
   const followers=numericMetric(node.follower_count??node.edge_followed_by?.count)
   if(followers!=null)audience=followers
  }
  const media=node.node||node
  const owner=media.owner?.username||media.user?.username
  const code=media.shortcode||media.code
  if(owner?.toLowerCase()===handle&&typeof code==='string'&&/^[\w-]{5,30}$/.test(code)&&!seen.has(code)){
   seen.add(code)
   const raw=media.taken_at_timestamp??media.taken_at
   const at=Number.isFinite(raw)?raw*1000:null
   const caption=media.caption?.text||media.edge_media_to_caption?.edges?.[0]?.node?.text||''
   const comments=media.edge_media_to_comment?.edges||media.edge_media_to_parent_comment?.edges||[]
   const comment=comments.find(x=>x?.node?.text)?.node
   const image=imageFrom(media.image_versions2||media.display_url||media.thumbnail_src,'Instagram')
   const row={id:code,url:'https://www.instagram.com/p/'+code+'/',at,likes:numericMetric(media.like_count??media.edge_liked_by?.count??media.edge_media_preview_like?.count),replies:numericMetric(media.comment_count??media.edge_media_to_comment?.count),views:numericMetric(media.video_view_count??media.play_count),reposts:null,text:excerpt(caption),image,comment:excerpt(comment?.text,110),commentAuthor:excerpt(comment?.owner?.username,35)}
   if(row.text||row.image||row.likes!=null||row.replies!=null)rows.push(row)
  }
  Object.values(node).forEach(visit)
 }
 for(const script of root.querySelectorAll('script[type="application/json"],script[type="application/ld+json"]')){
  if(!script.textContent.includes(handle)&&!script.textContent.includes('shortcode')&&!script.textContent.includes('username'))continue
  try{visit(JSON.parse(script.textContent))}catch{}
 }
 rows.sort((a,b)=>(b.at||0)-(a.at||0))
 if(!identity&&!rows.length)return {blocked:true,source:'Jina Reader',note:'Instagram public content unavailable',filmPosts:[]}
 const measured=rows.filter(row=>row.at!=null&&[row.likes,row.replies,row.views].some(Number.isFinite))
 return scanResult(audience,measured,rows.map(r=>({text:r.text})), 'Instagram visible posts and engagement. Private insights are unavailable.',{filmPosts:filmItems(rows,'Instagram')})
}
// Instagram's public profile embed is separately exposed for accounts that enable embedding.
// Decode the explicit JSON payload without executing provider JavaScript.
function instagramEmbedContext(html){
 if(typeof html!=='string'||html.length>3000000)throw Error('Embed too large')
 const pattern=/"contextJSON"\s*:\s*("(?:\\.|[^"\\])*")/g
 for(const match of html.matchAll(pattern)){
  try{
   const parsed=JSON.parse(JSON.parse(match[1]))
   if(parsed?.context?.username&&Array.isArray(parsed.context.graphql_media))return parsed.context
  }catch{}
 }
 return null
}
function parseInstagramEmbed(html,item){
 const context=instagramEmbedContext(html)
 if(!context||context.username.toLowerCase()!==item.id.toLowerCase())throw Error('Public profile embed unavailable')
 const audience=numericMetric(context.followers_count),rows=[]
 for(const entry of context.graphql_media.slice(0,12)){
  const p=entry?.shortcode_media,owner=p?.owner
  if(!p||owner?.username?.toLowerCase()!==item.id.toLowerCase()||owner.is_private||owner.is_unpublished||!/^[-\w]{5,30}$/.test(p.shortcode))continue
  const at=Number.isFinite(p.taken_at_timestamp)?p.taken_at_timestamp*1000:null
  if(at==null||at>Date.now())continue
  const text=excerpt(p.edge_media_to_caption?.edges?.[0]?.node?.text)
  const likes=p.like_and_view_counts_disabled?null:numericMetric(p.edge_liked_by?.count)
  const replies=numericMetric(p.edge_media_to_comment?.count)
  const image=filmImage(p.display_url,'Instagram')
  rows.push({id:p.shortcode,url:'https://www.instagram.com/p/'+p.shortcode+'/',at,text,image,likes,replies,views:null,reposts:null})
 }
 rows.sort((a,b)=>b.at-a.at)
 const measurable=rows.filter(r=>r.likes!==null||r.replies!==null)
 return {...scanResult(audience,measurable,rows.map(r=>({text:r.text})), 'Public Instagram embed. Visible likes and comment counts; impressions and private analytics are unavailable.',{filmPosts:filmItems(rows,'Instagram'),totalPosts:numericMetric(context.posts_count)}),source:'Instagram public embed'}
}
async function readInstagramEmbed(item){
 const url='https://www.instagram.com/'+encodeURIComponent(item.id)+'/embed/'
 const r=await fetch(url,{headers:{Accept:'text/html'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(12000),redirect:'follow'})
 if(!r.ok||new URL(r.url||url).pathname.replace(/\/$/,'')!==new URL(url).pathname.replace(/\/$/,''))throw Error('Public Instagram embed unavailable')
 return parseInstagramEmbed(await r.text(),item)
}
// Public archive endpoints return historical observations. They are excluded from the seven-day price calculation.
async function redditArchive(item){
 const endpoints=[
  {name:'PullPush',base:'https://api.pullpush.io/reddit/search/',posts:'submission/',comments:'comment/',size:'size'},
  {name:'Arctic Shift',base:'https://arctic-shift.photon-reddit.com/api/',posts:'posts/search',comments:'comments/search',size:'limit'}
 ]
 async function getArchive(endpoint,path){
  const q=new URLSearchParams({author:item.id,[endpoint.size]:'5',sort:'desc'})
  const res=await fetch(endpoint.base+path+'?'+q,{headers:{Accept:'application/json'},credentials:'omit',signal:AbortSignal.timeout(path===endpoint.posts?22000:8000)})
  if(!res.ok)throw Error('Archive temporarily unavailable')
  const json=await res.json()
  return Array.isArray(json.data)?json.data:[]
 }
 const eligible=row=>row&&row.author?.toLowerCase()===item.id.toLowerCase()&&!row.over_18&&!row.removed_by_category&&!row.banned_by&&row.author!=='[deleted]'
 const number=v=>typeof v==='number'||/^\d+$/.test(String(v))?Number(v):null
 const archiveTime=row=>{const value=number(row.retrieved_on??row.retrieved_utc??row.retrieved_at);return Number.isFinite(value)&&value>0?value*1000:null}
 for(const endpoint of endpoints){
  const result=await Promise.allSettled([getArchive(endpoint,endpoint.posts),getArchive(endpoint,endpoint.comments)])
  const posts=result[0].status==='fulfilled'?result[0].value:[],comments=result[1].status==='fulfilled'?result[1].value:[]
  const rows=[]
  for(const p of posts.filter(eligible)){
   if(!p.title||p.selftext==='[removed]'||p.selftext==='[deleted]'||!/^\/r\/[\w]+\/comments\/[\w]+\//.test(p.permalink||''))continue
   const at=number(p.created_utc)*1000
   if(!Number.isFinite(at)||at<=0||at>Date.now())continue
   const image=filmImage(p.url,'Reddit')||imageFrom(p.preview?.images?.[0]?.source?.url?.replace(/&amp;/g,'&'),'Reddit')
   rows.push({at,url:'https://www.reddit.com'+p.permalink,text:excerpt(p.title+(p.selftext?' · '+p.selftext:'')),image,score:Number.isFinite(p.score)?p.score:null,replies:numericMetric(p.num_comments),archived:true,observed:archiveTime(p)})
  }
  rows.sort((a,b)=>b.at-a.at)
  // Prioritize an actual thumbnail for the second cut when one exists.
  const imageIndex=rows.findIndex((p,i)=>i>1&&p.image)
  if(imageIndex>=0&&!rows[0]?.image&&!rows[1]?.image)rows.splice(1,0,rows.splice(imageIndex,1)[0])
  const replies=comments.filter(eligible).flatMap(c=>{
   if(!c.body||['[removed]','[deleted]'].includes(c.body)||!/^\/r\/[\w]+\/comments\/[\w]+\//.test(c.permalink||''))return []
   const at=number(c.created_utc)*1000
   if(!Number.isFinite(at)||at<=0||at>Date.now())return []
   return [{at,url:'https://www.reddit.com'+c.permalink,text:excerpt(c.body,120),commentAuthor:item.id,score:Number.isFinite(c.score)?c.score:null,archived:true,observed:archiveTime(c)}]
  }).slice(0,3)
  if(rows.length||replies.length)return {filmPosts:filmItems(rows,'Reddit'),comments:replies,source:endpoint.name+' archive'}
 }
 return {filmPosts:[],comments:[],source:null}
}


async function redditPublicJson(item){
 const u='https://www.reddit.com/user/'+encodeURIComponent(item.id)
 async function read(path){
  const r=await fetch(u+path,{headers:{'Accept':'application/json','User-Agent':'Socialworth public profile viewer'},signal:AbortSignal.timeout(9000)})
  if(!r.ok)throw Error('Reddit listing unavailable')
  const data=await r.json();return data?.data?.children||[]
 }
 const [posts,comments]=await Promise.allSettled([read('/submitted.json?limit=6&sort=new'),read('/comments.json?limit=5&sort=new')])
 const rows=[]
 if(posts.status==='fulfilled')for(const {data:d} of posts.value){
  if(d?.author?.toLowerCase()!==item.id||d.over_18||!/^\/r\/[\w]+\/comments\/[\w]+\//.test(d.permalink||''))continue
  rows.push({id:d.id,url:'https://www.reddit.com'+d.permalink,at:d.created_utc*1000,text:excerpt(d.title+(d.selftext?' · '+d.selftext:'')),image:imageFrom(d.preview?.images?.[0]?.source?.url?.replace(/&amp;/g,'&')||d.url,'Reddit'),score:numericMetric(d.score),replies:numericMetric(d.num_comments),likes:null,reposts:null,views:null})
 }
 const replies=[]
 if(comments.status==='fulfilled')for(const {data:d} of comments.value){
  if(d?.author?.toLowerCase()!==item.id||d.body==='[deleted]'||d.body==='[removed]'||d.over_18||!/^\/r\/[\w]+\/comments\/[\w]+\//.test(d.permalink||''))continue
  replies.push({text:excerpt(d.body,120),commentAuthor:item.id,url:'https://www.reddit.com'+d.permalink,at:d.created_utc*1000,score:numericMetric(d.score),kind:'Comment'})
 }
 return {filmPosts:filmItems(rows,'Reddit'),comments:replies.slice(0,3)}
}
async function enrichPublicPost(item,post){
 if(!post?.url)return null
 let url
 try{url=new URL(post.url)}catch{return null}
 const prof=new URL(item.u).pathname.toLowerCase().replace(/\/$/,'')
 const valid=item.n==='LinkedIn'&&/^https:\/\/(www\.)?linkedin\.com\/posts\/[\w%.-]+$/.test(url.href)
  ||item.n==='X'&&url.hostname==='x.com'&&new RegExp('^/'+item.id+'/status/\\d+$','i').test(url.pathname)
  ||item.n==='Instagram'&&url.hostname==='www.instagram.com'&&/^\/p\/[\w-]+\/$/.test(url.pathname)
 if(!valid)return null
 const r=await fetch('https://r.jina.ai/'+url.href,{headers:{'X-Respond-With':'html'},credentials:'omit',signal:AbortSignal.timeout(12000)})
 if(!r.ok)return null
 const root=publicDocument(await r.text())
 const nodes=[]
 function visit(node){
  if(!node||typeof node!=='object')return
  if(node['@type'])nodes.push(node)
  Object.values(node).forEach(visit)
 }
 for(const script of root.querySelectorAll('script[type="application/ld+json"]'))try{visit(JSON.parse(script.textContent))}catch{}
 const match=nodes.find(n=>{
  try{
   const canonical=new URL(n['@id']||n.mainEntityOfPage||n.url)
   const author=new URL(n.author?.url)
   return ['SocialMediaPosting','DiscussionForumPosting'].includes(n['@type'])&&canonical.pathname.replace(/\/$/,'')===url.pathname.replace(/\/$/,'')&&author.pathname.toLowerCase().replace(/\/$/,'')===prof
  }catch{return false}
 })
 if(!match)return null
 const comment=filmComment(match)
 return {text:post.text||excerpt(match.text||match.headline),image:post.image||imageFrom(match.image||match.associatedMedia,item.n),...comment}
}
function filmValuation(item,page){
 if(!page||page.blocked||(!page.xRows?.length&&!(page.audience>0)))return null
 const info={...item,a:page.audience,checked:new Date().toISOString(),e:0,xRows:page.xRows,scan:page.scan,reachOnly:true}
 const estimate=quote(info).raw
 return Number.isFinite(estimate)&&estimate>=0?{worth:Math.round(estimate*100)/100,scope:page.xRows?.length?'Visible activity':'Audience only'}:null
}
async function socialFilmData(request){
 const item=publicProfile(new URL(request.url).searchParams.get('url'))
 if(!filmPlatforms.has(item.n))return json({},400)
 const result=await Promise.allSettled([cachedPublicSocial(item),...(item.n==='Reddit'?[redditPublicJson(item),redditArchive(item)]:[])])
 const page=result[0].status==='fulfilled'?result[0].value:null
 let extra=result[1]?.status==='fulfilled'?result[1].value:null
 if(item.n==='Reddit'&&!extra?.filmPosts?.length&&!extra?.comments?.length&&!page?.filmPosts?.length)extra=result[2]?.status==='fulfilled'?result[2].value:null
 const posts=extra?.filmPosts?.length?extra.filmPosts:(publicFilm(page,item.n)?.posts||[])
 if(posts[0]&&['LinkedIn','X','Instagram'].includes(item.n)){
  try{const detail=await enrichPublicPost(item,posts[0]);if(detail)posts[0]={...posts[0],...detail}}catch{}
 }
 const sample=xSample({n:item.n,xRows:page?.xRows||[]})
 const summary={audience:page?.audience??null,posts:sample?.posts??null,likes:sample?.likes??null,replies:sample?.replies??null,reposts:sample?.reposts??null,views:sample?.views??null,score:sample?.score??null}
 const comments=extra?.comments||[]
 return json({handle:item.id,platform:item.n,posts,comments,summary,valuation:filmValuation(item,page),source:extra?.source||(extra?.filmPosts?.length?'Reddit public listing':page?.source||null)},200,posts.length||comments.length?'public,max-age=60':'no-store')
}
async function socialFilmImage(request){
 const q=new URL(request.url).searchParams,url=filmImage(q.get('url'),q.get('platform'))
 if(!url)return new Response(null,{status:400})
 const res=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(9000),headers:{Accept:'image/jpeg,image/png,image/webp'}})
 if(!res.ok)return new Response(null,{status:404})
 const type=res.headers.get('content-type')?.split(';')[0]
 if(!['image/jpeg','image/png','image/webp'].includes(type)||Number(res.headers.get('content-length'))>2000000)return new Response(null,{status:415})
 // Bound streamed bytes even when upstream omits Content-Length.
 const reader=res.body.getReader(),chunks=[];let length=0
 while(true){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>2000000){await reader.cancel();return new Response(null,{status:413})}chunks.push(value)}
 return new Response(new Blob(chunks,{type}),{headers:{'Content-Type':type,'Cache-Control':'public,max-age=300','X-Content-Type-Options':'nosniff'}})
}


export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname
  if(path==='/mcp'){
   if(Number(request.headers.get('content-length'))>16384)return json({error:'Request too long.'},413)
   return handleMcp(request)
  }
  if(path==='/api/agent/analyze'){
   if(request.method!=='POST')return json({},405)
   try{return json(await analyzeLinks((await readLimitedJson(request)).urls,new URL(request.url).origin))}catch(e){return json({error:e.message||'Profile unavailable'},e.message==='Request too long.'?413:400)}
  }
  if(path==='/api/wan/status')return request.method==='GET'?json({ready:true,backend:'community',model:'FastWan 2.2 TI2V 5B'}):json({},405)
  if(path==='/api/social-film'||path==='/api/social-film-image'){
   if(request.method!=='GET')return json({},405)
   try{return path==='/api/social-film'?await socialFilmData(request):await socialFilmImage(request)}
   catch{return json({error:'Public content unavailable'},422)}
  }
  if(new URL(request.url).pathname==="/api/github-film"){
   if(request.method!=="GET")return json({},405)
   try{return await githubFilmData(request)}catch{return json({error:"Could not read public GitHub activity."},422)}
  }
  try{const out=await production(request,env);if(out)return out}catch{return json({error:"Unable to complete this request."},400)}
  if(new URL(request.url).pathname!='/api/card')return env.ASSETS.fetch(request)
  if(request.method!=='POST'||!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Use the profile form.'},405)
  let p
  try{p=publicProfile((await readLimitedJson(request,4096)).url)}
  catch{return json({error:'Paste a supported profile link, without a post or project path.'},400)}
  return json(await analyzeProfile(p))
 }
}
