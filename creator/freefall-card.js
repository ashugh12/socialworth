// The local collector supplies numeric observations only. This module validates
// the evidence before constructing a creator-owned, unverified shareable card.
const metricNames=['impressions','interactions','likes','replies','reposts','profileVisits','bookmarks','shares','audience','verifiedFollowers','engagementRate']
const required=['impressions','interactions','likes','replies','reposts']
function cleanMetrics(value,days){
 if(!value||value.windowDays!==days)throw Error('Invalid analytics range.')
 const metrics={windowDays:days}
 for(const name of metricNames){
  const current=value[name]
  if(current==null){if(required.includes(name))throw Error('Missing engagement metric.');metrics[name]=null;continue}
  if(typeof current!=='number'||!Number.isFinite(current)||current<0||current>(name==='engagementRate'?1e6:1e12))throw Error('Invalid analytics metric.')
  metrics[name]=current
 }
 return metrics
}
export function freefallAccount(evidence,estimate,now=Date.now()){
 if(evidence?.version!==1||!(/^[a-z0-9_]{1,15}$/i.test(evidence.handle||''))||!Number.isInteger(evidence.frames)||evidence.frames<1||evidence.frames>10||!Number.isFinite(evidence.observed)||evidence.observed>now+60e3||now-evidence.observed>864e5)throw Error('Invalid or expired Freefall capture.')
 const week=cleanMetrics(evidence.week,7),quarter=evidence.quarter?cleanMetrics(evidence.quarter,90):null
 const shot={days:7,impressions:week.impressions,interactions:week.interactions,likes:week.likes,replies:week.replies,reposts:week.reposts}
 const worth=estimate(shot)
 if(!Number.isFinite(worth))throw Error('Could not estimate worth.')
 const id=evidence.handle,browser=evidence.source==='browser'
 return {id,n:'X',u:'https://x.com/'+id,scope:'Connected X analytics',worth,summary:{...week,quarter,capturedFrames:evidence.frames,coverage:browser?'Private browser capture · 7 days':'Local Freefall capture · 7 days',source:browser?'On-device browser OCR · creator-provided':'Freefall + Agent Reach · creator-provided',observed:evidence.observed},film:null}
}
export function decodeFreefall(fragment){
 if(!fragment.startsWith('#freefall='))return null
 const encoded=fragment.slice(10)
 if(!/^[A-Za-z0-9_-]{1,4096}$/.test(encoded))throw Error('Invalid Freefall capture.')
 return JSON.parse(atob(encoded.replaceAll('-','+').replaceAll('_','/')))
}
