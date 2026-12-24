// X's public benchmark measures sponsored views. Captured impressions are a
// proxy for views. The engagement adjustment is a Socialworth assumption.
export const X_WORTH_MODEL='x-cpm-v3'
export const X_CPM={low:3.73,median:8.04,high:15.82}
export const WORTH_FACTOR=2.76
export const X_CPM_SOURCE='https://www.kolect.ai/reports/influencer-cpm-benchmarks-2026'
const round=value=>Math.round((value+Number.EPSILON)*100)/100
export function xWorthBreakdown(metrics){
 const impressions=metrics?.impressions,interactions=metrics?.interactions
 if(!Number.isFinite(impressions)||impressions<0||!Number.isFinite(interactions)||interactions<0)return null
 const rate=impressions>0?interactions/impressions:0
 const adjustment=1+Math.min(.5,rate)
 const monthlyImpressions=impressions*30/7
 const reach=monthlyImpressions/1000*X_CPM.median*WORTH_FACTOR
 const base=round(reach)
 const premium=round(reach*(adjustment-1))
 return {model:X_WORTH_MODEL,base,premium,total:round(base+premium),rate,adjustment,
  low:round(monthlyImpressions/1000*X_CPM.low*adjustment*WORTH_FACTOR),
  high:round(monthlyImpressions/1000*X_CPM.high*adjustment*WORTH_FACTOR)}
}
export function estimateFreefall(shot){
 const result=xWorthBreakdown(shot)
 if(!result)throw Error('Missing impressions or engagements.')
 return result.total
}
// Public timelines are incomplete samples. Require all three action counts and
// visible views before pricing, and retain the partial-sample label in the UI.
export function estimatePublicX(sample){
 if(!sample||![sample.views,sample.likes,sample.replies,sample.reposts].every(v=>Number.isFinite(v)&&v>=0))return null
 return estimateFreefall({impressions:sample.views,interactions:sample.likes+sample.replies+sample.reposts})
}
