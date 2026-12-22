export async function toMp4(blob,{signal,onProgress=()=>{}}={}){
 if(signal?.aborted)throw new DOMException('Aborted','AbortError')
 if(blob.type.split(';')[0]==='video/mp4')return blob
 const input=await blob.arrayBuffer()
 if(signal?.aborted)throw new DOMException('Aborted','AbortError')
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL('./mp4-worker.js',import.meta.url))
  const finish=(error,value)=>{
   clearTimeout(timer);worker.terminate();signal?.removeEventListener('abort',abort)
   if(error)reject(error);else resolve(value)
  }
  const abort=()=>finish(new DOMException('Aborted','AbortError'))
  const timer=setTimeout(()=>finish(Error('MP4 conversion timed out.')),300000)
  signal?.addEventListener('abort',abort,{once:true})
  worker.onerror=()=>finish(Error('MP4 conversion failed.'))
  worker.onmessage=({data})=>{
   if(data.type==='progress')onProgress(Math.max(0,Math.min(1,Number(data.progress)||0)))
   if(data.type==='error')finish(Error(data.message))
   if(data.type==='done')finish(null,new Blob([data.data],{type:'video/mp4'}))
  }
  worker.postMessage(input,[input])
 })
}
export function shareDestinations(cardUrl){
 const x=new URL('https://twitter.com/intent/tweet')
 x.searchParams.set('text','My Socialworth card')
 x.searchParams.set('url',cardUrl)
 const linkedin=new URL('https://www.linkedin.com/sharing/share-offsite/')
 linkedin.searchParams.set('url',cardUrl)
 return {x:x.href,linkedin:linkedin.href}
}
