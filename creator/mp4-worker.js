// Single-threaded FFmpeg runs off the UI thread. Video stays on the device.
importScripts('./ffmpeg/ffmpeg-core.js')
self.onmessage=async({data})=>{
 try{
  const wasmURL=new URL('./ffmpeg/ffmpeg-core.wasm',self.location.href).href
  const mainScriptUrlOrBlob=new URL('./ffmpeg/ffmpeg-core.js',self.location.href).href+'#'+btoa(JSON.stringify({wasmURL}))
  const core=await createFFmpegCore({mainScriptUrlOrBlob})
  core.setProgress(({progress})=>self.postMessage({type:'progress',progress}))
  core.FS.writeFile('input.bin',new Uint8Array(data))
  const code=core.exec('-i','input.bin','-c:v','libx264','-preset','ultrafast','-crf','23','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-ar','48000','-ac','2','-movflags','+faststart','output.mp4')
  if(code!==0)throw Error('Encoding failed')
  const output=core.FS.readFile('output.mp4').slice()
  self.postMessage({type:'done',data:output.buffer},[output.buffer])
 }catch(error){self.postMessage({type:'error',message:error.message||'MP4 conversion failed'})}
}
