import assert from 'node:assert/strict'
import {decodeFreefall,freefallAccount} from '../creator/freefall-card.js'
import {estimateFreefall} from '../dist-creator/client/freefall-market.js'
const now=Date.now()
const evidence={version:1,handle:'Fixture',week:{windowDays:7,impressions:6600,interactions:202,likes:89,replies:58,reposts:4,audience:71,engagementRate:3},quarter:{windowDays:90,impressions:18800,interactions:477,likes:197,replies:110,reposts:44},frames:3,observed:now}
const fragment='#freefall='+Buffer.from(JSON.stringify(evidence)).toString('base64url')
const card=freefallAccount(decodeFreefall(fragment),estimateFreefall,now)
assert.equal(card.worth,646.88)
assert.equal(card.worth,estimateFreefall({impressions:6600,interactions:202}))
assert.equal(card.summary.quarter.impressions,18800)
assert.equal(card.summary.capturedFrames,3)
assert.equal(card.summary.source,'Freefall + Agent Reach · creator-provided')
assert.throws(()=>freefallAccount({...evidence,frames:0},estimateFreefall,now))
assert.throws(()=>freefallAccount({...evidence,observed:now-864e5-1},estimateFreefall,now))
assert.throws(()=>freefallAccount({...evidence,week:{...evidence.week,impressions:-1}},estimateFreefall,now))
assert.throws(()=>freefallAccount({...evidence,handle:'other/handle'},estimateFreefall,now))
assert.throws(()=>decodeFreefall('#freefall=!!!'))
console.log('Freefall creator card: private fragment, validated analytics, correct market estimate, and invalid evidence rejection passed.')
