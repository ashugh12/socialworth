import assert from 'node:assert/strict'
import {inspectAnalyticsFrame,mergeFrame} from '../creator/browser-x.js'
import {freefallAccount} from '../creator/freefall-card.js'
import {estimateFreefall} from '../dist-creator/client/freefall-market.js'
const word=(text,x,y,w=60,h=20)=>({text,x,y,w,h})
const base=[word('Analytics',470,20),word('Overview',480,65),word('@Fixture',40,730,110)]
const overview=[...base,word('Account',400,110,80),word('overview',488,110,90)]
for(let i=0;i<7;i++){overview.push(word('Dec',410+i*100,420,36));overview.push(word(String(16+i),452+i*100,420,22))}
const first=[word('Impressions',400,540,106),word('Engagement',575,540,100),word('rate',680,540,35),word('Engagements',760,540,110),word('Replies',950,540,60),word('6.6K',400,580,75,30),word('3%',575,580,30,30),word('202',760,580,48,30),word('58',950,580,32,30)]
const second=[word('Likes',400,660,43),word('Reposts',575,660,60),word('89',400,700,32,30),word('4',575,700,18,30)]
const top=inspectAnalyticsFrame([...overview,...first]);assert.equal(top.range7,true)
const scroll=inspectAnalyticsFrame([...base,...first,...second]);assert.equal(scroll.complete,true)
const state=mergeFrame(mergeFrame({},top,'Fixture'),scroll,'Fixture');assert.equal(state.complete,true)
const card=freefallAccount({version:1,source:'browser',handle:state.handle,week:state.metrics,frames:state.frames,observed:Date.now()},estimateFreefall)
assert.equal(card.worth,63.35);assert.equal(card.summary.source,'On-device browser OCR · creator-provided')
assert.equal(mergeFrame({},scroll,'Fixture').complete,undefined)
assert.equal(mergeFrame(state,{...scroll,handle:'Different'},'Fixture').handle,'Fixture')
assert.equal(mergeFrame(state,{...scroll,rangeOther:true},'Fixture').range7,false)
console.log('Private tab capture: seven-day chart, aligned numeric tiles, same-account evidence and browser-only valuation passed.')
