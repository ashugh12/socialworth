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
  if(url.pathname==='/api/live-visitors'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({active:7}));return}
  if(url.pathname==='/api/presence'){res.end('{}');return}
  if(url.pathname==='/api/pulse'){res.end('{"ok":true}');return}
  if(url.pathname==='/api/card'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({id:'example',n:'GitHub',u:'https://github.com/example',worth:25,scope:'Public API',summary:{}}));return}
  if(url.pathname.startsWith('/api/')){res.statusCode=404;res.end('{}');return}
  const name=url.pathname==='/'?'/index.html':url.pathname==='/opengraph-image'?'/og.jpg':(url.pathname==='/enhance'||url.pathname==='/enhance/')?'/enhance.html':url.pathname
  const file=path.resolve(root,'.'+name)
  if(!file.startsWith(root+path.sep))throw Error()
  const ext=path.extname(file)
  res.setHeader('Content-Type',({'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml','.wasm':'application/wasm','.jpg':'image/jpeg','.png':'image/png','.mp4':'video/mp4','.woff2':'font/woff2'})[ext]||'application/octet-stream')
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
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
 await send('Runtime.enable');await send('Page.enable')

 for(const [width,height,mobile] of [[1440,900,false],[390,844,true]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile})
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'})
  await new Promise(ok=>setTimeout(ok,1200))
  const home=await evaluate(`(()=>({home:document.body.classList.contains('home'),live:document.querySelector('#liveCount').textContent,available:document.querySelectorAll('.platformTile.available').length,masked:document.querySelectorAll('.platformTile.masked').length,cta:document.querySelector('.heroCta').getAttribute('href'),enhance:!!document.querySelector('#homeEnhanceX'),width:document.documentElement.scrollWidth}))()`)
  assert(home.home&&home.live==='7'&&home.available===12&&home.masked===0&&home.cta==='/?create=x'&&home.enhance&&home.width===width)
  assert.equal(await evaluate("document.querySelector('#homeEnhanceX').getAttribute('href')"),'/enhance')
  assert.equal(await evaluate("document.querySelector('.artValue strong').textContent"),'Estimate')
  assert.equal(await evaluate("document.querySelector('.heroCopy h1').innerText.replace(/\\s+/g,' ').trim()"),'Your social worth is your networth.')
  assert.match(await evaluate("document.title"),/Your social worth is your networth/)
  assert.match(await evaluate("document.querySelector('meta[property=\"og:image\"]').content"),/\/opengraph-image$/)
  assert.match(await evaluate("document.querySelector('meta[property=\"og:description\"]').content"),/cinematic worth card/)
  assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/og.jpg')).ok,true)
  assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/opengraph-image')).ok,true)
  assert.equal((await fetch('http://127.0.0.1:'+server.address().port+'/robots.txt')).ok,true)
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/enhance'})
  await new Promise(ok=>setTimeout(ok,800))
  const kit=await evaluate(`(async()=>{const empty=document.querySelector('#enhanceStatus').textContent;const blob=await fetch('/art/studies/musk.jpg').then(r=>r.blob());const file=new File([blob],'photo.jpg',{type:'image/jpeg'});const input=document.querySelector('#enhancePhoto');const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event('change'));for(let i=0;i<50&&!/Ready|Add your X handle/.test(document.querySelector('#enhanceStatus').textContent);i++)await new Promise(r=>setTimeout(r,100));const canvas=document.querySelector('#enhancePreview');return {page:document.body.classList.contains('enhance'),path:location.pathname,empty,status:document.querySelector('#enhanceStatus').textContent,w:canvas.width,h:canvas.height}})()`)
  const editor=await evaluate(`(()=>({editor:!!document.querySelector('#enhanceEditor'),name:!!document.querySelector('#enhanceName'),role:!!document.querySelector('#enhanceRole'),services:!!document.querySelector('#enhanceServices'),fun:!!document.querySelector('#enhanceFun'),bannerPhoto:!!document.querySelector('#enhanceBannerPhoto'),bannerTab:!!document.querySelector('[data-enhance-tab=banner]'),zoom:!!document.querySelector('#enhanceZoom')}))()`)
  assert(kit.page&&kit.path==='/enhance'&&kit.w===1500&&kit.h===620&&/Upload a profile photo/.test(kit.empty)&&/Ready|Add your X handle/.test(kit.status)&&editor.editor&&editor.name&&editor.role&&editor.services&&editor.fun&&editor.bannerPhoto&&editor.bannerTab&&editor.zoom)
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'})
  await new Promise(ok=>setTimeout(ok,800))
  const shot=await send('Page.captureScreenshot',{format:'png'})
  await fs.writeFile('/private/tmp/socialworth-home-'+width+'.png',Buffer.from(shot.data,'base64'))
  await evaluate("document.querySelector('#inspirations').scrollIntoView()")
  await new Promise(ok=>setTimeout(ok,400))
  const gallery=await send('Page.captureScreenshot',{format:'png'})
  await fs.writeFile('/private/tmp/socialworth-gallery-'+width+'.png',Buffer.from(gallery.data,'base64'))
  const film=await evaluate(`(async()=>{
   const cards=[...document.querySelectorAll('.studyTile')];cards[0].click()
   const v=document.querySelector('#studyVideo')
   for(let i=0;i<70&&(!v.videoWidth||v.currentTime===0);i++)await new Promise(r=>setTimeout(r,100))
   const first={width:v.videoWidth,playing:!v.paused,title:document.querySelector('#studyTitle').textContent}
   document.querySelector('#nextStudy').click()
   const next=document.querySelector('#studyTitle').textContent,href=document.querySelector('#useStudy').getAttribute('href')
   document.querySelector('#closeStudy').click()
   return {count:cards.length,first,next,href,closed:!document.querySelector('#studyDialog').open}
  })()`)
  assert(film.count===6&&film.first.width===480&&film.first.playing&&film.next==='Lionel Messi'&&film.href.includes('style=Lionel+Messi')&&film.closed)
  await send('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/?create=x&style=Lionel+Messi'})
  await new Promise(ok=>setTimeout(ok,1200))
  assert.equal(await evaluate("document.querySelector('#connectDialog').open"),false)
  assert.equal(await evaluate("document.querySelector('#link').placeholder"),'Paste your X profile link')
  assert.equal(await evaluate("document.querySelector('#inspiration').value"),'Lionel Messi')
  assert.equal(await evaluate("!!document.querySelector('#uploadPhoto')&&!!document.querySelector('#photoFile')"),true)
  console.log('Home',width,home)
 }
 assert.deepEqual(errors,[])
}finally{ws?.close();chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
