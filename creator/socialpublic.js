const structuredSocialPlatforms = new Set(['X','LinkedIn','Reddit','YouTube','Threads','TikTok','Instagram'])
function publicSocialUrl(item) {
  if (item.n==='LinkedIn') {const url=item.u.replace('https://linkedin.com/','https://www.linkedin.com/');return /\/company\//.test(url)?url+'/posts/':url}
  if (item.n==='Instagram') return item.u.replace('https://instagram.com/','https://www.instagram.com/')+'/'
  if (item.n==='YouTube') return item.u+'/videos'
  if (item.n==='Threads') return item.u.replace('threads.net','threads.com')
  return item.n==='Reddit' ? item.u.replace('https://reddit.com/','https://www.reddit.com/')+'/' : item.u
}
function publicDocument(html){
  if (html.length>3000000) throw Error('Public response too large')
  const template=document.createElement('template')
  template.innerHTML=html
  return template.content
}
function numericMetric(value){
  return typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null
}
function scanResult(audience, rows, content, note, extra={}){
  const now=Date.now()
  return {source:'Jina Reader',blocked:false,audience,xRows:rows.filter(r=>r.at<=now&&now-r.at<604800000),
    latestPosts:rows.slice(0,5),scan:inspectContent(content),note,...extra}
}
function parseLinkedIn(html,item){
  const root=publicDocument(html),profile=new URL(item.u).pathname.replace(/\/$/,'').toLowerCase()
  const matches=url=>{try{return new URL(url).pathname.replace(/\/$/,'').toLowerCase()===profile}catch{return false}}
  const entities=[]
  function visit(node){
    if(!node||typeof node!=='object')return
    if(node['@type'])entities.push(node)
    Object.values(node).forEach(visit)
  }
  for(let script of root.querySelectorAll('script[type="application/ld+json"]')){
    try{visit(JSON.parse(script.textContent))}catch{}
  }
  const identity=entities.find(e=>['Person','Organization'].includes(e['@type'])&&matches(e.url||e.mainEntityOfPage))
  let audience=null
  if(identity){
    const counters=[identity.interactionStatistic].flat().filter(Boolean)
    audience=numericMetric(counters.find(c=>String(c.interactionType).endsWith('FollowAction'))?.userInteractionCount)
  }
  if(audience===null&&profile.startsWith('/company/')){
    const description=root.querySelector('meta[name="description"]')?.getAttribute('content')||''
    const followers=description.match(/([\d,.]+) followers on LinkedIn/i)
    if(followers)audience=publicCount(followers[1])
  }
  const rows=[],content=[]
  const cards=[...root.querySelectorAll('.profile-activity-card, article, .main-feed-activity-card')]
  for(const post of entities.filter(e=>['DiscussionForumPosting','SocialMediaPosting'].includes(e['@type'])&&matches(e.author?.url))){
    const url=post.mainEntityOfPage,at=Date.parse(post.datePublished)
    if(typeof url!=='string'||!/^https:\/\/(?:www\.)?linkedin\.com\/posts\/[\w%.-]+$/i.test(url)||!Number.isFinite(at))continue
    const id=url.match(/activity-(\d+)/)?.[1]||url
    const card=cards.find(c=>c.getAttribute('data-activity-urn')==='urn:li:activity:'+id||[...c.querySelectorAll('a[href]')].some(a=>a.getAttribute('href').includes(id)))
    const reactions=[post.interactionStatistic].flat().filter(Boolean).find(c=>String(c.interactionType).endsWith('LikeAction'))
    const likes=numericMetric(reactions?.userInteractionCount)
    const replies=card?.querySelector('[data-num-comments]')?publicCount(card.querySelector('[data-num-comments]').getAttribute('data-num-comments')):null
    const image=imageFrom(post.image||post.associatedMedia||post.thumbnailUrl,'LinkedIn')||[...card?.querySelectorAll('img.lazy-load, img[class*="feed-card-media"], img[class*="feed-content"]')||[]].map(el=>filmImage(el.getAttribute('src')||el.getAttribute('data-delayed-url'),'LinkedIn')).find(Boolean)
    if(!rows.some(r=>r.id===id))rows.push({id,url,at,likes,replies,reposts:null,views:null,observed:Date.now(),text:excerpt(post.text||post.headline),image,...filmComment(post)})
    content.push({text:String(post.text||'').slice(0,3000)})
  }
  rows.sort((a,b)=>b.at-a.at)
  if(!identity&&audience===null&&!rows.length)throw Error('LinkedIn public profile unavailable')
  return scanResult(audience,rows.filter(r=>r.likes!=null||r.replies!=null),content,'LinkedIn public reactions and comments. Impressions are private.',{profile:identity?.name,filmPosts:filmItems(rows,'LinkedIn')})
}
function youtubeAge(label,now){
  if(/^(streamed |premiered )?today$/i.test(label))return now
  const match=label.match(/(?:^|\s)(\d+)\s*(minute|hour|day|week|month|year)s?\s+ago/i)
  if(!match)return null
  return now-Number(match[1])*({minute:60000,hour:3600000,day:86400000,week:604800000,month:2592000000,year:31536000000}[match[2].toLowerCase()])
}
function parseYouTube(html){
  const root=publicDocument(html)
  const script=[...root.querySelectorAll('script')].find(s=>/^\s*var ytInitialData\s*=/.test(s.textContent))
  if(!script)throw Error('YouTube public feed unavailable')
  let raw=script.textContent.trim().replace(/^var ytInitialData\s*=\s*/,'').replace(/;\s*$/,'')
  const data=JSON.parse(raw),rows=[],content=[],now=Date.now()
  let audience=null
  function walk(node){
    if(!node||typeof node!=='object')return
    if(typeof node.accessibilityLabel==='string'&&/subscribers/i.test(node.accessibilityLabel)&&audience===null){
      const m=node.accessibilityLabel.match(/([\d,.]+)\s*(million|thousand|billion|[KMB])?\s*subscribers/i)
      if(m)audience=publicCount(m[1]+(m[2]?.[0]?.toUpperCase()==='T'?'K':m[2]?.[0]?.toUpperCase()||''))
    }
    if(node.lockupViewModel?.contentId){
      const video=node.lockupViewModel,meta=video.metadata?.lockupMetadataViewModel
      const parts=meta?.metadata?.contentMetadataViewModel?.metadataRows?.flatMap(row=>row.metadataParts||[])||[]
      const view=parts.find(p=>/views/i.test(p.accessibilityLabel||'')),date=parts.find(p=>/ago|today/i.test(p.accessibilityLabel||''))
      const at=date?youtubeAge(date.accessibilityLabel,now):null,views=publicCount(view?.text?.content)
      if(/^[\w-]{11}$/.test(video.contentId)&&at!=null&&views!=null&&!rows.some(r=>r.id===video.contentId)){
        rows.push({id:video.contentId,url:'https://www.youtube.com/watch?v='+video.contentId,at,views,likes:null,replies:null,reposts:null,observed:now,approximate:true,text:meta.title?.content||''})
        content.push({text:meta.title?.content||''})
      }
    }
    Object.values(node).forEach(walk)
  }
  walk(data)
  if(audience===null&&!rows.length)throw Error('YouTube public data unavailable')
  rows.sort((a,b)=>b.at-a.at)
  return scanResult(audience,rows,content,'Public video views and subscribers. Counts and publication times may be rounded. Thumbnail impressions are private.',{filmPosts:rows})
}
function parseReddit(html,item){
  if(/blocked by network security|log in to your Reddit account|access denied/i.test(html))return {blocked:true,source:'Jina Reader',note:'Reddit restricted public access. Post insights and impressions require an authorized account.'}
  const root=publicDocument(html),handle=new URL(item.u).pathname.split('/').filter(Boolean).at(-1).toLowerCase()
  const rows=[],content=[]
  for(const post of root.querySelectorAll('shreddit-post')){
    if(post.getAttribute('author')?.toLowerCase()!==handle)continue
    const score=Number(post.getAttribute('score')),at=Date.parse(post.getAttribute('created-timestamp')),url=post.getAttribute('permalink')
    if(!post.hasAttribute('score')||!Number.isFinite(score)||!Number.isFinite(at)||!/^\/r\/[\w]+\/comments\/[\w]+\//.test(url||''))continue
    const replies=post.hasAttribute('comment-count')?publicCount(post.getAttribute('comment-count')):null
    const image=[...post.querySelectorAll('img[src]')].map(el=>filmImage(el.getAttribute('src'),'Reddit')).find(Boolean)
    rows.push({id:url,url:'https://www.reddit.com'+url,at,score,replies,likes:null,reposts:null,views:null,observed:Date.now(),text:excerpt(post.getAttribute('post-title')),image})
    content.push({text:post.getAttribute('post-title')||''})
  }
  if(!rows.length)throw Error('Reddit public activity unavailable')
  rows.sort((a,b)=>b.at-a.at)
  return scanResult(null,rows,content,'Public net vote scores and comment counts. Impressions and upvote totals are unavailable.',{filmPosts:filmItems(rows,'Reddit')})
}
function parseThreads(html,item){
 const root=publicDocument(html),handle=new URL(item.u).pathname.replace(/^\/@?/,'').toLowerCase()
 const description=root.querySelector('meta[property="og:description"]')?.getAttribute('content')||''
 const followerMatch=description.match(/([\d,.]+[KMB]?)\s+Followers/i)
 const audience=followerMatch?publicCount(followerMatch[1]):null
 const rows=[],content=[]
 function walk(node){
  if(!node||typeof node!=='object')return
  if(Array.isArray(node.thread_items))for(const {post} of node.thread_items){
   if(!post||post.user?.username?.toLowerCase()!==handle||!/^[-\w]+$/.test(post.code)||!Number.isFinite(post.taken_at)||rows.some(r=>r.id===post.code))continue
   const info=post.text_post_app_info||{}
   const likes=numericMetric(post.like_count),replies=numericMetric(info.direct_reply_count),reposts=numericMetric(info.repost_count)
   if([likes,replies,reposts].every(v=>v===null))continue
   rows.push({id:post.code,url:'https://www.threads.com/@'+handle+'/post/'+post.code,at:post.taken_at*1000,likes,replies,reposts,views:null,observed:Date.now(),text:post.caption?.text||''})
   content.push({text:post.caption?.text||''})
  }
  Object.values(node).forEach(walk)
 }
 for(const script of root.querySelectorAll('script[type="application/json"]')){
  if(!script.textContent.includes('thread_items'))continue
  try{walk(JSON.parse(script.textContent))}catch{}
 }
 rows.sort((a,b)=>b.at-a.at)
 if(audience===null&&!rows.length)throw Error('Threads public data unavailable')
 return scanResult(audience,rows,content,'Public Threads likes, replies and reposts. Impressions unavailable.',{filmPosts:rows})
}
function parseTikTok(html,item){
 const root=publicDocument(html),handle=new URL(item.u).pathname.replace(/^\/@?/,'').toLowerCase()
 const data=JSON.parse(root.querySelector('script#__UNIVERSAL_DATA_FOR_REHYDRATION__')?.textContent||'null')
 const detail=data?.__DEFAULT_SCOPE__?.['webapp.user-detail']?.userInfo
 if(detail?.user?.uniqueId?.toLowerCase()!==handle)throw Error('TikTok public data unavailable')
 const metrics=detail.statsV2||detail.stats||{}
 const audience=publicCount(metrics.followerCount),lifetimeLikes=publicCount(metrics.heartCount)
 if(audience===null)throw Error('TikTok public count unavailable')
 const signature=typeof detail.user.signature==='string'?detail.user.signature.trim():''
 return scanResult(audience,[],[{text:signature}], 'Public TikTok followers'+(lifetimeLikes!=null?' and '+lifetimeLikes.toLocaleString()+' lifetime likes':'')+'. Recent video engagement and impressions unavailable.',{lifetimeLikes,totalPosts:publicCount(metrics.videoCount),filmPosts:signature?[{text:signature,url:item.u}]:[]})
}
async function readPublicSocial(item){
  if(item.n==='X')return readPublicX(item)
  if(item.n==='Instagram'){try{return await readInstagramEmbed(item)}catch{}}
  const url=publicSocialUrl(item)
  const response=await fetch('https://r.jina.ai/'+url,{headers:{'X-Respond-With':'html'},credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(22000)})
  if(!response.ok)throw Error('Public reader unavailable')
  const html=await response.text()
  if(item.n==='LinkedIn')return parseLinkedIn(html,item)
  if(item.n==='Reddit')return parseReddit(html,item)
  if(item.n==='YouTube')return parseYouTube(html)
  if(item.n==='Threads')return parseThreads(html,item)
  if(item.n==='TikTok')return parseTikTok(html,item)
  if(item.n==='Instagram')return parseInstagramPublic(html,item)
  throw Error('Unsupported structured reader')
}
function metricLabel(platform,key){
  if(key==='views')return platform==='X'?'Post views':platform==='YouTube'?'Video views':'Views'
  if(key==='likes')return ['LinkedIn','DEV Community'].includes(platform)?'Reactions':platform==='Mastodon'?'Favourites':'Likes'
  if(key==='replies')return ['LinkedIn','Reddit','YouTube','DEV Community'].includes(platform)?'Comments':'Replies'
  if(key==='score')return 'Net votes'
  if(key==='quotes')return 'Quotes'
  if(key==='reposts'&&platform==='Mastodon')return 'Boosts'
  return 'Reposts'
}
function displayMetric(value){return value==null?'—':value.toLocaleString()}
