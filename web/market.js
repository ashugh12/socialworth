const reportLink='https://collabstr.com/2026-influencer-marketing-report'
const payouts={YouTube:255,Instagram:193,TikTok:186,Twitch:127,Amazon:88,X:76}
const specialist={'Skilled trades':309,Education:307,Business:295,Entertainment:292,Outdoors:274}
const medianPayout=154
const WORTH_FACTOR=2.76
function inspectContent(documents){
const groups=categories.map(topic=>({topic,weight:0,hits:0,terms:new Set(),actions:0}))
let total=0,interactions=0,matched=0
for(const doc of documents){
let text=String(doc.text||'').slice(0,3500).replace(/<[^>]*>|https?:\/\/\S+/g,' ').toLowerCase()
let terms=Array.from(new Set(text.match(/[a-z]{3,}/g)||[]))
let signals=groups.map(()=>({s:0,words:[]}))
for(let w of terms){
let token=[w,w.replace(/s$/,''),w.replace(/ing$/,'')].find(t=>Object.hasOwn(lexicon,t))
if(!token)continue
let [k,strength]=lexicon[token];signals[k].s+=strength;signals[k].words.push(token)
}
let k=signals.reduce((i,x,j)=>x.s>signals[i].s?j:i,0)
let hit=signals[k],g=groups[k],actions=doc.actions||0
interactions+=actions
if(hit.s<8||signals.some((x,j)=>j!==k&&x.s===hit.s))continue
let weight=Math.min(3,hit.s/10)*(1+Math.min(2,Math.log10(1+actions)))*(doc.bio?.7:1)
g.weight+=weight;g.hits++;total+=weight;matched++;g.actions+=actions
hit.words.forEach(w=>g.terms.add(w))
}
let best=groups.sort((a,b)=>b.weight-a.weight)[0],share=best.weight/(total||1)
let ok=best.terms.size>=2&&share>=.35&&(best.hits>=2||best.terms.size>=3)
return {topic:ok?best.topic:null,terms:ok?[...best.terms].slice(0,5):[],docs:documents.length,hits:best.hits,matched,share,engaged:interactions?best.actions/interactions:null}
}
function shotSummary(shot) {
  const {likes,replies,reposts,impressions,views} = shot
  const actions = [likes,replies,reposts].filter(Number.isFinite)
  const events = actions.reduce((sum,n)=>sum+n,0)
  const reach = impressions ?? views
  const weighted = (likes??0) + 2*(replies??0) + 2*(reposts??0)
  const factor = 7/shot.days
  const activity = Math.sqrt(weighted*factor/300)
  const exposure = Math.sqrt((reach??0)*factor/10000)
  const performance = !actions.length ? exposure : reach==null ? activity : .7*activity+.3*exposure
  return {events:actions.length ? events : null, reach, engagement:Math.min(2.5,performance),
    rate:actions.length===3 && reach>0 ? 100*events/reach : null}
}

function quote(x){
let scan=x.scan||{},topic=scan.topic,base=payouts[x.n]||medianPayout
if(x.shot){
 const {engagement,events}=shotSummary(x.shot)
 return {raw:base*engagement*WORTH_FACTOR,base,engagement,actions:events,scan}
}
let comparable=specialist[topic]
let anchor=comparable?base*.75+comparable*.25:base
let actions=x.live?x.events:x.a*x.e/100
let active=x.live?Object.values(x.counts).filter(n=>n>0).length:null
let audience=x.a==null?1:Math.min(2,Math.pow((x.a+100)/(10000+100),.24))
let weekly=Math.min(2.5,Math.sqrt(Math.max(0,actions)/300))
let track=x.track,baseReach=Math.min(1,Math.sqrt((x.a||0)/10000)),sustained=null,context=''
if(track?.kind==='code'){
let {stars,forks,projects,active}=track
let adoption=Math.min(2,Math.log10(1+stars+2*forks)/3)
let output=Math.min(1,Math.sqrt(active/12))
sustained=.5*adoption+.3*output+.2*baseReach
context=projects+' personal projects checked, '+active+' active in 90 days, '+stars+' total stars and '+forks+(forks===1?' fork.':' forks.')+' Project activity is a portfolio signal, not audience engagement.'
}else if(track?.kind==='posts'){
sustained=.8*Math.min(2.5,Math.sqrt(track.reactions*7/30/300))+.2*baseReach
context=track.posts+' posts in 30 days with '+track.reactions.toLocaleString()+' observed reactions and replies, including the current week.'
}
let engagement=sustained===null?weekly:.6*weekly+.4*sustained
let consistency=active===null?1:.7+.3*active/7
let relevance=topic?.95+.15*scan.share+.1*(scan.engaged??.5):1
let sample=xSample(x)
if(sample){
 actions=sample.events
 active=new Set(x.xRows.filter(r=>Date.now()-r.at<604800000).map(r=>dayKey(new Date(r.at)))).size
 consistency=.7+.3*active/7
 let actionFactor=Math.sqrt(((sample.likes||0)+2*(sample.replies||0)+2*(sample.reposts||0)+Math.max(0,sample.score||0))/sample.posts/300)
 let viewFactor=Math.sqrt((sample.views||0)/sample.posts/10000)
 engagement=Math.min(2.5,sample.hasActions&&sample.views!=null?.7*actionFactor+.3*viewFactor:sample.hasActions?actionFactor:viewFactor)
}
let raw=(sample?base*audience*engagement*consistency:x.reachOnly?base*audience:anchor*audience*engagement*consistency*relevance)*WORTH_FACTOR
return {context,weekly,sustained,base,anchor,comparable,topic,scan,actions,active,audience,engagement,consistency,relevance,raw}
}
function portfolio(){
let q=state.items.filter(x=>!x.preview).map(x=>({...quote(x),x})).sort((a,b)=>b.raw-a.raw)
let lead=q[0]?.raw||0,extra=q.slice(1).reduce((s,y)=>s+y.raw,0)
let discount=extra?Math.min(.25,.5*lead/extra):0
q.forEach((y,i)=>y.contribution=y.raw*(i?discount:1))
let mid=q.reduce((s,y)=>s+y.contribution,0)*(state.deals||1)
let broad=q.some(y=>!payouts[y.x.n]||!y.x.live||!y.topic||y.x.error)
let spread=q.some(y=>y.x.reachOnly)?.8:broad?.5:.3
return {q,mid,low:mid*(1-spread),high:mid*(1+spread),broad,spread}
}
function marketPanel(){
 const {q,mid,low,high}=portfolio(),topic=q.find(y=>y.topic)?.topic
 const count=state.items.length,measured=q.filter(y=>y.x.shot||y.x.live||xSample(y.x)).length
 const stateText=state.demo?'Sample estimate':q.some(y=>y.x.n==='X'&&xSample(y.x))?'Includes visible X posts':q.some(y=>y.x.shot)?'Based on saved totals':state.items.some(x=>x.reachOnly||x.preview)?'Partial public data':'Public activity estimate'
 const contributions=q.slice(0,4).map(({x,contribution})=>{
   const amount=contribution*(state.deals||1),share=mid>0?amount/mid*100:0,logo=icons[x.n]
   return '<div class="contribution"><span class="miniBrand">'+(logo?'<img src="icons/'+logo+'.svg" alt="">':esc(x.n[0]))+'</span><div><span>'+esc(x.n)+'</span><div class="shareTrack"><i style="width:'+share+'%"></i></div></div><b>'+money(amount)+'</b></div>'
 }).join('')
 $('#market').innerHTML='<div class="row"><h2>Monthly worth</h2><button onclick="explain()">Breakdown</button></div><div class="marketHero"><small>Estimated monthly sponsorships</small><div class="mainprice">'+(q.length?money(mid):'—')+'</div><span class="estimateRange">'+(q.length?money(low)+' – '+money(high):'Add a profile with public data')+'</span><small>'+esc(stateText)+'</small></div><div class="marketCoverage"><span>'+(state.demo?'Sample profiles <b>'+count+'</b>':'Accounts with activity <b>'+measured+' / '+count+'</b>')+'</span><span>'+esc(topic||'')+'</span></div><h3>Platform contribution</h3><div class="contributions">'+(contributions||'<p class="muted">No measured accounts yet</p>')+'</div>'
}
function explain(){
let {q,mid,low,high,broad,spread}=portfolio()
modal('Market analysis','<div class="mainprice">'+(q.length?money(mid):'Insufficient data')+'</div><small>'+esc(state.currency)+' / month · '+(state.deals||1)+' sponsored package'+(state.deals>1?'s':'')+'</small><p>'+(q.length?money(low)+' – '+money(high)+' · ±'+Math.round(spread*100)+'% pricing scenario':'Add a profile with public activity.')+'</p>'+q.map(({x,scan,topic,base,comparable,anchor,actions,active,audience,engagement,consistency,relevance,contribution},i)=>x.shot?
 '<details open><summary>X · '+money(contribution*(state.deals||1))+'</summary><p>'+x.shot.days+' days · X Analytics screenshot</p>'+shotDetails(x.shot)+'<p>'+money(base)+' starting rate × '+engagement.toFixed(2)+' performance factor. We use the weekly average of the captured totals.</p></details>':'<details '+(i===0?'open':'')+'><summary>'+esc(x.n)+' · '+money(contribution*(state.deals||1))+'</summary><p>'+esc(x.u)+'</p><dl>'+[
['Topic',topic||'Unclassified'],['Audience',x.a==null?'—':x.a.toLocaleString()],...(xSample(x)?[['Visible posts · 7d',xSample(x).posts],['Interactions',xSample(x).hasActions?actions:'Unavailable'],[metricLabel(x.n,'views'),displayMetric(xSample(x).views)],['Impression source',x.n==='X'?'Public view count':'Unavailable'],['Basis','Partial public sample · '+(x.xSource||'Screenshot OCR')],['Per post',xSample(x).hasActions&&xSample(x).views!=null?'70% actions · 30% views':xSample(x).hasActions?'Observed interactions':'Public video views'],['Weights','Replies & reposts ×2']]:[[x.reachOnly?'Engagement':x.live?'Interactions · 7 days':'Engaged followers',x.reachOnly?'Unavailable':Math.round(actions).toLocaleString()],...(x.reachOnly?[['Lifetime posts',x.totalPosts?.toLocaleString()??'—'],['Estimate basis','Reach only · '+(x.xSource||'public snapshot')],['Impressions','Unavailable']]:[])]),...(active==null?[]:[['Active days',active+' / 7']]),...(x.track?.kind==='code'?[['Active projects · 90 days',x.track.active+' / '+x.track.projects],['Stars · Forks',x.track.stars+' · '+x.track.forks]]:x.track?[['Posts · 30 days',x.track.posts],['Reactions · 30 days',x.track.reactions.toLocaleString()]]:[]),[payouts[x.n]?'Platform average':'Market proxy',money(base)],...(comparable?[['Niche average',money(comparable)]]:[]),...(x.reachOnly?[['Audience factor',audience.toFixed(2)+'×']]:[['Topic multiplier',relevance.toFixed(2)+'×'],['Performance',engagement.toFixed(2)+'×'],['Audience factor',audience.toFixed(2)+'×'],['Consistency',consistency.toFixed(2)+'×']])].map(([k,v])=>'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+postEvidence(x)+(topic?'<p><b>'+scan.hits+' of '+scan.docs+' matched</b><br>'+scan.terms.map(esc).join(' · ')+'</p>':'')+'</details>').join('')+'<button class="border full" type="button" onclick="help()">Method & sources</button>')
}
function help(){
 modal('How to use Socialworth', `
 <ol class="guide">
 <li><b>Add a profile</b><p>Paste your public profile link. We capture X automatically.</p></li>
 <li><b>Check Insights</b><p>Review your activity and estimated monthly sponsorship value. A dash means data is missing.</p></li>
 <li><b>Save your card</b><p>Pick a style. Open Studio to save an image or animation.</p></li>
 </ol>
 <details><summary>How we estimate worth</summary>
 <p>We start with <a href="${reportLink}" target="_blank" rel="noopener">Collabstr rates</a> or a $154 fallback. The estimate is a pricing scenario, not personal wealth.</p>
 <p>For X, we use visible posts from the last seven days. Interactions count for 70% and post views for 30%. Replies and reposts count twice as much as likes. We adjust for followers and active days.</p>
 <p>Public samples use visible posts, audience and active days. Other profiles can include topic and project history. Additional accounts add 25% each, capped together at half the leading rate. Uncertainty ranges from ±30% to ±80%.</p></details>
 <details><summary>Where your data goes</summary><p>Screenshots are read in your browser. Public links may go to Thum.io and, outside X, Jina Reader. The public leaderboard checks links separately.</p></details>
 <button type="button" class="primary full" onclick="dialog.close();location.hash='card'">Go to card</button>`)
}

function platformSupport(){
 const groups=[
  {title:'Public activity tested',tone:'good',rows:[['X','Automatic screenshot · views, likes, replies and reposts'],['LinkedIn','Public posts, reactions and comments · varies by profile'],['YouTube','Subscribers and public video views'],['Threads','Likes, replies and reposts · partial'],['Bluesky','Followers, likes, replies, reposts and quotes'],['GitHub','Followers, repository stars, forks and activity']]},
  {title:'Public feed available',tone:'good',rows:[['GitLab','Projects, stars, forks and repository events'],['Mastodon','Followers, favourites, boosts and replies'],['DEV Community','Article reactions and comments']]},
  {title:'Limited public data',tone:'limited',rows:[['TikTok','Followers and lifetime likes · recent views unavailable'],['Instagram','Public follower count when visible · login may be required'],['Reddit','Public posts when accessible · tested profile restricted']]},
  {title:'Preview only',tone:'neutral',rows:[['Facebook','Public image preview'],['Other supported URLs','Public page screenshot and available profile images']]}
 ]
 modal('Supported platforms','<p class="supportIntro">Paste a public profile URL. Missing metrics appear as —.</p>'+groups.map(group=>'<section class="supportGroup"><h3><span class="supportStatus '+group.tone+'"></span>'+group.title+'</h3>'+group.rows.map(([name,description])=>'<div class="supportRow"><span class="miniBrand">'+(icons[name]?'<img src="icons/'+icons[name]+'.svg" alt="">':icon('globe'))+'</span><div><b>'+esc(name)+'</b><small>'+esc(description)+'</small></div></div>').join('')+'</section>').join(''))
}
