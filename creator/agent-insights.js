import {xWorthBreakdown,X_CPM_SOURCE} from './x-worth.js'
const number=value=>Number.isFinite(value)?value.toLocaleString('en-US'):null
export function portfolioWorth(accounts){
 const values=accounts.map(a=>a.worth).filter(Number.isFinite).sort((a,b)=>b-a)
 if(!values.length)return null
 // Discount additional platforms to account for possible audience overlap.
 return Math.round((values[0]+Math.min(values[0]*.5,values.slice(1).reduce((sum,v)=>sum+v,0)*.25))*100)/100
}

export function profileInsight(account){
 const s=account.summary||{},scope=account.scope||'Profile only',facts=[]
 function add(label,value){if(Number.isFinite(value))facts.push({label,value})}
 if(account.scope==='Connected X analytics'){
  add('Impressions · 7d',s.impressions);add('Engagements · 7d',s.interactions);add('Likes',s.likes);add('Replies',s.replies);add('Reposts',s.reposts);add('Engagement rate (%)',s.engagementRate);
 }else if(account.n==='GitHub'){
  add('Contributions · 7d',s.contributions7d);add('Active days · 7d',s.activeDays7d)
  add('Repository stars',s.repositoryStars);add('Active projects · 90d',s.activeProjects)
 }else{
  add(s.windowDays===7?'Posts · 7d':'Observed posts',s.posts);add('Likes',s.likes);add(account.n==='X'?'Replies':'Comments',s.replies);add('Reposts',s.reposts);add('Public views',s.views)
 }
 add('Followers',s.audience)
 const xMeasured=account.n==='X'&&Number.isFinite(s.posts)
 const interactions=[s.likes,s.replies,s.reposts].every(Number.isFinite)?s.likes+s.replies+s.reposts:null
 const analysis=account.scope==='Connected X analytics'?[Number.isFinite(s.profileVisits)?`${number(s.profileVisits)} profile visits`:null,Number.isFinite(s.bookmarks)?`${number(s.bookmarks)} bookmarks`:null,Number.isFinite(s.quarter?.impressions)?`${number(s.quarter.impressions)} impressions · 3 months`:null].filter(Boolean):xMeasured?[
  Number.isFinite(s.activeDays)?`${number(s.activeDays)} active dates`:null,
  Number.isFinite(s.views)&&s.posts>0?`${number(Math.round(s.views/s.posts))} avg. views per post`:null,
  interactions!=null&&s.views>0?`${(100*interactions/s.views).toFixed(2)}% interactions / views`:null
 ].filter(Boolean):[]
 const topPost=account.n==='X'?[...(account.film?.posts||[])].filter(p=>Number.isFinite(p.views)&&/^https:\/\/x\.com\/[a-z0-9_]+\/status\/\d+$/i.test(p.url||'')).sort((a,b)=>b.views-a.views)[0]:null
 const posts=[...(account.film?.posts||[])].filter(p=>p&&(p.text||p.url)&&p.url!==topPost?.url).slice(0,3).map(p=>({url:/^https:\/\//.test(p.url||'')?p.url:null,text:String(p.text||'').replace(/https?:\/\/\S+/g,'').trim().slice(0,150)||'View public post'}))
 const measured=Number.isFinite(account.worth)
 const detail=account.scope==='Connected X analytics'?'Account analytics captured from your connected X dashboard.':account.n==='GitHub'&&Number.isFinite(s.contributions7d)?`${number(s.contributions7d)} public contributions in the last seven days.`:
  Number.isFinite(s.views)?`${number(s.views)} displayed post views${s.windowDays===7?' on posts from the last seven days':''}.`:
  Number.isFinite(s.posts)?`${number(s.posts)} posts with observable activity.`:
  posts.length?`${posts.length} public ${posts.length===1?'item':'items'} extracted from this profile.`:
  measured&&scope==='Audience only'?'Audience estimate; recent engagement is unavailable.':measured?'Public profile signals support this estimate.':'Activity unavailable from the current public connection.'
 let action
 if(account.n==='GitHub')action=Number.isFinite(s.contributions7d)&&s.contributions7d>0?'Share a recent project update with a concrete demo.':'Publish a small, useful project update this week.'
 else if(account.scope==='Connected X analytics')action='Keep posting consistently and follow up on discussions that drive replies.'
 else if(account.n==='X'&&!measured)action='Connect X on this device if you want a priced card from your own analytics.'
 else if(!measured)action='Open the public activity view or use an authorized evidence connector.'
 else if(Number.isFinite(s.views)&&Number.isFinite(s.likes)&&s.views>0)action=topPost?'Build your next post around the topic of your highest-viewed captured post.':'Review your most viewed posts and follow up on the topics that sparked replies.'
 else action='Share a useful post and track its public engagement.'
 const calculation=account.scope==='Connected X analytics'?xWorthBreakdown(s):null
 if(calculation)calculation.source=X_CPM_SOURCE
 return {calculation,platform:account.n,handle:account.id,source:s.source||account.film?.source||scope,detail,action,facts,analysis,coverage:s.coverage||(xMeasured?'Observed public sample':null),topPost:topPost?{url:topPost.url,views:topPost.views,text:topPost.text?.replace(/https?:\/\/\S+/g,'').trim().slice(0,150)||''}:null,posts}
}

export function portfolioInsights(accounts){
 const priced=accounts.filter(a=>Number.isFinite(a.worth)),strongest=[...priced].sort((a,b)=>b.worth-a.worth)[0]
 return {worth:portfolioWorth(accounts),priced:priced.length,total:accounts.length,strongest:strongest?.n||null,profiles:accounts.map(profileInsight),basis:accounts.some(a=>a.scope==='Connected X analytics')?'Estimated monthly sponsorship value from creator-provided analytics and public signals':'Estimated monthly sponsorship value from observed public signals'}
}
