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

export default {
 async fetch(request,env){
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
