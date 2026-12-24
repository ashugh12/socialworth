import {cinematicScore} from './cinematic-score.js'
import {muxMp4} from './mp4-mux.js'

const FPS=30
const AUDIO_BITRATE=192000
async function videoConfig(width,height){
 for(const codec of ['avc1.640028','avc1.4d001f','avc1.42001f']){
  const config={codec,width,height,bitrate:6000000,framerate:FPS,avc:{format:'avc'}}
  try{
   const support=await VideoEncoder.isConfigSupported(config)
   if(support.supported)return support.config||config
  }catch{}
 }
 return null
}
export async function canFastExport({audio=true}={}){
 if(typeof VideoEncoder!=='function'||typeof VideoFrame!=='function')return false
 if(!await videoConfig(720,1280))return false
 if(!audio)return true
 if(typeof AudioEncoder!=='function'||typeof AudioData!=='function'||typeof OfflineAudioContext!=='function')return false
 try{
  const support=await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:AUDIO_BITRATE,aac:{format:'aac'}})
  if(support.supported!==false)return true
 }catch{}
 try{
  const support=await AudioEncoder.isConfigSupported({codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:AUDIO_BITRATE})
  return support.supported!==false
 }catch{return false}
}

function copyChunk(chunk){
 const data=new Uint8Array(chunk.byteLength)
 chunk.copyTo(data)
 return data
}
function waitForQueue(encoder,limit=6){
 if(encoder.encodeQueueSize<=limit)return Promise.resolve()
 return new Promise(resolve=>encoder.addEventListener('dequeue',resolve,{once:true}))
}

async function encodeAudio(seconds,score){
 const sampleRate=48000,channels=2
 const context=new OfflineAudioContext(channels,Math.max(1,Math.ceil(sampleRate*seconds)),sampleRate)
 if(score)cinematicScore(context,context.destination,seconds,score)
 const rendered=await context.startRendering()
 const chunks=[]
 let description=null,error=null
 const encoder=new AudioEncoder({
  output:(chunk,meta)=>{
   if(meta?.decoderConfig?.description)description=new Uint8Array(meta.decoderConfig.description)
   const micros=chunk.duration||Math.round(1024*1e6/sampleRate)
   chunks.push({data:copyChunk(chunk),duration:Math.max(1,Math.round(micros*sampleRate/1e6)),key:true})
  },
  error:err=>{error=err}
 })
 try{encoder.configure({codec:'mp4a.40.2',sampleRate,numberOfChannels:channels,bitrate:AUDIO_BITRATE,aac:{format:'aac'}})}
 catch{encoder.configure({codec:'mp4a.40.2',sampleRate,numberOfChannels:channels,bitrate:AUDIO_BITRATE})}
 const frames=rendered.length,step=1024
 for(let offset=0;offset<frames;offset+=step){
  const count=Math.min(step,frames-offset)
  const planar=new Float32Array(count*channels)
  for(let channel=0;channel<channels;channel++)planar.set(rendered.getChannelData(channel).subarray(offset,offset+count),channel*count)
  const audio=new AudioData({format:'f32-planar',sampleRate,numberOfFrames:count,numberOfChannels:channels,timestamp:Math.round(offset*1e6/sampleRate),data:planar})
  encoder.encode(audio)
  audio.close()
  await waitForQueue(encoder)
 }
 await encoder.flush()
 encoder.close()
 if(error)throw error
 if(!chunks.length||!description)throw Error('Soundtrack export failed.')
 return {chunks,description,sampleRate,channels,bitrate:AUDIO_BITRATE}
}

export async function exportFilm({canvas,seconds,render,score,signal,onProgress=()=>{}}){
 const config=await videoConfig(canvas.width,canvas.height)
 if(!config)throw Error('Fast MP4 export is unavailable.')
 const video=[]
 let videoDescription=null,videoError=null
 const encoder=new VideoEncoder({
  output:(chunk,meta)=>{
   if(meta?.decoderConfig?.description)videoDescription=new Uint8Array(meta.decoderConfig.description)
   const micros=chunk.duration||Math.round(1e6/FPS)
   video.push({data:copyChunk(chunk),duration:Math.max(1,Math.round(micros*90000/1e6)),key:chunk.type==='key'})
  },
  error:err=>{videoError=err}
 })
 encoder.configure(config)
 const frames=Math.max(1,Math.round(seconds*FPS))
 const audioTask=encodeAudio(seconds,score)
 try{
  for(let i=0;i<frames;i++){
   if(signal?.aborted)throw new DOMException('Aborted','AbortError')
   if(videoError)throw videoError
   render(i/(frames-1||1))
   const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/FPS),duration:Math.round(1e6/FPS)})
   encoder.encode(frame,{keyFrame:i%FPS===0})
   frame.close()
   await waitForQueue(encoder)
   if(i%4===0){onProgress(i/frames);await new Promise(resolve=>setTimeout(resolve,0))}
  }
  await encoder.flush()
 }finally{
  if(encoder.state!=='closed')encoder.close()
 }
 if(videoError)throw videoError
 onProgress(1)
 const audio=await audioTask
 return muxMp4({width:canvas.width,height:canvas.height,video,audio:audio.chunks,videoDescription,audioDescription:audio.description,sampleRate:audio.sampleRate,channels:audio.channels,audioBitrate:audio.bitrate})
}
