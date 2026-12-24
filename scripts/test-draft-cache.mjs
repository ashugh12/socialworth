import assert from 'node:assert/strict'
import {estimateFreefall} from '../creator/x-worth.js'
import {DRAFT_KEY,DRAFT_PRICING,readDraft,writeDraft} from '../creator/draft-cache.js'
const memory=new Map(),storage={getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v)}
const summary={windowDays:7,impressions:6700,interactions:204,likes:90,replies:59,reposts:4,observed:Date.now(),source:'On-device browser OCR',coverage:'Private browser capture · 7 days',rawFrame:'private frame',quarter:{windowDays:90,impressions:18900,secret:'not stored'}}
const account={id:'Fixture',n:'X',u:'https://x.com/Fixture',worth:63.8,scope:'Connected X analytics',summary,rankStatus:'saved',film:{posts:[{image:'https://example.org/private.png'}]},cookie:'not stored',screenshot:'not stored'}
const draft={version:1,accounts:[account],theme:'Ada Lovelace',artworkVersion:2,variation:2,sessionSeed:777,motion:4,overlay:3,strength:85,shareId:'a'.repeat(32),pricing:DRAFT_PRICING}
assert.ok(writeDraft(draft,storage))
const restored=readDraft(storage)
assert.equal(restored.accounts[0].rankStatus,'pending');assert.equal(restored.accounts[0].worth,estimateFreefall(summary));assert.equal(restored.accounts[0].summary.impressions,6700);assert.equal(restored.accounts[0].summary.quarter.impressions,18900)
assert.equal(restored.accounts[0].film,null);assert.equal(restored.theme,'Ada Lovelace');assert.equal(restored.sessionSeed,777);assert.equal(restored.motion,4);assert.equal(restored.shareId,null);assert.equal(restored.pricing,DRAFT_PRICING)
const github={id:'ashugh12',n:'GitHub',u:'https://github.com/ashugh12',worth:8.4,scope:'Public API',summary:{audience:4,repositoryStars:7}}
assert.ok(writeDraft({...draft,accounts:[github],shareId:'a'.repeat(32)},storage))
assert.equal(readDraft(storage).accounts[0].worth,8.4);assert.equal(readDraft(storage).pricing,DRAFT_PRICING)
assert.ok(writeDraft({...draft,accounts:[github],shareId:'a'.repeat(32),pricing:null},storage))
assert.equal(readDraft(storage).pricing,null);assert.equal(readDraft(storage).shareId,null)
assert.equal(restored.accounts[0].summary.rawFrame,undefined);assert.equal(restored.accounts[0].cookie,undefined);assert.equal(restored.accounts[0].summary.quarter.secret,undefined)
assert.ok(writeDraft({...draft,accounts:[{...account,rankStatus:'pending'}]},storage));assert.equal(readDraft(storage).accounts[0].rankStatus,'pending')
assert.ok(writeDraft({...draft,accounts:[],shareId:null},storage));assert.deepEqual(readDraft(storage).accounts,[])
assert.ok(writeDraft({...draft,accounts:[{...account,u:'javascript:alert(1)'},{...account,summary:{}}]},storage));assert.deepEqual(readDraft(storage).accounts,[])
storage.setItem(DRAFT_KEY,'{bad JSON');assert.equal(readDraft(storage),null)
const blocked={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};assert.equal(readDraft(blocked),null);assert.equal(writeDraft(draft,blocked),false)
console.log('Local draft cache: private analytics, rank receipt, artwork, motion and share link survive reload; invalid data and removal handled.')
