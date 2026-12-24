import assert from 'node:assert/strict'
import {xWorthBreakdown,estimateFreefall,estimatePublicX} from '../creator/x-worth.js'
import {portfolioWorth} from '../creator/agent-insights.js'
assert.equal(estimateFreefall({impressions:6600,interactions:202}),646.88)
assert.equal(estimateFreefall({impressions:0,interactions:0}),0)
assert.throws(()=>estimateFreefall({impressions:null,interactions:10}))
assert.throws(()=>estimateFreefall({impressions:10,interactions:-1}))
const low=xWorthBreakdown({impressions:100000,interactions:0})
const high=xWorthBreakdown({impressions:100000,interactions:100000})
assert.equal(low.premium,0);assert.equal(high.adjustment,1.5);assert.ok(high.total>low.total)
assert.ok(estimateFreefall({impressions:10000000,interactions:100000})>190*2.76)
assert.equal(estimatePublicX({views:6600,likes:89,replies:58,reposts:4}),642.03)
assert.equal(estimatePublicX({views:100,likes:3,replies:null,reposts:1}),null)
assert.equal(portfolioWorth([{worth:100},{worth:80},{worth:80},{worth:80}]),150)
console.log('X valuation: reach, engagement, limits, partial samples and portfolio overlap passed.')
