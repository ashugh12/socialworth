import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'
const manual=process.env.TEST_CONFIRM_WEEK==='1'
const root=path.resolve('dist-creator/client'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-studio-'))
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/api/pulse'){res.end('{"ok":true}');return}
  if(url.pathname==='/api/card'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({id:'example',n:'GitHub',u:'https://github.com/example',worth:25,scope:'Public API',summary:{}}));return}
  if(url.pathname.startsWith('/api/')){res.statusCode=404;res.end('{}');return}
  const file=path.resolve(root,'.'+(url.pathname==='/'?'/index.html':url.pathname))
  if(!file.startsWith(root+path.sep))throw Error()
  const ext=path.extname(file)
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm','.jpg':'image/jpeg','.woff2':'font/woff2','.gz':'application/gzip'})[ext]||'application/octet-stream')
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
   const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=1000
   const ctx=canvas.getContext('2d')
   const draw=()=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,1500,1000);ctx.fillStyle='#111'
    const text=(s,x,y,size=26)=>{ctx.font=size+'px Arial';ctx.fillText(s,x,y)}
    text('Analytics',400,50);text('Overview',400,95);text('Account overview',400,150)
    if(!${manual})text('12/17/2026 - 12/23/2026',400,220)
    for(const [name,value,x,y] of [['Impressions','6.6K',400,550],['Engagement rate','3%',660,550],['Engagements','202',940,550],['Replies','58',1200,550],['Likes','89',400,700],['Reposts','4',660,700]]){
     text(name,x,y);text(value,x,y+44,40)
    }
   }
   draw();const stream=canvas.captureStream(10),track=stream.getVideoTracks()[0]
   track.getSettings=()=>({displaySurface:'browser'})
   const timer=setInterval(()=>{if(track.readyState==='ended'){clearInterval(timer);return}draw()},500)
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
  for(let i=0;i<150&&!document.querySelector('#connectProgress').textContent.includes('Enter your X profile');i++)await new Promise(r=>setTimeout(r,200))
  const field=document.querySelector('#xHandle');field.value='@Fixture';field.dispatchEvent(new Event('input'))
  if(${manual}){
   for(let i=0;i<150&&document.querySelector('#confirmWeek').hidden;i++)await new Promise(r=>setTimeout(r,200))
   document.querySelector('#confirmWeek').click()
  }
  for(let i=0;i<450&&document.querySelector('#connectionDone').hidden;i++)await new Promise(r=>setTimeout(r,200))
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
