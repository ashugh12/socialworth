import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
import {shareDestinations} from '../creator/mp4-export.js'
const links=shareDestinations('https://example.com/?c=abc')
assert.equal(new URL(links.x).searchParams.get('url'),'https://example.com/?c=abc')
assert.equal(new URL(links.linkedin).searchParams.get('url'),'https://example.com/?c=abc')
const root=path.resolve('dist-creator/client'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-mp4-'))
const server=createServer(async(req,res)=>{
 try{
  const name=new URL(req.url,'http://localhost').pathname
  if(name==='/test'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>MP4 test</title>');return}
  const file=path.resolve(root,'.'+name)
  if(!file.startsWith(root+path.sep))throw Error()
  res.setHeader('Content-Type',file.endsWith('.wasm')?'application/wasm':file.endsWith('.js')?'text/javascript':'application/octet-stream')
  res.end(await fs.readFile(file))
 }catch{res.statusCode=404;res.end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const chrome=spawn(process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'--autoplay-policy=no-user-gesture-required','about:blank'],{stdio:'ignore'})
let ws
try{
 let port
 for(let i=0;i<100;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break}catch{await new Promise(ok=>setTimeout(ok,150))}}
 if(!port)throw Error('Chrome did not start')
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no})
 let seq=0;const pending=new Map()
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(pending.has(m.id)){const {ok,no}=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}}
 const send=(method,params={})=>new Promise((ok,no)=>{const id=++seq;pending.set(id,{ok,no});ws.send(JSON.stringify({id,method,params}))})
 await send('Page.enable')
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/test'})
 await new Promise(ok=>setTimeout(ok,500))
 const result=await send('Runtime.evaluate',{awaitPromise:true,returnByValue:true,timeout:180000,expression:`(async()=>{
  const {toMp4}=await import('/mp4-export.js')
  const canvas=document.createElement('canvas');canvas.width=180;canvas.height=320;document.body.append(canvas)
  const ctx=canvas.getContext('2d'),stream=canvas.captureStream(15)
  const audio=new AudioContext();await audio.resume()
  const dest=audio.createMediaStreamDestination(),osc=audio.createOscillator()
  osc.connect(dest);osc.start();stream.addTrack(dest.stream.getAudioTracks()[0])
  const rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp8,opus'}),parts=[]
  const done=new Promise((ok,no)=>{rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)};rec.onstop=ok;rec.onerror=no})
  rec.start()
  let i=0;const timer=setInterval(()=>{ctx.fillStyle='hsl('+((i++*25)%360)+' 80% 50%)';ctx.fillRect(0,0,180,320)},60)
  await new Promise(ok=>setTimeout(ok,1100));clearInterval(timer);rec.stop();await done
  const mp4=await toMp4(new Blob(parts,{type:'video/webm'}))
  const bytes=new Uint8Array(await mp4.slice(0,16).arrayBuffer())
  const signature=String.fromCharCode(...bytes.slice(4,8))
  const video=document.createElement('video');video.src=URL.createObjectURL(mp4)
  await new Promise((ok,no)=>{video.onloadedmetadata=ok;video.onerror=no})
  stream.getTracks().forEach(t=>t.stop());osc.stop();await audio.close()
  return {type:mp4.type,signature,size:mp4.size,width:video.videoWidth,height:video.videoHeight,duration:video.duration}
 })()`})
 if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text)
 const data=result.result.value
 assert.equal(data.signature,'ftyp');assert.equal(data.type,'video/mp4');assert.equal(data.width,180);assert.equal(data.height,320);assert(data.size>1000)
 console.log('Browser MP4 conversion and playback passed',data)
}finally{ws?.close();chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
