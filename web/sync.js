let showHistory=false,busy=false,lastTry=0
const providers={'github.com':'GitHub','gitlab.com':'GitLab','bsky.app':'Bluesky','mastodon.social':'Mastodon','dev.to':'DEV Community'}
const manualHosts={'x.com':'X','twitter.com':'X','linkedin.com':'LinkedIn','instagram.com':'Instagram','facebook.com':'Facebook','youtube.com':'YouTube','threads.net':'Threads','threads.com':'Threads','tiktok.com':'TikTok','reddit.com':'Reddit'}
function parseLink(raw){
let u
try{u=new URL(/^https?:\/\//i.test(raw)?raw:'https://'+raw)}catch{}
if(!u||!u.hostname.includes('.')||u.username||u.password||u.port||!/^[a-z0-9.-]+$/i.test(u.hostname))throw Error('Paste a public profile URL, including the site name.')
let host=u.hostname.replace(/^www\./,''),n=providers[host],p=u.pathname.split('/').filter(Boolean),id=p[0]
if(!n)return {n:manualHosts[host]||'Other',u:'https://'+host+u.pathname,a:'',e:''}
if(host==='bsky.app'&&id==='profile')id=p.shift()&&p[0]
if(host==='mastodon.social')id=id?.replace(/^@/,'')
if(p.length!==1||!id||!/^[a-z0-9_][a-z0-9_.-]{0,249}$/i.test(id))throw Error('Use a '+n+' profile URL, without a post or project path.')
return {n,id,u:'https://'+host+'/'+(host==='bsky.app'?'profile/':host==='mastodon.social'?'@':'')+id,live:true}
}
async function get(url){
let r
try{r=await fetch(url,{signal:AbortSignal.timeout(15000),credentials:'omit',cache:'no-cache'})}catch{throw Error('Could not reach the public feed. Check your connection or retry later.')}
if(!r.ok)throw Error(r.status===404?'Public profile or feed not found.':r.status===429||r.status===403?'Public access restricted or rate limit reached. Try later.':'Public feed unavailable ('+r.status+').')
return r.json()
}
function dayKey(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
async function readProfile(item){
let docs=[],track=null,images=[],metrics=null
function note(text,actions=0,bio=false){if(text?.trim())docs.push({text,actions,bio})}
function recent(date,text,actions){
if(Date.now()-Date.parse(date)<30*86400000){
note(text,actions)
track??={kind:'posts',posts:0,reactions:0}
track.posts++;track.reactions+=actions
}}
function codeTrack(repos){
track={kind:'code',projects:repos.length,stars:0,forks:0,active:0}
for(let r of repos){
images.push(r.avatar_url);track.stars+=r.stargazers_count??r.star_count??0
track.forks+=r.forks_count||0
if(Date.now()-Date.parse(r.pushed_at||r.last_activity_at)<90*86400000)track.active++
note([r.name,r.description,r.language,...r.topics||[]].join(' '), (r.stargazers_count??r.star_count??0)+(r.forks_count||0))
}
}
let {id,n}=item,profile,a=null,scope,counts=Object.fromEntries(days().map(d=>[d.k,0]))
function observed(time,values){
 let at=Date.parse(time)
 if(!Number.isFinite(at)||at>Date.now()||Date.now()-at>=7*86400000)return
 metrics??={posts:0}
 metrics.posts++
 for(const [key,value] of Object.entries(values))if(Number.isFinite(value))metrics[key]=(metrics[key]||0)+value
}
function count(time,v=1){let k=dayKey(new Date(time));if(Object.hasOwn(counts,k)&&Number.isFinite(v))counts[k]+=v}
if(n==='GitHub'){
let base='https://api.github.com/users/'+id
let [person,repos]=await Promise.all([get(base),get(base+'/repos?sort=updated&per_page=100')])
images.push(person.avatar_url);note(person.bio,0,true);profile=person.name||person.login;a=person.followers
let original=repos.filter(r=>!r.fork&&r.owner.id===person.id);codeTrack(original);let picks=original.slice(0,3)
await Promise.all(picks.map(async r=>{

let events=await get('https://api.github.com/repos/'+encodeURIComponent(person.login)+'/'+encodeURIComponent(r.name)+'/events?per_page=100')
for(let e of events)if(e.actor?.id!==person.id&&['WatchEvent','ForkEvent','IssueCommentEvent','PullRequestReviewCommentEvent','CommitCommentEvent'].includes(e.type))count(e.created_at)
}))
scope='Stars, forks and comments by other accounts. Up to 100 public events per recently updated non-fork repository. Repositories checked: '+(picks.map(x=>x.name).join(', ')||'none')+'.'
}else if(n==='GitLab'){
let base='https://gitlab.com/api/v4/',person=(await get(base+'users?username='+id)).find(x=>x.username.toLowerCase()===id.toLowerCase())
if(!person)throw Error('GitLab user not found.')
images.push(person.avatar_url);profile=person.name||id
let original=(await get(base+'users/'+person.id+'/projects?per_page=100&order_by=last_activity_at')).filter(r=>r.namespace?.path?.toLowerCase()===id.toLowerCase());codeTrack(original);let picks=original.slice(0,3)
await Promise.all(picks.map(async r=>{

for(let e of await get(base+'projects/'+r.id+'/events?per_page=100'))if(e.author_id!==person.id&&['commented on','opened','created','approved','accepted'].includes(e.action_name)&&['Note','Issue','MergeRequest','DiffNote'].includes(e.target_type))count(e.created_at)
}))
scope='External comments, issue and merge request activity from up to 100 events per recently active personal project. Projects checked: '+(picks.map(x=>x.name).join(', ')||'none')+'.'
}else if(n==='Bluesky'){
let base='https://public.api.bsky.app/xrpc/app.bsky.',person=await get(base+'actor.getProfile?actor='+id)
images.push(person.avatar,person.banner);profile=person.displayName||person.handle;a=person.followersCount
metrics={posts:0,likes:0,replies:0,reposts:0,quotes:0};note(person.description,0,true);let {feed}=await get(base+'feed.getAuthorFeed?actor='+id+'&limit=100')
for(let {post,reason} of feed)if(!reason&&post.author.did===person.did){observed(post.record.createdAt,{likes:post.likeCount||0,replies:post.replyCount||0,reposts:post.repostCount||0,quotes:post.quoteCount||0});let embed=post.embed?.media||post.embed;images.push(embed?.images?.map(i=>i.fullsize||i.thumb),embed?.external?.thumb,embed?.thumbnail);count(post.record.createdAt,(post.likeCount||0)+(post.replyCount||0)+(post.repostCount||0)+(post.quoteCount||0));recent(post.record.createdAt,post.record.text,(post.likeCount||0)+(post.replyCount||0)+(post.repostCount||0)+(post.quoteCount||0))}
scope='Likes, replies, reposts and quotes on original posts and replies in the latest 100 feed items, grouped by publication date.'
}else if(n==='Mastodon'){
let base='https://mastodon.social/api/v1/accounts/',person=await get(base+'lookup?acct='+id)
metrics={posts:0,likes:0,replies:0,reposts:0};images.push(person.avatar_static,person.header_static);note(person.note,0,true);profile=person.display_name||id;a=person.followers_count
for(let post of await get(base+person.id+'/statuses?limit=40'))if(!post.reblog){observed(post.created_at,{likes:post.favourites_count,replies:post.replies_count,reposts:post.reblogs_count});images.push(post.media_attachments?.map(m=>m.type==="image"?m.url:m.preview_url));count(post.created_at,post.favourites_count+post.reblogs_count+post.replies_count);recent(post.created_at,post.content,post.favourites_count+post.reblogs_count+post.replies_count)}
scope='Favourites, boosts and replies on original posts from the latest 40 statuses, grouped by publication date.'
}else if(n==='DEV Community'){
let base='https://dev.to/api/',person=await get(base+'users/by_username?url='+id)
metrics={posts:0,likes:0,replies:0};images.push(person.profile_image);note(person.summary,0,true);profile=person.name||id
for(let post of await get(base+'articles?username='+id+'&per_page=100')){observed(post.published_at||post.published_timestamp,{likes:post.public_reactions_count,replies:post.comments_count});images.push(post.cover_image||post.social_image);count(post.published_at||post.published_timestamp,post.public_reactions_count+post.comments_count);recent(post.published_at||post.published_timestamp,[post.title,post.description,post.tags].join(' '),post.public_reactions_count+post.comments_count)}
scope='Reactions and comments on up to 100 articles, grouped by publication date.'
}else throw Error('Unsupported feed.')
let scan=inspectContent(docs)
if(!scan.topic&&n==='GitHub'&&track.projects){
try{
let project=await get('https://api.github.com/users/'+id+'/repos?sort=pushed&per_page=6')
let candidate=project.find(r=>!r.fork)
if(candidate){
let langs=await get('https://api.github.com/repos/'+encodeURIComponent(id)+'/'+encodeURIComponent(candidate.name)+'/languages')
note(Object.keys(langs).join(' '))
scan=inspectContent(docs)
}
}catch{}
}
return {...item,images:imageList(images),track,scan,metrics,profile:profile.trim().slice(0,44)||id,a:a??null,e:0,counts,events:Object.values(counts).reduce((s,v)=>s+v,0),scope,checked:new Date().toISOString(),error:''}
}
function fresh(name){state.demo=false;state.items=[];state.name=name;state.log={};state.history=[]}
function daily(k){
let nums=state.items.filter(x=>x.live).map(x=>x.counts[k]).filter(Number.isFinite)
for(let x of state.items){let n=xSample(x)?.counts[k];if(n!=null)nums.push(n)}
if(state.log?.[k]!=null)nums.push(state.log[k])
return nums.length?nums.reduce((a,b)=>a+b,0):undefined
}
function remember(){
if(state.items.some(x=>x.live&&x.track===undefined&&!x.error))return
if(state.items.length&&state.items.every(x=>x.preview))return
if(state.demo||(!state.items.length&&!state.history?.length))return
state.history??=[]
let last=state.history.at(-1),v=+sum().toFixed(2),now=Date.now()
if(!last||last.v!==v||(dayKey(new Date(last.time))!==dayKey(new Date(now))&&state.items.every(x=>!x.live||dayKey(new Date(x.checked))===dayKey(new Date(now)))))state.history.push({time:now,v})
state.history=state.history.slice(-1000)
}
function setBusy(on,msg){
busy=on;$('#notice').textContent=msg;$('#go').disabled=on;$('#refresh').disabled=on;$('#url').placeholder=on?'Paste another profile link':'Paste your profile link'
$('#go').textContent=on?'Checking…':'Check profile';if(!on)queueMicrotask(nextProfile)
}
function addChoice(){$('#url').focus();$('#url').scrollIntoView({block:'center',behavior:'smooth'})}
function details(i){
let x=state.items[i]
modal(esc(x.n)+' activity','<p><b>'+x.events.toLocaleString()+' interactions in 7 days</b><br>'+esc(x.scope)+'</p><p>Last checked '+new Date(x.checked).toLocaleString()+'</p><p>'+esc(x.error||'')+'</p><button type="button" class="primary full" onclick="dialog.close();refreshAll()">Sync now</button><br><button type="button" class="danger" onclick="removeItem('+i+')">Remove platform</button>')
}
async function refreshAll(){
if(busy||state.demo)return
let live=state.items.filter(x=>x.live),publicX=state.items.filter(x=>structuredSocialPlatforms.has(x.n)&&(x.preview||x.reachOnly))
if(!live.length&&!publicX.length)return
lastTry=Date.now();setBusy(true,'Refreshing public accounts…')
let errors=[]
for(let item of live){
try{Object.assign(item,await readProfile(item))}catch(e){item.error=e.message;errors.push(item.n+' · '+e.message)}
}
for(const item of publicX){try{
 const message=await importPublic(canonical(parseLink(item.u)))
 if(item.n==='X'&&!message?.startsWith('X \u00b7'))errors.push(message)
}catch(e){errors.push(item.n+' · Public scan unavailable')}}
render();setBusy(false,errors.length?'Showing last known data for failed checks. '+errors.join(' '):'Checked '+(live.length+publicX.length)+' public account'+(live.length+publicX.length===1?'':'s')+' at '+new Date().toLocaleTimeString())
}
function boot(){
restorePages()
$('#lookup').onsubmit=e=>{e.preventDefault();checkLink()}
$('#url').onpaste=e=>{let str=e.clipboardData?.getData('text/plain')?.trim();if(str){e.preventDefault();$('#url').value=str;checkLink()}}
function auto(){if(Date.now()-lastTry>1800000&&!document.hidden&&!dialog.open&&!state.demo&&state.items.some(x=>(structuredSocialPlatforms.has(x.n)&&x.reachOnly&&Date.now()-Date.parse(x.checked)>1800000)||x.live&&(!x.scan||x.track===undefined||Date.now()-Date.parse(x.checked)>1800000)))refreshAll()}
setInterval(auto,60000);document.addEventListener('visibilitychange',auto);auto()
}
function switchTab(on){showHistory=on;panel()}
function panel(){
let has=state.items.some(x=>x.live||structuredSocialPlatforms.has(x.n)&&(x.preview||x.reachOnly))
$('#refresh').hidden=!has
$('#mine').textContent=state.demo?'Sample card':'My card'
$('#eng').setAttribute('aria-pressed',!showHistory);$('#hist').setAttribute('aria-pressed',showHistory)
$('#pen').hidden=showHistory
$('#analysisControls').hidden=showHistory
$('#chartControls').hidden=showHistory
$('#trend').hidden=!showHistory;$('#graph').hidden=showHistory
if(!showHistory){
analytics()
if(has&&state.items.some(x=>x.error))$('#period').textContent+=' · Partial sync'
return
}
let t=Date.now(),data=state.demo?[.78,.85,.81,.9,.97,.95,1].map(r=>r*sum()).map((v,i)=>({time:t-(6-i)*86400000,v})):(state.history||[])
let values=data.map(d=>d.v),diff=values.at(-1)-values[0]
$('#period').textContent=state.demo?'Last 7 days · Sample':'Monthly estimate · '+data.length+' observations'
$('#stats').innerHTML='<b>'+(onlyPreview()?'—':money(sum()))+'</b> '+(data.length>1?(diff>0?'+':'')+money(diff)+' since first check':state.currency)
let el=$('#trend')
if(data.length<2){el.innerHTML='<p>'+(data.length?'First estimate saved. Check back tomorrow.'+(state.previousHistory?.length?'<br><button onclick="historyList()">View earlier estimates</button>':''):'Check your first profile to start tracking your worth.')+'</p>';return}
let min=Math.min(...values),max=Math.max(...values),xy=data.map(({time,v})=>[6+388*(time-data[0].time)/Math.max(1,data.at(-1).time-data[0].time),max===min?55:100-90*(v-min)/(max-min)]),points=xy.map(p=>p.join(',')).join(' ')
let stamp=i=>new Date(data[i].time).toLocaleDateString('en',{month:'short',day:'numeric'})
el.innerHTML='<svg viewBox="0 0 400 115" preserveAspectRatio="none" role="img" aria-label="Monthly worth history"><defs><linearGradient id="water" x2="0" y2="1"><stop stop-color="#949494" stop-opacity=".28"/><stop offset="1" stop-color="#949494" stop-opacity=".02"/></linearGradient></defs><polygon fill="url(#water)" points="6,115 '+points+' 394,115"/><polyline points="'+points+'" stroke="#bd9aff" stroke-width="3" stroke-linejoin="round" fill="none"/>'+xy.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="4" fill="#cbfa65" stroke="#141219"><title>'+new Date(data[i].time).toLocaleString()+' · '+money(data[i].v)+'</title></circle>').join('')+'</svg><div class="row"><span>'+stamp(0)+'</span><button onclick="historyList()">View entries</button><span>'+stamp(data.length-1)+'</span></div>'
}
function historyList(){
let t=Date.now(),d=state.demo?[.78,.85,.81,.9,.97,.95,1].map(r=>r*sum()).map((v,i)=>({time:t-(6-i)*86400000,v})):state.history
modal(state.demo?'Sample history':'Worth history',(!state.demo&&state.previousHistory?.length?'<details><summary>Earlier fixed-rate estimates</summary>'+[...state.previousHistory].reverse().map(x=>'<p>'+new Date(x.time).toLocaleString()+' · '+money(x.v)+'</p>').join('')+'</details>':'')+[...d].reverse().map(x=>'<p class="row">'+new Date(x.time).toLocaleString()+'<b>'+money(x.v)+'</b></p>').join(''))
}
