// The GPU worker generates only artwork. Profile evidence remains in the canvas renderer.
export async function wanAvailable(){
 try{
  const response=await fetch('/api/wan/status',{signal:AbortSignal.timeout(3000)})
  if(!response.ok)return null
  const status=await response.json()
  return status.ready===true?status:null
 }catch{return false}
}

export function cinematicPrompt(inspiration){
 const subject=inspiration.trim()||'an original futuristic explorer in an atmospheric landscape'
 return `Vertical cinematic portrait inspired by ${subject}. Original character, centered face and upper body, natural expressive movement, slow camera push, atmospheric volumetric lighting, richly detailed surroundings, editorial contrast. No readable text, logos, lettering or watermark.`
}

async function localClip(prompt,signal,onProgress){
 const response=await fetch('/api/wan/jobs',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt}),signal})
 if(!response.ok)throw Error('Wan job could not be started')
 let job=await response.json()
 while(job.state==='queued'||job.state==='running'){
  onProgress(job.state)
  await new Promise(resolve=>setTimeout(resolve,2000))
  signal.throwIfAborted()
  const result=await fetch('/api/wan/jobs/'+encodeURIComponent(job.id),{signal})
  if(!result.ok)throw Error('Wan job is unavailable')
  job=await result.json()
 }
 if(job.state!=='ready')throw Error(job.error||'Wan generation did not finish')
 return '/api/wan/jobs/'+encodeURIComponent(job.id)+'/video'
}

const communityOrigin='https://upsampler-wan-2-2-5b-video.hf.space'
async function communityClip(prompt,signal,onProgress){
 const requestSignal=AbortSignal.any([signal,AbortSignal.timeout(240000)])
 const endpoint=communityOrigin+'/gradio_api/call/generate_video'
 onProgress('queued')
 const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',body:JSON.stringify({data:[null,prompt,640,352,'blurry, text, watermark, signature, distorted face, flicker',2,0,4,42,true]}),signal:requestSignal})
 if(!response.ok)throw Error('Community GPU is unavailable')
 const {event_id:id}=await response.json()
 if(!/^[a-f0-9]+$/.test(id))throw Error('Invalid generation response')
 onProgress('running')
 const events=await fetch(endpoint+'/'+id,{credentials:'omit',signal:requestSignal})
 if(!events.ok)throw Error('Community GPU rejected the request')
 const done=/event: complete\r?\ndata: (.+)/.exec(await events.text())
 if(!done)throw Error('Community GPU did not finish the clip')
 const url=new URL(JSON.parse(done[1])[0].video.url)
 if(url.origin!==communityOrigin||!url.pathname.startsWith('/gradio_api/file='))throw Error('Invalid clip URL')
 const result=await fetch(url,{credentials:'omit',signal:requestSignal})
 if(!result.ok)throw Error('Generated clip is unavailable')
 const blob=await result.blob()
 if(blob.size<1024||blob.size>100000000||blob.type!=='video/mp4')throw Error('Invalid generated clip')
 return URL.createObjectURL(blob)
}

export async function animateInspiration(inspiration,signal,onProgress,backend){
 const prompt=cinematicPrompt(inspiration)
 const src=backend==='community'?await communityClip(prompt,signal,onProgress):await localClip(prompt,signal,onProgress)
 const video=document.createElement('video')
 video.src=src
 video.loop=true;video.muted=true;video.playsInline=true;video.preload='auto'
 try{
  await video.play()
  if(!video.videoWidth||!video.videoHeight)throw Error('Wan output could not be decoded')
  signal.throwIfAborted()
  return video
 }catch(error){releaseMotion(video);throw error}
}

export function releaseMotion(video){
 if(!video)return
 const src=video.src
 video.pause();video.removeAttribute('src');video.load()
 if(src.startsWith('blob:'))URL.revokeObjectURL(src)
}

export function coverMotion(c,video,x,y,w,h,alpha=1){
 if(!video?.videoWidth||video.readyState<2)return
 const scale=Math.max(w/video.videoWidth,h/video.videoHeight)
 const sw=w/scale,sh=h/scale
 c.save();c.globalAlpha=alpha
 c.drawImage(video,(video.videoWidth-sw)/2,(video.videoHeight-sh)/2,sw,sh,x,y,w,h)
 c.restore()
}
