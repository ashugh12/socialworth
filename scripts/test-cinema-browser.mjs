import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const root=path.resolve('dist-creator/client'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-studio-'))
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/api/pulse'){res.end('{"ok":true}');return}
  if(url.pathname==='/api/card'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({id:'example',n:'GitLab',u:'https://gitlab.com/example',worth:25,scope:'Public API',summary:{}}));return}
  if(url.pathname.startsWith('/api/')){res.statusCode=404;res.end('{}');return}
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(!file.startsWith(root+path.sep))throw Error()
  const ext=path.extname(file)
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm','.jpg':'image/jpeg','.woff2':'font/woff2'})[ext]||'application/octet-stream')
  res.end(await fs.readFile(file))
 }catch{res.statusCode=404;res.end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const chrome=spawn(process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
let ws
try{
 let port
 for(let i=0;i<100;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break}catch{await new Promise(ok=>setTimeout(ok,150))}}
 if(!port)throw Error('Chrome did not start')
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no})
 let seq=0;const pending=new Map(),errors=[]
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.text);if(pending.has(m.id)){const {ok,no}=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}}
 const send=(method,params={})=>new Promise((ok,no)=>{const id=++seq;pending.set(id,{ok,no});ws.send(JSON.stringify({id,method,params}))})
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
 await send('Runtime.enable');await send('Page.enable')

 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?create=studio'})
 await new Promise(ok=>setTimeout(ok,1800))
 const shots=await evaluate(`(async()=>{
  const {drawCinemaCard,cameraShot,projectPoint}=await import('/cinema-camera.js')
  const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=320
  const sc=sheet.getContext('2d'),c=document.createElement('canvas'),tex=document.createElement('canvas')
  c.width=720;c.height=1280;tex.width=720;tex.height=1280
  const g=c.getContext('2d'),times=[.10,.32,.50,.66,.82,.96],names=[]
  for(let i=0;i<times.length;i++){
   const t=times[i];names.push(cameraShot(t).name)
   drawCinemaCard(g,t,{texture:tex,hue:265,paintBackdrop:(ctx)=>{ctx.fillStyle='#241747';ctx.fillRect(0,0,720,1280)},paintFace:(ctx,_,back)=>{
    const grad=ctx.createLinearGradient(0,0,720,1280);grad.addColorStop(0,back?'#1459a0':'#bd4be4');grad.addColorStop(1,'#11182f');ctx.fillStyle=grad;ctx.fillRect(0,0,720,1280)
    ctx.fillStyle='white';ctx.textAlign='center';ctx.font='bold 68px sans-serif';ctx.fillText(back?'PLATFORMS':'$12,480',360,640)
   }})
   sc.drawImage(c,i*180,0,180,320)
   const p=projectPoint([100,100,8],cameraShot(t));if(!p.every(Number.isFinite))throw Error('Invalid projection')
  }
  return {names,png:sheet.toDataURL()}
 })()`)
 assert.deepEqual(shots.names,['Portrait','Hold','Turn','Profiles','Hero','Close'])
 await fs.writeFile('/private/tmp/socialworth-cinema-shots.png',Buffer.from(shots.png.split(',')[1],'base64'))
 const music=await evaluate(`(async()=>{
  document.querySelector('#music').click()
  const choices=[...document.querySelectorAll('#trackChoices button')]
  choices.find(b=>b.textContent==='Club energy').click()
  document.querySelector('#previewMusic').click()
  await new Promise(r=>setTimeout(r,300))
  const playing=document.querySelector('#previewMusic').getAttribute('aria-pressed')==='true'
  document.querySelector('#previewMusic').click()
  document.querySelector('#controls .dismiss').click()
  return {count:choices.length,playing,selected:localStorage.getItem('sw-soundtrack')}
 })()`)
 assert(music.count===4&&music.playing&&music.selected==='club')
 const tracks=await evaluate(`(async()=>{
  const {cinematicScore,soundtracks}=await import('/cinematic-score.js'),levels={}
  for(const track of Object.keys(soundtracks)){
   const audio=new OfflineAudioContext(2,44100*3,44100)
   cinematicScore(audio,audio.destination,3,{track})
   const buffer=await audio.startRendering(),data=buffer.getChannelData(0)
   let energy=0;for(const sample of data)energy+=sample*sample
   levels[track]=Math.sqrt(energy/data.length)
  }
  return levels
 })()`)
 assert(Object.values(tracks).every(level=>level>.005&&level<.8))
 console.log('Soundtrack levels',tracks)
 const setup=await evaluate(`(async()=>{
  document.querySelector('#link').value='https://gitlab.com/example'
  document.querySelector('#lookup').requestSubmit()
  for(let i=0;i<80&&document.querySelector('#record').disabled;i++)await new Promise(r=>setTimeout(r,100))
  document.querySelector('#sound').checked=true
  if(document.querySelector('#record').disabled)throw Error('Record unavailable')
  document.querySelector('#record').click();return true
 })()`)
 assert(setup)
 const video=await evaluate(`(async()=>{
  for(let i=0;i<900&&document.querySelector('#ready').hidden;i++)await new Promise(r=>setTimeout(r,200))
  const v=document.querySelector('#player video'),progress=document.querySelector('#progress')?.textContent
  if(!v)return {ready:false,progress,body:document.querySelector('dialog[open]')?.innerText}
  for(let i=0;i<100&&!v.videoWidth;i++)await new Promise(r=>setTimeout(r,100))
  const blob=await (await fetch(v.src)).blob(),bytes=new Uint8Array(await blob.slice(0,16).arrayBuffer())
  const data=new Uint8Array(await blob.arrayBuffer())
  let tracks=''
  for(let i=0;i<data.length;i+=8192)tracks+=String.fromCharCode(...data.subarray(i,i+8192))
  const audioContext=new OfflineAudioContext(1,44100,44100)
  const decoded=await audioContext.decodeAudioData(data.buffer)
  const channel=decoded.getChannelData(0)
  let energy=0
  for(let i=0;i<channel.length;i++)energy+=channel[i]*channel[i]
  return {ready:true,type:blob.type,bytes:blob.size,header:String.fromCharCode(...bytes),audio:tracks.includes('soun'),rms:Math.sqrt(energy/channel.length),duration:Number.isFinite(v.duration)?v.duration:null,width:v.videoWidth,height:v.videoHeight}
 })()`)
 console.log('Cinema export',video)
 assert(video.ready&&video.type==='video/mp4'&&video.header.includes('ftyp')&&video.audio&&video.rms>.005&&video.bytes>10000&&video.width===720&&video.height===1280)
 const frames=await evaluate(`(async()=>{
  const v=document.querySelector('#player video');v.pause()
  const sheet=document.createElement('canvas');sheet.width=1080;sheet.height=320
  const ctx=sheet.getContext('2d')
  for(const [i,p] of [.10,.32,.50,.66,.82,.96].entries()){
   await new Promise((ok,no)=>{v.onseeked=ok;v.onerror=no;v.currentTime=v.duration*p})
   ctx.drawImage(v,i*180,0,180,320)
  }
  return sheet.toDataURL()
 })()`)
 await fs.writeFile('/private/tmp/socialworth-cinema-export.png',Buffer.from(frames.split(',')[1],'base64'))
 assert.deepEqual(errors,[])
}finally{ws?.close();chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
