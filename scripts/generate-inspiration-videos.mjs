// Rebuild the six original, illustrated homepage preview films in Chrome.
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
const root=path.resolve('creator'),profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-film-'))
const output=path.join(root,'art','films');await fs.mkdir(output,{recursive:true})
const page=`<!doctype html><link rel="icon" href="data:,"><canvas width="480" height="720"></canvas><script>window.addEventListener('error',e=>fetch('/error',{method:'POST',body:e.message}));window.addEventListener('unhandledrejection',e=>fetch('/error',{method:'POST',body:String(e.reason)}))</script><script type="module">
import {cinematicScore} from '/cinematic-score.js'
const names=['Cristiano Ronaldo','Lionel Messi','Taylor Swift','Elon Musk','MrBeast','Virat Kohli']
const slugs=['ronaldo','messi','swift','musk','mrbeast','kohli']
const colors=['#17644d','#235699','#84538d','#53692b','#086f80','#862e37']
const image=new Image();image.src='/art/celebrity-icons.png';await image.decode()
const c=document.querySelector('canvas'),g=c.getContext('2d')
const type=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
if(!type)throw Error('No recorder')
for(let index=0;index<names.length;index++){
 const audio=new AudioContext();await audio.resume()
 const dest=audio.createMediaStreamDestination(),stream=c.captureStream(24)
 stream.addTrack(dest.stream.getAudioTracks()[0])
 function frame(t){
  const p=t/4,grad=g.createLinearGradient(0,0,480,720)
  grad.addColorStop(0,'#f4edda');grad.addColorStop(.48,'#d8cfb5');grad.addColorStop(1,colors[index])
  g.fillStyle=grad;g.fillRect(0,0,480,720)
  g.strokeStyle='#413b2825';g.lineWidth=1
  for(let k=0;k<18;k++){g.beginPath();g.ellipse(240,350,170+k*12,245+k*9,-.4,0,Math.PI*2);g.stroke()}
  g.save();g.translate(240,350+9*Math.sin(p*6.28));g.rotate(-.06+.075*Math.sin(p*6.28))
  const sx=.92+.06*Math.sin(p*6.28);g.scale(sx,sx)
  g.shadowColor='#24201580';g.shadowBlur=28;g.shadowOffsetY=20
  g.fillStyle=colors[index];g.beginPath();g.roundRect(-167,-282,334,564,22);g.fill()
  g.shadowColor='transparent';g.save();g.beginPath();g.roundRect(-167,-282,334,564,22);g.clip()
  const zoom=1+.045*Math.sin(p*Math.PI),size=334*zoom
  g.drawImage(image,(index%3)*512,Math.floor(index/3)*512,512,512,-size/2,-282-(size-334)/2,size,size)
  const shade=g.createLinearGradient(0,-40,0,282);shade.addColorStop(0,colors[index]+'00');shade.addColorStop(.4,colors[index]);shade.addColorStop(1,'#15151d')
  g.fillStyle=shade;g.fillRect(-167,-40,334,322)
  g.fillStyle='#fff6e5';g.font='600 11px system-ui';g.fillText('SOCIALWORTH  /  DESIGN STUDY',-145,-253)
  g.font='600 12px system-ui';g.fillStyle='#e7dbbc';g.fillText('CELEBRITY INSPIRATION',-145,65)
  g.fillStyle='white';g.font='700 26px system-ui';g.fillText(names[index],-145,100,290)
  g.font='700 53px system-ui';g.fillText('$ —',-145,166)
  g.font='500 12px system-ui';g.fillStyle='#e7dbbc';g.fillText('X  ·  WORTH CARD PREVIEW',-145,224)
  const shine=g.createLinearGradient(-440+p*760,0,-340+p*760,0)
  shine.addColorStop(0,'#ffffff00');shine.addColorStop(.5,'#ffffff25');shine.addColorStop(1,'#ffffff00')
  g.fillStyle=shine;g.fillRect(-167,-282,334,564);g.restore();g.restore()
 }
 frame(0)
 const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:1800000}),chunks=[]
 recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
 const stopped=new Promise(resolve=>recorder.onstop=resolve)
 recorder.start();cinematicScore(audio,dest,4,{track:['cinematic','neon','arcade','club','arcade','cinematic'][index],seed:index})
 const start=performance.now()
 await new Promise(resolve=>{function tick(now){const t=Math.min(4,(now-start)/1000);frame(t);if(t<4)requestAnimationFrame(tick);else resolve()}requestAnimationFrame(tick)})
 recorder.stop();await stopped
 const mime=recorder.mimeType.split(';')[0],ext=mime==='video/mp4'?'mp4':'webm'
 const response=await fetch('/save/'+slugs[index]+'.'+ext,{method:'POST',body:new Blob(chunks,{type:mime})})
 if(!response.ok)throw Error('Save failed')
 stream.getTracks().forEach(t=>t.stop());await audio.close()
}
await fetch('/done',{method:'POST'})
</script>`
let finish,fail
const completed=new Promise((ok,no)=>{finish=ok;fail=no})
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost')
  if(url.pathname==='/'){res.setHeader('Content-Type','text/html');res.end(page);return}
  if(url.pathname==='/done'){res.end('ok');finish();return}
  if(url.pathname==='/error'){let message='';for await(const chunk of req)message+=chunk;res.end();fail(Error(message));return}
  if(req.method==='POST'&&/^\/save\/(ronaldo|messi|swift|musk|mrbeast|kohli)\.(mp4|webm)$/.test(url.pathname)){
   const parts=[];for await(const chunk of req)parts.push(chunk)
   await fs.writeFile(path.join(output,path.basename(url.pathname)),Buffer.concat(parts));res.end('ok');return
  }
  const file=path.resolve(root,'.'+url.pathname)
  if(!file.startsWith(root+path.sep))throw Error()
  res.setHeader('Content-Type',file.endsWith('.js')?'text/javascript':'image/png');res.end(await fs.readFile(file))
 }catch(error){res.statusCode=404;res.end();if(req.url?.startsWith('/save/'))fail(error)}
})
await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
const chrome=spawn(process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--disable-gpu','--autoplay-policy=no-user-gesture-required','--disable-background-timer-throttling','--disable-renderer-backgrounding','--user-data-dir='+profile,'http://127.0.0.1:'+server.address().port],{stdio:'ignore'})
const timer=setTimeout(()=>fail(Error('Generation timed out')),120000)
try{await completed;console.log('Saved six preview films to',output)}
finally{clearTimeout(timer);chrome.kill();server.close();await new Promise(ok=>setTimeout(ok,500));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
