import {estimateFreefall,estimatePublicX} from './x-worth.js'
// Private creator drafts are stored only in the current browser. No screen
// frames, X sign-in state, session tokens, or other credentials are cached.
export const DRAFT_KEY='socialworth-creator-draft-v1'
export const DRAFT_PRICING='v3-2.76'
const hosts={X:['x.com'],GitHub:['github.com'],GitLab:['gitlab.com'],Bluesky:['bsky.app'],Mastodon:['mastodon.social'],'DEV Community':['dev.to'],LinkedIn:['linkedin.com'],YouTube:['youtube.com'],Threads:['threads.com'],Reddit:['reddit.com'],Instagram:['instagram.com'],TikTok:['tiktok.com']}
const metrics=['impressions','interactions','likes','replies','reposts','profileVisits','bookmarks','shares','audience','verifiedFollowers','engagementRate','posts','views','repositoryStars','activeProjects','contributions7d','activeDays7d','activeDays','windowDays','observed','capturedFrames']
function text(value,max){return typeof value==='string'?value.slice(0,max):''}
function count(value){return Number.isFinite(value)&&value>=0?value:null}
function bounded(value,max,fallback){return Number.isInteger(value)&&value>=0&&value<=max?value:fallback}
function safeUrl(value){try{const parsed=new URL(value);return typeof value==='string'&&value.length<=2048&&parsed.protocol==='https:'&&!parsed.username&&!parsed.password&&!parsed.port?parsed.href:null}catch{return null}}
function cleanSummary(value){
 if(!value||typeof value!=='object')return {}
 const out={}
 for(const k of metrics)if(Object.hasOwn(value,k))out[k]=count(value[k])
 for(const k of ['coverage','source'])if(typeof value[k]==='string')out[k]=text(value[k],160)
 if(value.quarter&&typeof value.quarter==='object')out.quarter=Object.fromEntries(metrics.filter(k=>Object.hasOwn(value.quarter,k)).map(k=>[k,count(value.quarter[k])]))
 return out
}
function cleanFilm(value){
 if(!value||!Array.isArray(value.posts))return null
 return {source:text(value.source,160),posts:value.posts.slice(0,4).filter(p=>p&&typeof p==='object').map(p=>({text:text(p.text,1000),image:safeUrl(p.image),url:safeUrl(p.url),at:count(p.at),observed:count(p.observed),likes:count(p.likes),replies:count(p.replies),reposts:count(p.reposts),views:count(p.views),score:count(p.score),archived:p.archived===true,comment:text(p.comment,160),commentAuthor:text(p.commentAuthor,80)}))}
}
function cleanAccount(value){
 if(!value||typeof value!=='object'||!Object.hasOwn(hosts,value.n)||typeof value.id!=='string'||!(/^[A-Za-z0-9_.-]{1,100}$/.test(value.id)))return null
 if(value.n==='X'&&!(/^[a-z0-9_]{1,15}$/i.test(value.id)))return null
 const u=safeUrl(value.u);if(!u)return null
 const url=new URL(u),last=url.pathname.split('/').filter(Boolean).pop()?.replace(/^@/,'')
 if(!hosts[value.n].includes(url.hostname)||last?.toLowerCase()!==value.id.toLowerCase())return null
 const scope=text(value.scope,80)||'Profile only',summary=cleanSummary(value.summary),worth=count(value.worth)
 const connected=scope==='Connected X analytics'
 if(connected&&(value.n!=='X'||worth===null||summary.windowDays!==7||!summary.observed||!['impressions','interactions','likes','replies','reposts'].every(k=>Number.isFinite(summary[k]))))return null
 const account={id:value.id,n:value.n,u,worth,scope,summary,film:connected?null:cleanFilm(value.film)}
 if(value.n==='X'&&!connected){account.worth=estimatePublicX(summary)}
 if(connected){
  const updated=estimateFreefall(summary)
  account.worth=updated
  account.rankStatus=updated!==worth?'pending':['pending','saved','failed'].includes(value.rankStatus)?value.rankStatus:null
 }
 return account
}
export function cleanDraft(value){
 if(!value||value.version!==1||!Array.isArray(value.accounts))return null
 const seen=new Set(),accounts=[];let repriced=false
 for(const raw of value.accounts.slice(0,12)){
  const account=cleanAccount(raw);if(!account||seen.has(account.u.toLowerCase()))continue
  if(account.worth!==raw.worth)repriced=true
  seen.add(account.u.toLowerCase());accounts.push(account)
 }
 const pricing=value.pricing===DRAFT_PRICING?DRAFT_PRICING:null
 return {version:1,accounts,theme:text(value.theme,120),artworkVersion:bounded(value.artworkVersion,2,2)||2,variation:bounded(value.variation,1e6,0),sessionSeed:bounded(value.sessionSeed,0xffffffff,null),motion:bounded(value.motion,4,3),overlay:bounded(value.overlay,4,0),strength:bounded(value.strength,100,65),pricing,shareId:pricing&&!repriced&&typeof value.shareId==='string'&&/^[a-f0-9]{32}$/.test(value.shareId)?value.shareId:null}
}
export function readDraft(storage){
 try{const raw=(storage??globalThis.localStorage).getItem(DRAFT_KEY);return raw&&raw.length<=200000?cleanDraft(JSON.parse(raw)):null}catch{return null}
}
export function writeDraft(value,storage){
 try{const draft=cleanDraft(value);if(!draft)return false;const raw=JSON.stringify(draft);if(raw.length>200000)return false;(storage??globalThis.localStorage).setItem(DRAFT_KEY,raw);return true}catch{return false}
}
