import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
function fakeWorker(){
 let count=0
 const w=(text,x,y,width=60,height=20)=>({text,x,y,width,height})
 const base=[w('Analytics',470,20),w('Overview',480,65),w('@Fixture',40,730,110)]
 const overview=[...base,w('Account',400,110,80),w('overview',488,110,90)]
 for(let i=0;i<7;i++)overview.push(w('Dec',410+i*100,420,36),w(String(16+i),452+i*100,420,22))
 const first=[w('Impressions',400,540,106),w('Engagement',575,540,100),w('rate',680,540,35),w('Engagements',760,540,110),w('Replies',950,540,60),w('6.6K',400,580,75,30),w('3%',575,580,30,30),w('202',760,580,48,30),w('58',950,580,32,30)]
 const second=[w('Likes',400,660,43),w('Reposts',575,660,60),w('89',400,700,32,30),w('4',575,700,18,30)]
 return Promise.resolve({setParameters:async()=>{},terminate:async()=>{},recognize:async()=>{
  await new Promise(r=>setTimeout(r,120))
  const words=count++===0?[...overview,...first]:[...base,...first,...second]
  const rows=words.map(v=>['5','1','1','1','1','1',v.x,v.y,v.width,v.height,'99',v.text].join('\t'))
  return {data:{tsv:'level\tpage\tblock\tpar\tline\tword\tleft\ttop\twidth\theight\tconf\ttext\n'+rows.join('\n')}}
 }})
}
const root=path.resolve('dist-creator/client'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-studio-'))
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/ocr/tesseract.min.js'){res.setHeader('Content-Type','text/javascript');res.end('globalThis.Tesseract={createWorker:'+fakeWorker.toString()+'}');return}
  if(url.pathname==='/ocr-read.js'){res.setHeader('Content-Type','text/javascript');res.end('globalThis.screenshotWorker='+fakeWorker.toString());return}
  if(url.pathname==='/api/pulse'){res.end('{"ok":true}');return}
  if(url.pathname==='/api/card'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({id:'example',n:'GitHub',u:'https://github.com/example',worth:25,scope:'Public API',summary:{}}));return}
  if(url.pathname.startsWith('/api/')){res.statusCode=404;res.end('{}');return}
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(!file.startsWith(root+path.sep))throw Error()
  const ext=path.extname(file)
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm','.jpg':'image/jpeg','.woff2':'font/woff2'})[ext]||'application/octet-stream')
  res.end(await fs.readFile(file))
 }catch{res.statusCode=404;res.end()}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const chrome=spawn(process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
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
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
 await send('Runtime.enable');await send('Page.enable')

 await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  const originalFetch=window.fetch.bind(window)
  window.fetch=(url,options)=>String(url).includes('socialworth-leaderboard.dotingferry32.chatgpt.site/api/connected-x')?Promise.resolve(new Response('{}',{status:200})):originalFetch(url,options)
  navigator.mediaDevices.getDisplayMedia=async()=>{
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=768
   const ctx=canvas.getContext('2d');let light=false
   const draw=()=>{light=!light;ctx.fillStyle=light?'#fff':'#000';ctx.fillRect(0,0,1024,768)}
   draw();const stream=canvas.captureStream(10),track=stream.getVideoTracks()[0]
   track.getSettings=()=>({displaySurface:'browser'})
   const timer=setInterval(()=>{if(track.readyState==='ended'){clearInterval(timer);return}draw()},300)
   return stream
  }`})
 await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?create=studio'})
 await new Promise(ok=>setTimeout(ok,1500))
 const result=await evaluate(`(async()=>{
  document.querySelector('#connectX').click()
  const seen=[document.querySelector('#connectPercent').textContent]
  const observer=new MutationObserver(()=>{const p=document.querySelector('#connectPercent').textContent;if(seen.at(-1)!==p)seen.push(p)})
  observer.observe(document.querySelector('#connectPercent'),{childList:true,subtree:true})
  document.querySelector('#shareAnalytics').click()
  for(let i=0;i<150&&document.querySelector('#connectionDone').hidden;i++)await new Promise(r=>setTimeout(r,200))
  const done=!document.querySelector('#connectionDone').hidden
  const text=document.querySelector('#connectProgress').textContent
  const value=document.querySelector('#connectMeter').value
  const steps=document.querySelector('#connectSteps').textContent
  if(done)document.querySelector('#connectionDone').click()
  document.querySelector('#connectX').click()
  const canDisconnect=!document.querySelector('#disconnectX').hidden
  document.querySelector('#disconnectX').click()
  const disconnected=!document.querySelector('#connectX').classList.contains('connected')
  observer.disconnect()
  return {done,text,value,steps,seen,canDisconnect,disconnected}
 })()`)
 console.log(result)
 assert(result.done&&result.canDisconnect&&result.disconnected&&result.value===9&&result.steps==='9 of 9 tasks'&&result.seen.includes('100%')&&result.seen.includes('22%'))
}finally{ws?.close();chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
