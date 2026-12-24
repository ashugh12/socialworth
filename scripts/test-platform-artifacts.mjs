import assert from 'node:assert/strict'
import {ARTIFACT_PLATFORMS,artifactsFor} from '../creator/platform-artifacts.js'
import {coverPhoto,photoSize} from '../creator/personal-photo.js'

assert.ok(ARTIFACT_PLATFORMS.includes('X')&&ARTIFACT_PLATFORMS.includes('GitHub')&&ARTIFACT_PLATFORMS.includes('YouTube'))
const mixed=artifactsFor(['X','GitHub','X','YouTube'])
assert.equal(mixed.length,6)
assert.deepEqual([...new Set(mixed.map(item=>item.platform))],['X','GitHub','YouTube'])
assert.ok(mixed.some(item=>item.kind==='chip')&&mixed.some(item=>item.kind==='relic'))
assert.equal(artifactsFor([]).length,6)
assert.ok(artifactsFor(['Instagram','LinkedIn','Reddit','TikTok','Bluesky']).length<=8)
const box=coverPhoto({width:800,height:1200},720,780,-.12)
assert.ok(box.dw>=720&&box.dh>=780)
assert.equal(photoSize({naturalWidth:640,naturalHeight:480}).width,640)
console.log('Personal photo crop and platform artifacts passed.')
