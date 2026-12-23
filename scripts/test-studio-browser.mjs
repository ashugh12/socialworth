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
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await evaluate('try{localStorage.clear()}catch{}')
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?create=studio'})
  await new Promise(ok=>setTimeout(ok,1800))
  const layout=await evaluate(`(()=>{const r=s=>{const b=document.querySelector(s).getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height}};return {width:innerWidth,height:innerHeight,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,card:r('#preview'),tools:r('.studioTools'),gallery:!!document.querySelector('#inspired')}})()`)
  assert.equal(layout.scrollW,layout.width);assert.equal(layout.gallery,false)
  if(!mobile){assert(layout.scrollH<=layout.height+2);assert(layout.card.y+layout.card.h<=layout.height+2)}
  assert(layout.card.w>=180)
  const buttons=await evaluate(`(()=>{const r=s=>document.querySelector(s).getBoundingClientRect();const a=r('#saveImage'),b=r('#record');return {left:a.left,right:b.right,overlap:a.right>b.left,height:b.height}})()`)
  assert(buttons.left>=0&&buttons.right<=layout.width&&!buttons.overlap&&buttons.height>=40)
  const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:layout.width,height:layout.scrollH,scale:1}})
  await fs.writeFile('/private/tmp/socialworth-guided-'+width+'.png',Buffer.from(shot.data,'base64'))
  const dialogs=await evaluate(`(()=>{document.querySelector('#browse').click();const catalog=document.querySelector('#catalog').open;document.querySelector('#stylePrompt').click();const opened=document.querySelector('#styleDialog').open&&!document.querySelector('#catalog').open;document.querySelector('#styleDialog').close();document.querySelector('#effects').click();const effects=document.querySelector('#controls').open;document.querySelector('#controls').close();return {opened,catalog,effects}})()`)
  assert(dialogs.opened&&dialogs.catalog&&dialogs.effects)
  const profile=await evaluate(`(async()=>{document.querySelector('#link').value='https://github.com/example';document.querySelector('#lookup').requestSubmit();for(let i=0;i<50&&(document.querySelector('#insightsOpen').hidden||document.querySelector('#record').disabled);i++)await new Promise(r=>setTimeout(r,100));const visible=!document.querySelector('#insightsOpen').hidden;document.querySelector('#insightsOpen').click();const open=document.querySelector('#insightsDialog').open,rows=document.querySelectorAll('#accounts li').length;document.querySelector('#insightsDialog').close();return {visible,open,rows,videoEnabled:!document.querySelector('#record').disabled}})()`)
  assert(profile.visible&&profile.open&&profile.rows===1&&profile.videoEnabled)
  console.log(width,layout,dialogs)
 }
 assert.deepEqual(errors,[])
}finally{ws?.close();chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
