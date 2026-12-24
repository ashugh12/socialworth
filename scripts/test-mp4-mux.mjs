import assert from 'node:assert/strict'
import {muxMp4} from '../creator/mp4-mux.js'

const video=[{data:new Uint8Array([0,0,0,1,9]),duration:3000,key:true},{data:new Uint8Array([0,0,0,1,8]),duration:3000,key:false}]
const audio=[{data:new Uint8Array([0x21,0x10,0x03]),duration:1024,key:true},{data:new Uint8Array([0x21,0x10,0x04,0x55]),duration:1024,key:true}]
const blob=muxMp4({
 width:720,height:1280,video,audio,
 videoDescription:new Uint8Array([1,0x42,0,0x1f,0xff,0xe1,0,0,1,0,0]),
 audioDescription:new Uint8Array([0x11,0x90]),
 sampleRate:48000,channels:2,audioBitrate:192000
})
const data=new Uint8Array(await blob.arrayBuffer())
const text=Buffer.from(data).toString('latin1')
assert.equal(blob.type,'video/mp4')
assert.ok(text.includes('ftyp')&&text.includes('moov')&&text.includes('mdat')&&text.includes('mp4a')&&text.includes('esds'))
assert.ok(text.indexOf('moov')<text.indexOf('mdat'))

function boxes(buf,start=0,end=buf.length){
 const out=[]
 let i=start
 while(i+8<=end){
  const size=buf[i]<<24|buf[i+1]<<16|buf[i+2]<<8|buf[i+3]
  const type=String.fromCharCode(...buf.subarray(i+4,i+8))
  if(size<8)break
  out.push({type,start:i,size})
  i+=size
 }
 return out
}
function find(buf,path,start=0,end=buf.length){
 const [want,...rest]=path
 for(const box of boxes(buf,start,end)){
  if(box.type!==want)continue
  if(!rest.length)return box
  const inner=find(buf,rest,box.start+8,box.start+box.size)
  if(inner)return inner
 }
 return null
}
const moov=find(data,['moov'])
const tracks=boxes(data,moov.start+8,moov.start+moov.size).filter(box=>box.type==='trak')
assert.equal(tracks.length,2)
for(const track of tracks){
 const stsc=find(data,['mdia','minf','stbl','stsc'],track.start+8,track.start+track.size)
 const stco=find(data,['mdia','minf','stbl','stco'],track.start+8,track.start+track.size)
 const stsz=find(data,['mdia','minf','stbl','stsz'],track.start+8,track.start+track.size)
 const sampleCount=data[stsz.start+16]<<24|data[stsz.start+17]<<16|data[stsz.start+18]<<8|data[stsz.start+19]
 const chunkCount=data[stco.start+12]<<24|data[stco.start+13]<<16|data[stco.start+14]<<8|data[stco.start+15]
 const samplesPerChunk=data[stsc.start+16]<<24|data[stsc.start+17]<<16|data[stsc.start+18]<<8|data[stsc.start+19]
 assert.equal(samplesPerChunk,1)
 assert.equal(chunkCount,sampleCount)
}
const audioTrack=tracks[1]
const stsd=find(data,['mdia','minf','stbl','stsd'],audioTrack.start+8,audioTrack.start+audioTrack.size)
const esdsAt=Buffer.from(data.subarray(stsd.start,stsd.start+stsd.size)).indexOf('esds')
assert.ok(esdsAt>0)
const esds=data.subarray(stsd.start+esdsAt-4,stsd.start+stsd.size)
assert.ok(Buffer.from(esds).includes(Buffer.from([0x00,0x02,0xee,0x00])))
console.log('MP4 mux writes AAC-LC chunks X can read.')
