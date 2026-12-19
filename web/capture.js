const publicSites={...manualHosts,'twitch.tv':'Twitch','medium.com':'Medium','pinterest.com':'Pinterest','behance.net':'Behance','dribbble.com':'Dribbble','vimeo.com':'Vimeo','soundcloud.com':'SoundCloud','codepen.io':'CodePen','leetcode.com':'LeetCode','stackoverflow.com':'Stack Overflow','kaggle.com':'Kaggle','codeforces.com':'Codeforces','hackerrank.com':'HackerRank','huggingface.co':'Hugging Face','patreon.com':'Patreon','unsplash.com':'Unsplash','linktr.ee':'Linktree','codechef.com':'CodeChef','producthunt.com':'Product Hunt','hashnode.com':'Hashnode','replit.com':'Replit','flickr.com':'Flickr','strava.com':'Strava','kick.com':'Kick','t.me':'Telegram','open.spotify.com':'Spotify','substack.com':'Substack'}
const snapshots=new Map(),pending=new Map()
function canonical(item){
let u=new URL(item.u),host=u.hostname,parts=u.pathname.split('/').filter(Boolean)
if(!Object.hasOwn(providers,host)&&!Object.hasOwn(publicSites,host))return null
if(u.protocol!=='https:'||u.username||u.password||u.port||!parts.length||parts.some(p=>!/^@?[\w.-]{1,253}$/.test(p)))return null
let n=providers[host]||publicSites[host]
let pattern={LinkedIn:/^(in|company)\/[\w.-]+$/,Reddit:/^(user|u)\/[\w.-]+$/,YouTube:/^(@[\w.-]+|(channel|c|user)\/[\w.-]+)$/,Bluesky:/^profile\/[\w.-]+$/,Codeforces:/^profile\/[\w.-]+$/,LeetCode:/^(u\/)?[\w.-]+$/,CodeChef:/^users\/[\w.-]+$/,Spotify:/^(artist|user)\/[\w.-]+$/,Strava:/^athletes\/\d+$/,Flickr:/^people\/[\w.-]+$/,'Stack Overflow':/^users\/\d+(\/[\w.-]+)?$/}[n]||/^@?[\w.-]+$/
if(n==='X'&&!/^@?[a-zA-Z0-9_]{1,15}$/.test(parts[0]))return null
if(n==='X' && /^(i|intent|compose|hashtag|share|notifications|home|explore|settings|messages)$/i.test(parts[0].replace(/^@/,'')))return null
if(!pattern.test(parts.join('/'))||/^(login|account|signup|logout|signin|reset|oauth|auth|settings|invitations?|token|messages|api|callback|search|notifications|direct|feed|home|explore)$/i.test(parts[0]))return null
return {...item,n,u:'https://'+(n==='X'?'x.com':host)+'/'+(n==='X'?parts[0].replace(/^@/,''):parts.join('/')),id:item.id||parts.at(-1).replace(/^@/,'')}
}
function imageList(...urls){
let domains=['githubusercontent.com','github.com','gitlab.com','gitlab-static.net','bsky.app','bsky.social','mastodon.social','joinmastodon.org','dev.to','forem.com','devpress.csdn.net','cloudinary.com','dev-to-uploads.s3.amazonaws.com','dev-to-uploads.s3.us-east-2.amazonaws.com','dev-to-uploads.s3.us-east-1.amazonaws.com']
return [...new Set(urls.flat(Infinity).filter(s=>{
try{let u=new URL(s);return typeof s==='string'&&s.length<2048&&!u.port&&!u.username&&!u.password&&u.protocol==='https:'&&domains.some(d=>u.hostname===d||u.hostname.endsWith('.'+d))}catch{return false}
}))]
}
function snapshotStore(mode,url,value){
return new Promise((resolve,reject)=>{
let open=indexedDB.open('socialworth-images',1)
open.onupgradeneeded=()=>open.result.createObjectStore('pages')
open.onerror=()=>reject(open.error)
open.onsuccess=()=>{
let db=open.result,tx=db.transaction('pages',mode==='get'?'readonly':'readwrite'),store=tx.objectStore('pages')
let req=mode==='put'?store.put(value,url):mode==='delete'?store.delete(url):store.get(url)
tx.oncomplete=()=>{db.close();resolve(req.result)}
tx.onabort=()=>{db.close();reject(tx.error)}
}
})
}
function screenshotWorker(){
let dir=new URL('/ocr/',location.href).href
return Tesseract.createWorker('eng',1,{workerPath:dir+'worker.min.js',corePath:dir+'tesseract-core-lstm.wasm.js',langPath:dir.slice(0,-1),workerBlobURL:false,errorHandler:()=>{}})
}
async function readWindow(blob,item){
let worker,timer
try{
let job=async()=>{
worker=await screenshotWorker()
let input=blob,feed
if(item.n==='X'){
 const bitmap=await createImageBitmap(blob)
 const canvas=document.createElement('canvas')
 canvas.width=Math.round(bitmap.width*.51);canvas.height=bitmap.height
 canvas.getContext('2d').drawImage(bitmap,Math.round(bitmap.width*.135),0,canvas.width,canvas.height,0,0,canvas.width,canvas.height)
 bitmap.close();feed=canvas
 input=document.createElement('canvas');input.width=1224;input.height=Math.min(canvas.height,630)*2
 input.getContext('2d').drawImage(canvas,0,0,1224,canvas.height*2)
}
let {data}=await worker.recognize(input)
let text=data.text.trim()
let blocked=/access denied|verify (you|that)|security check|captcha|just a moment|page (isn.t available|not found)|rate limit|log in to (continue|see|view)|sign in to (see|view|continue)|continue with google|sign in to\s+see|join now to|login required|verify you are human|something went wrong|couldn.t find|this account is private|join linkedin|this page isn.t available|unusual traffic|try again later/i.test(text)
let match=text.match(/(?:^|\s)(\d[\d,]*(?:\.\d+)?)\s*([kmb]?)\s+(?:followers|subscribers)\b/i)
let audience=match?Math.round(Number(match[1].replaceAll(',',''))*({k:1000,m:1000000,b:1000000000}[match[2].toLowerCase()]||1)):null
if(item.n==='X'){
 const handle=item.id.toLowerCase()
 const identity=text.toLowerCase().includes(handle)
 const posts=text.match(/(?:^|\s)(\d[\d,]*(?:\.\d+)?)\s*([kmb]?)\s+posts\b/i)
 const totalPosts=posts?Math.round(Number(posts[1].replaceAll(',',''))*({k:1000,m:1000000,b:1000000000}[posts[2].toLowerCase()]||1)):null
 const xRows=blocked?[]:await readXRows(feed,worker,handle)
 audience=xRows.audience??audience
 if(xRows.length||identity&&!blocked){
 const recentDays=[...new Set(xRows.map(r=>dayKey(new Date(r.at))))]
 return {blocked:false,audience,totalPosts,recentDays,xRows,scan:inspectContent(text.split('\n').map(text=>({text})))}
 }
 return {blocked:true,audience:null}
}
return {blocked:blocked||text.length<15,audience:Number.isFinite(audience)&&audience<=1e10?audience:null,scan:inspectContent(text.split('\n').map(text=>({text})))}
}
return await Promise.race([job(),new Promise((_,fail)=>timer=setTimeout(()=>fail(Error('Reading timed out')),32000))])
}finally{clearTimeout(timer);if(worker)worker.terminate()}
}
async function capturePage(x){
let url=x.u
if(pending.has(url))return pending.get(url)
let capture=async()=>{
let cached=x.n==='X'?null:await snapshotStore('get',url).catch(()=>null)
if(cached&&!cached.unreadable&&(!structuredSocialPlatforms.has(x.n)||cached.reader===6&&cached.xRows&&Date.now()-cached.at<900000)&&Date.now()-cached.at<3600000)return cached
let structuredTask=x.n!=='X'&&structuredSocialPlatforms.has(x.n)?readPublicSocial(x).catch(()=>null):Promise.resolve(null)
let imageTask=(async()=>{
 if(['Reddit','Instagram'].includes(x.n)){const parsed=await structuredTask;if(!parsed||parsed.blocked)return null}
 let r=await fetch('https://image.thum.io/get/width/1200/'+(x.n==='X'?'fullpage':'crop/860')+'/maxAge/1/noanimate/'+url,{cache:'no-store',referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(40000)})
 if(!r.ok||!r.headers.get('content-type')?.startsWith('image/'))throw Error('Snapshot unavailable')
 let blob=await r.blob()
 if(blob.size>8000000||blob.size<2000)throw Error('Snapshot unavailable')
 return blob
})().catch(()=>null)
let structured=await structuredTask
let blob=await imageTask
let parsed=structured&&(structured.blocked||structured.xRows?.length||structured.audience!=null||structured.latestPosts?.length)?structured:blob?await readWindow(blob,x).catch(()=>({unreadable:true})):structured||{failed:true}
if(x.n==='X'){
  parsed.source='Screenshot OCR'
  if(!parsed.xRows?.length) parsed.note='X didn’t show enough recent posts to estimate a value.'
}
if(structured?.audience!=null&&parsed.audience==null)parsed.audience=structured.audience
if(structured?.xRows?.length&&cached?.source==='Jina Reader')parsed.xRows=retainPublicPosts(cached.xRows||[],parsed.xRows)
if(x.n==='Instagram'&&!structured)parsed={blocked:true,note:'Instagram public engagement unavailable.',source:'Jina Reader'}
if(x.n==='Reddit'&&!structured)parsed={blocked:true,note:'Reddit public activity unavailable. Authorized access may be required.',source:'Jina Reader'}
let record={reader:7,...parsed,blob,at:Date.now()}
await snapshotStore('put',url,record).catch(()=>{})
return record
}
let promise=capture().catch(()=>({failed:true})).finally(()=>pending.delete(url))
pending.set(url,promise);return promise
}
function putPage(url,page){
let old=snapshots.get(url)
if(old?.src)URL.revokeObjectURL(old.src)
snapshots.set(url,{...page,src:page.blob?URL.createObjectURL(page.blob):null})
}
function forgetCapture(url){
let prior=snapshots.get(url)
if(prior?.src)URL.revokeObjectURL(prior.src)
snapshots.delete(url);snapshotStore('delete',url).catch(()=>{})
}
function mediaPanel(){
let rows=state.items.flatMap((x,i)=>x.capture||x.images?.length?[{x,i}]:[])
$('#captures').hidden=!rows.length
if(!rows.length){$('#captures').innerHTML='';return}
$('#captures').innerHTML='<div class="row"><h2>Profile images</h2><small>Public pages · Thum.io</small></div><div id="previews">'+rows.map(({x,i})=>{
let shot=snapshots.get(x.u),note=shot?.failed?'Unavailable':shot?.blocked?'Limited view':shot?.unreadable?'Preview only':shot?.src?'Snapshot':shot?.source?'Public HTML':'Capturing…'
return '<button onclick="openMedia('+i+')">'+(shot?.src?'<img referrerpolicy="no-referrer" alt="" src="'+shot.src+'">':icon('image'))+'<span>'+esc(x.n)+'<small>'+note+(x.images?.length?' · '+x.images.length+(x.images.length===1?' image':' images'):'')+'</small></span></button>'
}).join('')+'</div>'
draw()
}
function openMedia(i){
let x=state.items[i],page=snapshots.get(x.u),imgs=imageList(x.images||[]),src=page?.src
modal(esc(x.n)+' preview','<div class="preview">'+(src?'<p>'+(page.blocked?'Limited public view':page.unreadable?'Text unavailable':x.preview&&x.a!=null?'Visible audience · '+x.a.toLocaleString()+' (OCR)':'Public page')+' · '+new Date(page.at).toLocaleString()+'</p><a href="'+src+'" download="Socialworth-'+esc(x.n)+'.png"><img src="'+src+'" alt="Public page snapshot">Save snapshot</a>':'<p>'+(page?.failed||page?.source?'Snapshot unavailable':'Capturing public page…')+'</p>')+'<div class="collection">'+imgs.map((s,i)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(s)+'"><img referrerpolicy="no-referrer" loading="lazy" src="'+esc(s)+'" alt="Image '+(i+1)+'"></a>').join('')+'</div></div>')
}
async function restorePages(){
for(let x of state.items.filter(x=>x.capture)){
let page=await snapshotStore('get',x.u).catch(()=>null)
if(page)putPage(x.u,page);else putPage(x.u,{failed:true})
}
mediaPanel()
}
async function importXProfile(x){
 const handle=x.id.toLowerCase()
 const current=state.demo?null:state.items.find(item=>item.n==='X' &&
   item.u.replace(/\/$/,'').split('/').pop().replace(/^@/,'').toLowerCase()===handle)
 $('#notice').textContent='Capturing @'+x.id+' and reading visible posts...'
 const page=await capturePage(x)
 if(current&&!state.items.includes(current))return ''
 const sample=xSample(page)
 if(!sample){
  if(current?.shot||xSample(current||{}))return 'X scan unavailable. Showing the previous estimate.'
  return page.failed?'Could not capture this X profile. Try again later.':'X didn’t show readable posts from the last 7 days. No estimate available.'
 }
 const item={...x,profile:x.id,capture:true,live:false,reachOnly:true,
   a:page.audience??null,e:0,xRows:page.xRows,xSource:'Screenshot OCR',
   totalPosts:page.totalPosts,checked:new Date(page.at).toISOString(),
   scope:'Automatic screenshot · Visible posts only'}
 if(state.demo||!state.items.length)fresh(x.id)
 if(current)state.items[state.items.indexOf(current)]=item
 else state.items.push(item)
 putPage(item.u,page)
 $('#filter input').value=''
 analysisAccount=item.u
 showHistory=false
 render()
 return 'X \u00b7 '+sample.posts+' visible '+(sample.posts===1?'post':'posts')+' \u00b7 '+
   displayMetric(sample.views)+' views \u00b7 '+money(value(item))+' / month'+(state.items.length>1?' added to your card':'')
}

async function importPublic(x){
if(x.n==='X')return importXProfile(x)
let index=state.items.findIndex(y=>!state.demo&&y.u.toLowerCase().replace(/\/$/,'')===x.u.toLowerCase())
let current=index<0?null:state.items[index],result=current,warning=''
let pageTask=capturePage(x)
let cached=current?.live&&current.images&&Date.now()-Date.parse(current.checked)<1800000
if(x.live&&!cached){
try{result=await readProfile(x)}catch(e){warning=e.message}
}
if(state.demo)fresh(result?.profile||x.id)
if(!result){
result={...x,live:false,preview:true,a:null,e:0,profile:x.id,images:x.n==='GitHub'?imageList('https://github.com/'+x.id+'.png'):[]}
}
result.capture=true
index=state.items.indexOf(current)
if(current&&index<0){await pageTask;forgetCapture(x.u);return}
if(current)state.items[index]=result
else state.items.push(result)
$('#filter input').value='';showHistory=false
render()
loadPublicMedia(result)
$('#notice').textContent=x.n+' · Capturing public page…'
let page=await pageTask
if(!state.items.includes(result)){forgetCapture(x.u);return}
if(result.reachOnly&&xSample(result)&&!page.xRows?.length&&!page.latestPosts?.length)
 return 'No new activity data. Showing the previous sample.'
putPage(x.u,page)
result.scope=page.note||''
const oldRows=result.xRows||[]
if(result.preview||result.reachOnly){result.xRows=[];result.a=null;result.scan=null;result.preview=true;result.reachOnly=false}
if(result.preview&&!page.blocked&&!page.failed&&!page.unreadable){
result.a=page.audience;result.scan=page.scan;result.scope=page.note||'';result.latestPosts=page.latestPosts||[];result.xSource=page.source
if(structuredSocialPlatforms.has(x.n)&&(page.xRows?.length||Number.isFinite(page.audience))){
 const structuredRows=retainPublicPosts(oldRows,page.source==='Jina Reader'?page.xRows||[]:[])
 result.xRows=structuredRows.length?structuredRows:page.xRows||[]
 result.xSource=structuredRows.length?'Jina Reader':page.source||'Screenshot OCR';result.latestPosts=page.latestPosts||[];result.scope=page.note||'';result.reachOnly=true;result.preview=false;result.totalPosts=page.totalPosts;result.lifetimeLikes=page.lifetimeLikes;result.recentDays=page.recentDays||[];result.checked=new Date(page.at).toISOString()
}
}
render()
if(dialog.open&&dialog.querySelector('.preview')&&dialog.querySelector('h2').textContent===x.n+' preview')openMedia(state.items.indexOf(result))
let status=page.failed?'Snapshot unavailable':page.blocked?'Limited public view':page.unreadable?'Preview saved':page.source==='Jina Reader'?'Public HTML read':'Snapshot saved'
return x.n+' · '+(page.note&&page.blocked?page.note:status)+(xSample(result)?' · '+xSample(result).posts+' recent posts · Partial public sample':result.reachOnly?' · '+(result.a?.toLocaleString()||'—')+' visible followers · reach estimate':result.preview?' · No verified engagement':result.live?' · '+result.events.toLocaleString()+' interactions in 7 days':'')+(warning?' · '+warning:'')
}
const imports=[]
function checkLink(){
let raw=$('#url').value.trim(),x
try{x=canonical(parseLink(raw));if(!x)throw Error('Use a supported public profile link.')}catch(e){$('#notice').textContent=e.message;return}
$('#url').value=''
if(!imports.some(y=>y.u===x.u)&&!pending.has(x.u))imports.push(x)
if(busy)$('#notice').textContent='Scanning · '+imports.length+' queued'
else nextProfile()
}
async function nextProfile(){
if(busy||!imports.length)return
let x=imports.shift()
setBusy(true,'Scanning '+x.n+'…')
try{setBusy(false,await importPublic(x)||'')}catch{setBusy(false,'Could not complete this scan. Try again later.')}
}
async function loadPublicMedia(x){
let queue=imageList(x.images||[])
async function load(){
while(queue.length&&state.items.includes(x)){
let src=queue.shift()
await new Promise(resolve=>{
let im=new Image()
im.referrerPolicy='no-referrer'
im.decoding='async'
im.onload=im.onerror=resolve
im.src=src
setTimeout(resolve,15000)
})
}
}
await Promise.all(Array.from({length:3},load))
}
function onlyPreview(){return state.items.length>0&&state.items.every(x=>x.preview)}
function postEvidence(x){
 const rows=x.xRows?.filter(row=>row.id&&Date.now()-row.at<7*86400000)||[]
 const evidence=rows.length?rows:(x.latestPosts||[])
 if(!evidence.length)return x.scope?'<p>'+esc(x.scope)+'</p>':''
 const handle=new URL(x.u).pathname.slice(1)
 return '<div class="postEvidence"><h3>Public post evidence</h3><small>'+esc(rows.length?'Last observed counts · grouped by publication date':'Latest visible posts · outside the 7-day window')+'</small>'+evidence.map(row=>{
 let url=row.url
 if(x.n==='X'&&/^\d{15,22}$/.test(row.id)&&/^[a-zA-Z0-9_]{1,15}$/.test(handle))url='https://x.com/'+handle+'/status/'+row.id
 if(!url||!/^https:\/\/(?:www\.)?(?:x\.com|linkedin\.com|reddit\.com|youtube\.com|threads\.com)\//.test(url))return ''
 return '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer"><b>'+esc(new Date(row.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}))+'</b><span>'+['views','likes','replies','reposts','score'].filter(k=>row[k]!=null).map(k=>displayMetric(row[k])+' '+metricLabel(x.n,k).toLowerCase()).join(' · ')+'</span></a>'
 }).join('')+'</div>'+(x.scope?'<p>'+esc(x.scope)+'</p>':'')
}
function previewDetails(i){
let x=state.items[i]
if(x.shot){
 analysisAccount=x.u
 return modal('X · '+x.shot.days+' days',shotDetails(x.shot)+'<p>Paste your X profile link on Card to refresh.</p><button class="danger" type="button" onclick="removeItem('+i+')">Remove platform</button>')
}
modal(esc(x.n)+' preview','<p>'+ (xSample(x)?'Visible posts only · Partial activity':x.reachOnly?x.a?.toLocaleString()+' visible followers · reach estimate.':'No verified engagement available.')+'</p>'+postEvidence(x)+'<button class="border full" type="button" onclick="openMedia('+i+')">View snapshot</button><br><button type="button" class="danger" onclick="removeItem('+i+')">Remove platform</button>')
}
