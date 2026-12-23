const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={"X": "x", "LinkedIn": "linkedin", "GitHub": "github", "Instagram": "instagram", "YouTube": "youtube", "GitLab": "gitlab", "Threads": "threads", "TikTok": "tiktok", "Facebook": "facebook", "Bluesky": "bluesky", "Reddit": "reddit", "Twitch": "twitch", "Pinterest": "pinterest", "Snapchat": "snapchat", "WhatsApp": "whatsapp", "Telegram": "telegram", "Discord": "discord", "Mastodon": "mastodon", "WeChat": "wechat", "LINE": "line", "VK": "vk", "Weibo": "", "Tumblr": "tumblr", "Quora": "quora", "Medium": "medium", "Substack": "substack", "Patreon": "patreon", "Ko-fi": "kofi", "Buy Me a Coffee": "buymeacoffee", "Behance": "behance", "Dribbble": "dribbble", "Figma": "figma", "Vimeo": "vimeo", "Dailymotion": "dailymotion", "SoundCloud": "soundcloud", "Spotify": "spotify", "Bandcamp": "bandcamp", "Mixcloud": "mixcloud", "Apple Music": "applemusic", "Stack Overflow": "stackoverflow", "LeetCode": "leetcode", "HackerRank": "hackerrank", "Codeforces": "codeforces", "CodeChef": "codechef", "CodePen": "codepen", "CodeSandbox": "codesandbox", "Bitbucket": "bitbucket", "Kaggle": "kaggle", "DEV Community": "devdotto", "Hashnode": "hashnode", "Hacker News": "", "Replit": "replit", "npm": "npm", "Docker": "docker", "Hugging Face": "huggingface", "Product Hunt": "producthunt", "Goodreads": "goodreads", "Letterboxd": "letterboxd", "Strava": "strava", "Steam": "steam", "Flickr": "flickr", "Unsplash": "unsplash", "500px": "500px", "DeviantArt": "deviantart", "ArtStation": "artstation", "Blogger": "blogger", "WordPress": "wordpress", "Notion": "notion", "Linktree": "linktree", "Kick": "kick", "Rumble": "rumble", "Douyin": "", "Bilibili": "bilibili", "Xiaohongshu": "xiaohongshu", "DLive": "", "Signal": "signal", "Viber": "viber", "Skype": "", "Clubhouse": "clubhouse", "BeReal": "bereal", "Lemmy": "lemmy", "Discourse": "discourse", "Stack Exchange": "stackexchange", "Codewars": "codewars", "freeCodeCamp": "freecodecamp", "Topcoder": "topcoder", "Exercism": "exercism", "GitBook": "gitbook", "SourceForge": "sourceforge", "ResearchGate": "researchgate", "ORCID": "orcid", "Academia.edu": "", "Google Scholar": "googlescholar", "Coursera": "coursera", "Udemy": "udemy", "Gumroad": "gumroad", "Etsy": "etsy", "Shopify": "shopify", "OnlyFans": "onlyfans", "Wattpad": "wattpad", "Tidal": "tidal", "Last.fm": "lastdotfm", "Yelp": "yelp", "Tripadvisor": "tripadvisor", "Roblox": "roblox", "Xbox": "", "PlayStation": "playstation", "Personal website": "", "Other": ""},snapshot={"amount":1.0,"base":"USD","date":"2026-12-16","rates":{"AUD":1.5623,"BRL":5.7535,"CAD":1.4444,"CHF":0.87126,"CNY":6.7118,"CZK":22.906,"DKK":6.9841,"EUR":0.93423,"GBP":0.78368,"HKD":7.8343,"HUF":343.31,"IDR":18412,"ILS":3.3787,"INR":92.1,"ISK":127.62,"JPY":162.01,"KRW":1351.5,"MXN":19.8645,"MYR":4.181,"NOK":10.1238,"NZD":1.8739,"PHP":64.036,"PLN":4.1744,"RON":4.9954,"SEK":10.6208,"SGD":1.3027,"THB":33.99,"TRY":51.283,"ZAR":17.6734}};
function compactDollars(value){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:value<100?2:0}).format(value)}
const shareURL=username=>location.origin+'/leaderboard.html?u='+encodeURIComponent(username)
const query=new URLSearchParams(location.search)
let selected=query.get('u')||''
let platform=query.get('platform')||''
let current=null
let revision=0
const tokenKey=name=>'socialworth-owner-'+name
const logo=name=>icons[name]?'<img src="icons/'+esc(icons[name])+'.svg" alt="">':''
const shareButton=name=>'<button type="button" class="rankShare" data-share="'+esc(shareURL(name))+'">Copy link</button>'
function nameTag(row){
 return '@'+esc(row.username)+(row.verified?' <span class="verified" aria-label="Verified" title="Verified ownership">✓</span>':'')
}
function rankCard(row,large=false){
 const url=shareURL(row.username)
 const label=large||!platform ? (row.accounts>1?row.accounts+' platforms':row.platform) : row.platform
 const status=row.status==='stale'?'Last known':large||!platform?'Global':'Platform'
 return `<article class="miniRankCard ${large?'largeRank':''}" style="--rankHue:${(row.rank*57+230)%360}">
  <div class="miniRankTop"><span class="rankIcon">${logo(row.platform)}</span><span class="rankChip">${status} #${row.rank}</span></div>
  <div class="rankUser"><a href="${esc(url)}">${nameTag(row)}</a><small>${esc(label)}</small></div>
  <strong class="miniRankPrice">${compactDollars(row.worth)}</strong>
  <div class="rankCardBottom"><small>Monthly</small>${shareButton(row.username)}</div></article>`
}
function showPerson(person){
 const area=$('#sharedRank')
 area.hidden=!selected
 if(!selected)return
 if(!person){area.textContent='Profile unavailable. Check the username.';return}
 const managed=person.verified&&localStorage.getItem(tokenKey(person.username))
 const action=managed?'Link a platform':person.verified?'Restore access':'Claim profile'
 const accounts=person.platforms.map(item=>`<a class="accountRank" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">
  <span class="rankIcon">${logo(item.platform)}</span><span>${esc(item.platform)} <b>#${item.platformRank}</b>
  <small>@${esc(item.handle)}${item.status==='stale'?' · Last known':''}</small></span><strong>${compactDollars(item.worth)}</strong></a>`).join('')
 area.innerHTML=rankCard(person,true)+`<section class="profileBreakdown"><h2>Platform ranks</h2>
  ${accounts}<p>${person.verified?'Verified profile':'Unclaimed · Verify your bio to choose a username.'}</p>
  <button id="manage" class="primary">${action}</button>
  ${managed?'<button id="restore">Restore access</button>':''}</section>`
 $('#manage').onclick=()=>startClaim(!!managed)
 if($('#restore'))$('#restore').onclick=()=>startClaim(false)
}
async function copyText(button,text){
 try{
  await navigator.clipboard.writeText(text)
  const prior=button.textContent
  button.textContent='Copied!'
  setTimeout(()=>button.textContent=prior,1800)
 }catch{window.prompt('Copy this text',text)}
}
document.addEventListener('click',event=>{
 const button=event.target.closest('[data-share]')
 if(button)copyText(button,button.dataset.share)
})
function updateQuery(){
 const url=new URL(location.href)
 for(const [key,value] of Object.entries({u:selected,platform})){
  if(value)url.searchParams.set(key,value)
  else url.searchParams.delete(key)
 }
 history.replaceState(null,'',url)
}
function showFilters(platforms){
 const bar=$('#filters')
 if(!bar.children.length){
  for(const name of ['',...platforms]){
   const button=document.createElement('button')
   button.type='button'
   button.dataset.platform=name
   button.innerHTML=logo(name)+esc(name||'Global')
   button.onclick=()=>{
    platform=name
    updateQuery()
    loadRankings()
   }
   bar.append(button)
  }
 }
 for(const button of bar.children)button.setAttribute('aria-pressed',String(button.dataset.platform===platform))
 $('#boardName').textContent=(platform||'Global')+' leaderboard'
 $('#basis').textContent=platform?'Ranked by full monthly value on '+platform+'.':
  'Your strongest account counts in full. Other verified accounts add 25% each, up to half the top value.'
}
async function loadConnectedX(ticket){
 const panel=$('#connectedXRankings');panel.hidden=Boolean(platform&&platform!=='X');if(panel.hidden)return
 try{
  const response=await fetch('/api/connected-x',{cache:'no-store'});if(!response.ok)throw Error()
  const {rows}=await response.json();if(ticket!==revision)return
  $('#connectedXRows').innerHTML=rows.length?rows.map(({username,worth},i)=>`<article class="miniRankCard" style="--rankHue:${(i*57+230)%360}"><div class="miniRankTop"><span class="rankIcon">${logo('X')}</span><span class="rankChip">#${i+1}</span></div><div class="rankUser"><a href="https://x.com/${esc(username)}" target="_blank" rel="noopener noreferrer">@${esc(username)}</a><small>Connected X</small></div><strong class="miniRankPrice">${compactDollars(worth)}</strong><div class="rankCardBottom"><small>Monthly estimate</small></div></article>`).join(''):'<p>No connected X scores yet.</p>'
 }catch{if(ticket===revision)$('#connectedXRows').textContent='Connected X rankings are temporarily unavailable.'}
}
async function loadRankings(){
 const ticket=++revision
 loadConnectedX(ticket)
 $('#rankReload').disabled=true
 const params=new URLSearchParams({username:selected,platform})
 try{
  const response=await fetch('/api/leaderboard?'+params,{cache:'no-store'})
  if(!response.ok)throw Error()
  const result=await response.json()
  if(ticket!==revision)return
  current=result.profile
  if(current&&selected!==current.username){selected=current.username;updateQuery()}
  showPerson(current)
  showFilters(result.platforms)
  $('#rankRows').innerHTML=result.rows.length?
   '<div class="rankGrid">'+result.rows.map(row=>rankCard(row)).join('')+'</div>':
   '<div class="rankEmpty"><strong>First place is open.</strong><p>Submit a public '+(platform?esc(platform)+' ':'')+'profile above.</p></div>'
 }catch{
  if(ticket===revision)$('#rankRows').textContent='Could not load rankings. Try refreshing.'
 }finally{if(ticket===revision)$('#rankReload').disabled=false}
}
async function post(data){
 const response=await fetch('/api/leaderboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
 const result=await response.json()
 if(!response.ok)throw Error(result.error||'Please try again.')
 return result
}
$('#rankReload').onclick=loadRankings
$('#rankForm').onsubmit=async event=>{
 event.preventDefault()
 const message=$('#rankMessage')
 $('#rankSubmit').disabled=true
 message.textContent='Measuring public activity…'
 try{
  const result=await post({url:$('#rankUrl').value.trim()})
  selected=result.username
  platform=result.platform
  updateQuery()
  message.textContent='You’re on the board! Global #'+result.rank+' · '+platform+' #'+result.platformRank
  await loadRankings()
  $('#sharedRank').scrollIntoView({behavior:'smooth',block:'center'})
 }catch(error){message.textContent=error.message}
 finally{$('#rankSubmit').disabled=false}
}
let claimVersion=0
$('#cancelClaim').onclick=()=>$('#claim').close()
function startClaim(attach){
 const person=current
 const primary=person.platforms.find(item=>item.primaryAccount)
 const version=++claimVersion
 const fields=$('#claimFields'),submit=$('#continueClaim'),status=$('#claimStatus')
 const dialog=$('#claim')
 let pending=null
 $('#claimTitle').textContent=attach?'Link a platform':person.verified?'Restore access':'Claim profile'
 fields.innerHTML=attach?
  '<label>Public profile link<input type="url" name="url" placeholder="https://…" required maxlength="250"></label><p>We’ll check your public bio before linking this account to @'+esc(person.username)+'.</p>':
  '<p>Verify @'+esc(primary.handle)+' on '+esc(primary.platform)+' with a temporary bio code.</p>'+
  (person.verified?'':'<label>Socialworth username<input name="username" placeholder="yourname" pattern="[A-Za-z0-9_]{3,24}" maxlength="24" required></label><small>3–24 letters, numbers or underscores. This becomes your permanent link.</small>')
 status.textContent=''
 submit.textContent='Get code'
 submit.disabled=false
 dialog.showModal()
 $('#claimForm').onsubmit=async event=>{
  event.preventDefault()
  const token=attach?localStorage.getItem(tokenKey(person.username)):undefined
  submit.disabled=true
  status.textContent='Checking profile…'
  try{
   if(!pending){
    const data=new FormData(event.target)
    const url=attach?data.get('url').trim():primary.url
    const username=data.get('username')||person.username
    const challenge=await post({action:'begin',attach,username,url,token})
    if(version!==claimVersion)return
    pending=challenge.requestId
    fields.innerHTML='<p>Add this code to the public bio of <b>@'+esc(challenge.handle)+'</b> on '+esc(challenge.platform)+'. Save it, then verify within 30 minutes.</p><button type="button" class="copyProof" data-share="'+esc(challenge.proof)+'">'+esc(challenge.proof)+'</button><small>Tap to copy. Remove the code after verification. Access is saved on this device.</small>'
    submit.textContent='Verify bio'
    status.textContent=''
   }else{
    const result=await post({action:'verify',requestId:pending,token})
    if(result.token)localStorage.setItem(tokenKey(result.username),result.token)
    selected=result.username
    platform=''
    updateQuery()
    dialog.close()
    await loadRankings()
    $('#rankMessage').textContent='Verified! You can remove the code from your bio.'
   }
  }catch(error){if(version===claimVersion)status.textContent=error.message}
  finally{if(version===claimVersion)submit.disabled=false}
 }
}
loadRankings()
