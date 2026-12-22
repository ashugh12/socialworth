// Convert an explicitly collected Agent Reach X timeline into a local film snapshot.
// This script never reads browser credentials or publishes the captured evidence.
import fs from 'node:fs/promises'
import {rankMetric,xSample,filmItems} from '../dist-creator/server/index.js'

const [profileFile,timelineFile,outputFile]=process.argv.slice(2)
if(!profileFile||!timelineFile||!outputFile)throw Error('Usage: node scripts/reach-video.mjs <profile.json> <timeline.json> <output.json>')
const [profile,timeline]=await Promise.all([profileFile,timelineFile].map(file=>fs.readFile(file,'utf8').then(JSON.parse)))
const identity=profile.ok&&profile.items?.[0]?.raw
const handle=identity?.screen_name
if(!/^[a-z0-9_]{1,15}$/i.test(handle||'')||!timeline.ok)throw Error('Agent Reach did not return a verified X profile and timeline')
const observed=Date.now(),cutoff=observed-7*86400000
const ids=new Set(),rows=[]
const metric=n=>Number.isSafeInteger(n)&&n>=0?n:null
for(const item of timeline.items||[]){
 const raw=item.raw,at=Date.parse(item.published_at)
 if(!raw||raw.author?.toLowerCase()!==handle.toLowerCase()||raw.is_retweet||!/^\d+$/.test(raw.id)||ids.has(raw.id)||!Number.isFinite(at)||at<cutoff||at>observed)continue
 ids.add(raw.id)
 const image=[...(raw.media_posters||[]),...(raw.media_urls||[])].find(value=>typeof value==='string'&&/^https:\/\/pbs\.twimg\.com\//i.test(value))||null
 rows.push({at,observed,url:`https://x.com/${handle}/status/${raw.id}`,text:String(raw.text||''),image,likes:metric(raw.likes),replies:metric(raw.replies),reposts:metric(raw.retweets),views:metric(raw.views)})
}
if(!rows.length)throw Error('No authored posts in the last seven days')
rows.sort((a,b)=>b.at-a.at)
const account={id:handle,n:'X',u:'https://x.com/'+handle}
const info={...account,a:metric(identity.followers),xRows:rows,reachOnly:true,e:0}
const sample=xSample(info),scope='Agent Reach · visible activity'
const worth=rankMetric(info),summary={audience:info.a,posts:sample.posts,likes:sample.likes,replies:sample.replies,reposts:sample.reposts,views:sample.views,interactions:sample.events,windowDays:7,observed,source:'Agent Reach'}
const highest=[...rows].sort((a,b)=>(b.views||0)-(a.views||0))[0]
const posts=filmItems([rows[0],highest,...rows].filter((row,index,all)=>all.indexOf(row)===index),'X')
const source='Agent Reach · public timeline snapshot'
await fs.writeFile(outputFile,JSON.stringify({card:{...account,worth,scope,summary,film:{posts,source}},film:{handle,platform:'X',posts,comments:[],summary,valuation:{worth,scope},source}},null,2),{mode:0o600})
console.log(JSON.stringify({handle,worth,summary},null,2))
