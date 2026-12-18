const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const icons={"X": "x", "LinkedIn": "linkedin", "GitHub": "github", "Instagram": "instagram", "YouTube": "youtube", "GitLab": "gitlab", "Threads": "threads", "TikTok": "tiktok", "Facebook": "facebook", "Bluesky": "bluesky", "Reddit": "reddit", "Twitch": "twitch", "Pinterest": "pinterest", "Snapchat": "snapchat", "WhatsApp": "whatsapp", "Telegram": "telegram", "Discord": "discord", "Mastodon": "mastodon", "WeChat": "wechat", "LINE": "line", "VK": "vk", "Weibo": "", "Tumblr": "tumblr", "Quora": "quora", "Medium": "medium", "Substack": "substack", "Patreon": "patreon", "Ko-fi": "kofi", "Buy Me a Coffee": "buymeacoffee", "Behance": "behance", "Dribbble": "dribbble", "Figma": "figma", "Vimeo": "vimeo", "Dailymotion": "dailymotion", "SoundCloud": "soundcloud", "Spotify": "spotify", "Bandcamp": "bandcamp", "Mixcloud": "mixcloud", "Apple Music": "applemusic", "Stack Overflow": "stackoverflow", "LeetCode": "leetcode", "HackerRank": "hackerrank", "Codeforces": "codeforces", "CodeChef": "codechef", "CodePen": "codepen", "CodeSandbox": "codesandbox", "Bitbucket": "bitbucket", "Kaggle": "kaggle", "DEV Community": "devdotto", "Hashnode": "hashnode", "Hacker News": "", "Replit": "replit", "npm": "npm", "Docker": "docker", "Hugging Face": "huggingface", "Product Hunt": "producthunt", "Goodreads": "goodreads", "Letterboxd": "letterboxd", "Strava": "strava", "Steam": "steam", "Flickr": "flickr", "Unsplash": "unsplash", "500px": "500px", "DeviantArt": "deviantart", "ArtStation": "artstation", "Blogger": "blogger", "WordPress": "wordpress", "Notion": "notion", "Linktree": "linktree", "Kick": "kick", "Rumble": "rumble", "Douyin": "", "Bilibili": "bilibili", "Xiaohongshu": "xiaohongshu", "DLive": "", "Signal": "signal", "Viber": "viber", "Skype": "", "Clubhouse": "clubhouse", "BeReal": "bereal", "Lemmy": "lemmy", "Discourse": "discourse", "Stack Exchange": "stackexchange", "Codewars": "codewars", "freeCodeCamp": "freecodecamp", "Topcoder": "topcoder", "Exercism": "exercism", "GitBook": "gitbook", "SourceForge": "sourceforge", "ResearchGate": "researchgate", "ORCID": "orcid", "Academia.edu": "", "Google Scholar": "googlescholar", "Coursera": "coursera", "Udemy": "udemy", "Gumroad": "gumroad", "Etsy": "etsy", "Shopify": "shopify", "OnlyFans": "onlyfans", "Wattpad": "wattpad", "Tidal": "tidal", "Last.fm": "lastdotfm", "Yelp": "yelp", "Tripadvisor": "tripadvisor", "Roblox": "roblox", "Xbox": "", "PlayStation": "playstation", "Personal website": "", "Other": ""},snapshot={"amount":1.0,"base":"USD","date":"2026-12-16","rates":{"AUD":1.5623,"BRL":5.7535,"CAD":1.4444,"CHF":0.87126,"CNY":6.7118,"CZK":22.906,"DKK":6.9841,"EUR":0.93423,"GBP":0.78368,"HKD":7.8343,"HUF":343.31,"IDR":18412,"ILS":3.3787,"INR":92.1,"ISK":127.62,"JPY":162.01,"KRW":1351.5,"MXN":19.8645,"MYR":4.181,"NOK":10.1238,"NZD":1.8739,"PHP":64.036,"PLN":4.1744,"RON":4.9954,"SEK":10.6208,"SGD":1.3027,"THB":33.99,"TRY":51.283,"ZAR":17.6734}};
function compactDollars(value){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:value<100?2:0}).format(value)}
const shareURL=username=>location.origin+'/leaderboard.html?u='+encodeURIComponent(username)
function rankCard(row,large=false){
 const mark=icons[row.platform],username=row.username||row.platform.toLowerCase()+'-'+row.handle
 const url=shareURL(username),change=row.previousWorth==null?null:row.worth-row.previousWorth
 const move=change==null?'New':change>0?'+'+compactDollars(change):change<0?'−'+compactDollars(-change):'Stable'
 return '<article class="miniRankCard '+(large?'largeRank':'')+'" style="--rankHue:'+((row.rank*57+230)%360)+'"><div class="miniRankTop"><span class="rankIcon">'+(mark?'<img src="icons/'+mark+'.svg" alt="">':esc(row.platform[0]))+'</span><span class="rankChip">#'+row.rank.toString().padStart(2,'0')+'</span></div><div class="rankUser"><a href="'+esc(url)+'">@'+esc(username)+'</a><small>'+esc(row.platform)+' · '+esc(row.status==='stale'?'Last known data':row.scope)+'</small></div><strong class="miniRankPrice">'+compactDollars(row.worth)+'</strong><div class="rankCardBottom"><small>Monthly estimate · '+esc(move)+'</small><button type="button" class="rankShare" data-share="'+esc(url)+'">Share</button></div></article>'
}
async function copyShare(button){
 const url=button.dataset.share
 try{await navigator.clipboard.writeText(url);button.textContent='Copied!'}catch{window.prompt('Copy your shareable card link',url)}
}
document.addEventListener('click',event=>{const btn=event.target.closest('[data-share]');if(btn)copyShare(btn)})
let rankBusy=false
async function loadRankings(){
 if(rankBusy)return
 rankBusy=true;$('#rankReload').disabled=true
 try{
  const selected=new URL(location.href).searchParams.get('u')
  const response=await fetch('/api/leaderboard'+(selected?'?username='+encodeURIComponent(selected):''),{cache:'no-store'})
  if(!response.ok)throw Error('Leaderboard unavailable')
  const {rows,profile}=await response.json()
  const shared=$('#sharedRank')
  shared.hidden=!selected
  if(selected){
   shared.innerHTML=profile?'<div class="sharedHeading"><span>RANK CARD</span><h2>Look who’s on the board.</h2></div>'+rankCard(profile,true)+'<p class="sharedMessage">Every contribution counts. Keep showing up, creating and leveling up.</p><a class="publicProfile" href="'+esc(profile.url)+'" target="_blank" rel="noopener noreferrer">View public profile</a>':'<p>That username has not joined the board yet.</p>'
  }
  $('#rankRows').innerHTML=rows.length?'<div class="rankGrid">'+rows.map(row=>rankCard(row)).join('')+'</div>':'<div class="rankEmpty"><strong>Be the first on the board.</strong><p>Submit your public profile above to start the rankings.</p></div>'
 }catch{$('#rankRows').innerHTML='<div class="rankEmpty">The leaderboard is temporarily unavailable. Try again shortly.</div>'}
 finally{rankBusy=false;$('#rankReload').disabled=false}
}
$('#rankForm').addEventListener('submit',async event=>{
 event.preventDefault()
 const submit=$('#rankSubmit'),message=$('#rankMessage');submit.disabled=true;message.textContent='Measuring public activity…'
 try{
  const response=await fetch('/api/leaderboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:$('#rankUrl').value.trim()})})
  const result=await response.json()
  if(!response.ok)throw Error(result.error||'Public data unavailable')
  const link=shareURL(result.username)
  message.innerHTML='<strong>You made the board · Rank #'+result.rank+'</strong><br>Welcome, @'+esc(result.username)+'. Every public contribution counts. Keep creating and watch your rank grow.<br><a class="newRankLink" href="'+esc(link)+'">Open your rank card</a> <button type="button" class="rankShare" data-share="'+esc(link)+'">Copy share link</button>'
  await loadRankings()
 }catch(error){message.textContent=error.message||'Could not rank this profile.'}
 finally{submit.disabled=false}
})
loadRankings()
