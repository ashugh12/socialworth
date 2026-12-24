// ISO BMFF muxer for WebCodecs AVC + AAC-LC export.
const encoder=new TextEncoder()
function concat(parts){
 const size=parts.reduce((n,p)=>n+p.length,0),out=new Uint8Array(size)
 let offset=0
 for(const part of parts){out.set(part,offset);offset+=part.length}
 return out
}
function u32(value){const out=new Uint8Array(4);new DataView(out.buffer).setUint32(0,value>>>0);return out}
function u16(value){const out=new Uint8Array(2);new DataView(out.buffer).setUint16(0,value);return out}
function box(type,...parts){
 const body=concat(parts),out=new Uint8Array(8+body.length)
 new DataView(out.buffer).setUint32(0,out.length)
 out.set(encoder.encode(type),4)
 out.set(body,8)
 return out
}
function full(type,version,flags,...parts){
 return box(type,new Uint8Array([version,(flags>>16)&255,(flags>>8)&255,flags&255]),...parts)
}
function identityMatrix(){
 return concat([u32(0x00010000),u32(0),u32(0),u32(0),u32(0x00010000),u32(0),u32(0),u32(0),u32(0x40000000)])
}
function mvhd(timescale,duration){
 return full('mvhd',0,0,u32(0),u32(0),u32(timescale),u32(duration),u32(0x00010000),u16(0x0100),u16(0),u32(0),u32(0),identityMatrix(),u32(0),u32(0),u32(0),u32(0),u32(0),u32(0),u32(3))
}
function tkhd(id,duration,width,height,volume){
 return full('tkhd',0,7,u32(0),u32(0),u32(id),u32(0),u32(duration),u32(0),u32(0),u16(0),u16(0),u16(volume),u16(0),identityMatrix(),u32(width<<16),u32(height<<16))
}
function mdhd(timescale,duration){
 return full('mdhd',0,0,u32(0),u32(0),u32(timescale),u32(duration),u16(0x55c4),u16(0))
}
function hdlr(type,name){
 return full('hdlr',0,0,u32(0),encoder.encode(type),u32(0),u32(0),u32(0),encoder.encode(name+'\0'))
}
function dinf(){
 return box('dinf',full('dref',0,0,u32(1),full('url ',0,1)))
}
function stts(samples){
 const entries=[]
 for(const sample of samples){
  const last=entries[entries.length-1]
  if(last&&last.delta===sample.duration)last.count++
  else entries.push({count:1,delta:sample.duration})
 }
 return full('stts',0,0,u32(entries.length),...entries.flatMap(entry=>[u32(entry.count),u32(entry.delta)]))
}
function stsc(){return full('stsc',0,0,u32(1),u32(1),u32(1),u32(1))}
function stsz(samples){return full('stsz',0,0,u32(0),u32(samples.length),...samples.map(sample=>u32(sample.data.length)))}
function stco(offsets){return full('stco',0,0,u32(offsets.length),...offsets.map(u32))}
function stss(samples){
 const keys=samples.map((sample,i)=>sample.key?i+1:0).filter(Boolean)
 return keys.length?full('stss',0,0,u32(keys.length),...keys.map(u32)):new Uint8Array()
}
function chunkOffsets(start,samples){
 const offsets=[]
 let offset=start
 for(const sample of samples){offsets.push(offset);offset+=sample.data.length}
 return offsets
}
function avc1(width,height,description){
 return box('avc1',new Uint8Array(6),u16(1),u16(0),u16(0),u32(0),u32(0),u32(0),u16(width),u16(height),u32(0x00480000),u32(0x00480000),u32(0),u16(1),new Uint8Array(32),u16(0x0018),u16(0xffff),box('avcC',description))
}
function mp4a(sampleRate,channels,description,bitrate){
 const dsi=description&&description.length?description:new Uint8Array([0x11,0x90])
 const rate=Math.max(128000,bitrate||192000)
 const decSpecific=concat([new Uint8Array([0x05,dsi.length]),dsi])
 const decoder=concat([new Uint8Array([0x04,13+decSpecific.length,0x40,0x15,0,0,0]),u32(rate),u32(rate),decSpecific])
 const sl=new Uint8Array([0x06,1,2])
 const es=concat([new Uint8Array([0x03,3+decoder.length+sl.length,0,1,0]),decoder,sl])
 return box('mp4a',new Uint8Array(6),u16(1),u32(0),u32(0),u16(channels),u16(16),u16(0),u16(0),u32(sampleRate<<16),full('esds',0,0,es))
}
function stsd(entry){return full('stsd',0,0,u32(1),entry)}
function stbl(entry,samples,offsets,sync){
 return box('stbl',stsd(entry),stts(samples),stsc(),stsz(samples),stco(offsets),sync?stss(samples):new Uint8Array())
}
function videoTrak(duration,width,height,samples,offsets,description){
 return box('trak',tkhd(1,duration,width,height,0),box('mdia',mdhd(90000,samples.reduce((n,s)=>n+s.duration,0)),hdlr('vide','Video'),box('minf',box('vmhd',new Uint8Array([0,0,0,1,0,0,0,0,0,0,0,0])),dinf(),stbl(avc1(width,height,description),samples,offsets,true))))
}
function audioTrak(duration,samples,offsets,sampleRate,channels,description,bitrate){
 return box('trak',tkhd(2,duration,0,0,0x0100),box('mdia',mdhd(sampleRate,samples.reduce((n,s)=>n+s.duration,0)),hdlr('soun','Sound'),box('minf',full('smhd',0,0,u16(0),u16(0)),dinf(),stbl(mp4a(sampleRate,channels,description,bitrate),samples,offsets,false))))
}
export function muxMp4({width,height,video,audio=[],videoDescription,audioDescription,sampleRate=48000,channels=2,audioBitrate=192000}){
 if(!video.length||!videoDescription)throw Error('MP4 export needs encoded video frames.')
 const movieTimescale=1000
 const videoSeconds=video.reduce((n,sample)=>n+sample.duration,0)/90000
 const audioSeconds=audio.reduce((n,sample)=>n+sample.duration,0)/sampleRate
 const movieDuration=Math.max(1,Math.round(Math.max(videoSeconds,audioSeconds)*movieTimescale))
 const videoMovie=Math.max(1,Math.round(videoSeconds*movieTimescale))
 const audioMovie=Math.max(1,Math.round(audioSeconds*movieTimescale))
 const ftyp=box('ftyp',encoder.encode('isom'),u32(0x200),encoder.encode('isomiso2avc1mp41'))
 const mdat=box('mdat',concat([...video.map(sample=>sample.data),...audio.map(sample=>sample.data)]))
 const placeholder=box('moov',mvhd(movieTimescale,movieDuration),videoTrak(videoMovie,width,height,video,chunkOffsets(0,video),videoDescription),audio.length?audioTrak(audioMovie,audio,chunkOffsets(0,audio),sampleRate,channels,audioDescription,audioBitrate):new Uint8Array())
 const videoOffset=ftyp.length+placeholder.length+8
 const audioOffset=videoOffset+video.reduce((n,sample)=>n+sample.data.length,0)
 const moov=box('moov',mvhd(movieTimescale,movieDuration),videoTrak(videoMovie,width,height,video,chunkOffsets(videoOffset,video),videoDescription),audio.length?audioTrak(audioMovie,audio,chunkOffsets(audioOffset,audio),sampleRate,channels,audioDescription,audioBitrate):new Uint8Array())
 return new Blob([ftyp,moov,mdat],{type:'video/mp4'})
}
