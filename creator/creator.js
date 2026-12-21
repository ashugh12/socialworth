import {compose,atmosphere} from './world.js'
const $=s=>document.querySelector(s), canvas=$('#preview'),ctx=canvas.getContext('2d')
const sessionSeed=crypto.getRandomValues(new Uint32Array(1))[0]
let seed=0,variation=0,speed=1
const promptBox=$('#inspiration')
function hash(text){
 let h=2166136261
 for(const ch of text)h=Math.imul(h^ch.codePointAt(0),16777619)
 return h>>>0
}
function rand(i){const v=Math.sin(i*37.053+seed%93281)*17532.324;return v-Math.floor(v)}
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=performance.now(),frozen=2900
const logos={}
for(const name of ['x','instagram','github','gitlab','devdotto','linkedin','youtube','bluesky','mastodon','threads','tiktok','reddit']){
 const img=new Image();img.src='icons/'+name+'.svg';logos[name]=img
}
function label(c,str,x,y,size,color='white',font='Display',max=620,weight=750){
 c.fillStyle=color;c.font=weight+' '+size+'px '+font+',sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,max)
}
function rect(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
const sample=['Instagram','GitHub','X','LinkedIn'].map(n=>({id:'midnight',n,scope:'Sample'}))
const accounts=[]
let back=false,model={id:'midnight',worth:1280,scope:'Sample'},style=0,shift=0,direction
const styles=['Ronin','Nova']
const assets=['ronin.jpg','nova.jpg','brand/mark.svg'].map(src=>{const img=new Image();img.src=src;return img})
const iconName=n=>n==='DEV Community'?'devdotto':n.toLowerCase()
const money=v=>v==null?'—':v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:Number.isInteger(v)?0:2})
const list=()=>accounts.length?accounts:sample
const ideas=['Ronin · Fire','Nova · Rain','Ronin · Snow','Nova · Neon']
function direct(){
 const p=promptBox.value.toLowerCase()
 seed=hash(p+list().map(x=>x.id+x.n).join('/')+variation+sessionSeed)
 const nova=/nova|cyber|future|neon|tokyo|city|galax|blue|girl|electric|night/.test(p)
 style=/ronin|samurai|warrior/.test(p)?0:nova?1:variation%2
 direction=compose(p|| (style?'neon rain':'fire'),seed,rand)
 speed=direction.speed
 $('#direction').textContent=styles[style]+' · '+direction.mood+' · 360° video'
 for(const b of $('#styles').children)b.setAttribute('aria-pressed',b.textContent===promptBox.value)
 updateFlip();restart()
}
function suggest(){
 $('#styles').replaceChildren(...ideas.map(text=>{
 const b=document.createElement('button');b.textContent=text
 b.onclick=()=>{promptBox.value=text;variation=0;back=false;direct()}
 return b
 }))
}
function imprint(c,text,x,y,size,max,color='#fff',weight=600,align='left'){
 c.font=weight+' '+size+'px Inter, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(text,x,y,max)
}
function badge(c,n,x,y,size){
 const img=logos[iconName(n)]
 rect(c,x-size/2,y-size/2,size,size,size*.29,'#fff')
 if(img?.naturalWidth)c.drawImage(img,x-size*.31,y-size*.31,size*.62,size*.62)
}
function face(c,t,reverse){
 const items=list(),n=items.length,art=assets[style],accent=style?'#91dfff':'#ffb388'
 c.save()
 c.fillStyle='#0b090f';c.fillRect(0,0,720,1280)
 if(art.naturalWidth){
  c.save()
  c.globalAlpha=reverse?.36:1
  const w=style?826:814
  c.drawImage(art,art.naturalWidth-w,0,w,941,0,0,720,941*720/w)
  c.restore()
 }
 const shade=c.createLinearGradient(0,0,0,900)
 shade.addColorStop(0,'#08061099');shade.addColorStop(.23,'#0b090f00');shade.addColorStop(.56,reverse?'#0b090fc9':'#0b090f11');shade.addColorStop(.92,'#0b090f');shade.addColorStop(1,'#0b090f')
 c.fillStyle=shade;c.fillRect(0,0,720,1280)
 if(direction.pigment!=null||variation){
  c.save();c.globalCompositeOperation='soft-light';c.fillStyle='hsl('+(direction.pigment??rand(75)*360)+' 88% 56% / .57)';c.fillRect(0,0,720,820);c.restore()
 }
 c.save()
 c.globalAlpha=reverse?.22:.76
 c.beginPath();c.rect(0,0,720,775);c.clip()
 atmosphere(c,direction,t*speed,0,0)
 c.restore()
 if(assets[2].naturalWidth)c.drawImage(assets[2],50,48,60,60)
 imprint(c,'Socialworth',125,80,34,255)
 if(!accounts.length)imprint(c,'SAMPLE',668,80,23,130,'white',650,'right')
 if(reverse){
  label(c,'Social profiles',360,207,65)
  const gap=Math.min(148,874/n),start=692-gap*(n-1)/2
  items.forEach((a,i)=>{
   const y=start+i*gap,s=Math.min(75,gap*.73)
   rect(c,46,y-gap*.448,628,gap*.896,Math.min(gap*.22,26),'#17141ef2')
   badge(c,a.n,91+s*.16,y,s)
   imprint(c,a.n,160,y-16,22,467,accent,580)
   imprint(c,'@'+a.id,160,y+15,Math.min(35,gap*.39),485)
  })
  label(c,'Your social worth is your networth.',360,1199,43,'#fff','SerifArt',610,400)
 }else{
  label(c,'@'+model.id,360,712,42,'#fff','Display',582,650)
  const total=model.worth==null?'Profile card':money(model.worth)
  label(c,total,360,843,model.worth==null?92:150,'white','Display',614)
  const count=items.filter(a=>a.worth!=null).length
  const detail=model.worth==null?'METRICS UNAVAILABLE':!accounts.length?'SAMPLE MONTHLY ESTIMATE':count<n?'MONTHLY EST.  ·  '+count+' OF '+n+' PRICED':items.every(a=>a.scope==='Audience only')?'MONTHLY EST.  ·  AUDIENCE ONLY':'ESTIMATED MONTHLY WORTH'
  imprint(c,detail,360,954,25,617,accent,620,'center')
  rect(c,79,1015,562,2,1,'#ffffff29')
  const cols=n>7?Math.ceil(n/2):n,s=n>7?65:Math.min(84,551/cols),step=s+15
  items.forEach((a,i)=>{
   const row=Math.floor(i/cols),len=Math.min(cols,n-row*cols)
   badge(c,a.n,360+(i%cols-(len-1)*.5)*step,n>7?1087+row*83:1120,s)
  })
  if(n<=7)imprint(c,n+' '+(n===1?'profile':'profiles'),360,1214,26,550,'#c7becd',500,'center')
 }
 c.restore()
}
function draw(t){
 face(ctx,t,back)
}
const texture=document.createElement('canvas')
texture.width=720;texture.height=1280
const painter=texture.getContext('2d')
function angleAt(t){
 const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
 return Math.PI*(ease((t-.18)/.18)+ease((t-.67)/.18))
}
function scene(c,i,t){
 const angle=angleAt(t),s=Math.sin(angle),cos=Math.cos(angle)
 const a=Math.abs(cos),side=cos<0?-1:1
 const scale=.91-.15*s*s
 const bg=c.createRadialGradient(360,600,20,360,600,760)
 bg.addColorStop(0,style?'#43236d':'#632c21');bg.addColorStop(1,'#050408')
 c.fillStyle=bg;c.fillRect(0,0,720,1280)
 c.save();c.globalAlpha=.42;atmosphere(c,direction,t,0,0);c.restore()
 painter.clearRect(0,0,720,1280);painter.save()
 painter.beginPath();painter.roundRect(0,0,720,1280,52);painter.clip()
 face(painter,t,side<0)
 const sheen=painter.createLinearGradient(0,0,720,0)
 sheen.addColorStop(0,'#ffffff00');sheen.addColorStop(.5+.44*s,'#ffffff40');sheen.addColorStop(1,'#ffffff00')
 painter.globalAlpha=Math.abs(s);painter.fillStyle=sheen;painter.fillRect(0,0,720,1280)
 painter.globalAlpha=1;painter.lineWidth=4;painter.strokeStyle='#ffffff6e';painter.stroke();painter.restore()
 if(a>.99998){c.drawImage(texture,360-360*scale,640-640*scale,720*scale,1280*scale);return}
 // Project vertical strips onto a rotating plane. Each side has its own upright texture.
 const edge=side*s,depth=x=>scale*1970/(1970+x*edge),left=x=>360+x*a*depth(x)
 const near=edge>0?-360:360
 const thick=Math.abs(s)*9
 rect(c,left(near)-thick/2,640-608*depth(near),thick,1216*depth(near),thick/2,style?'#ada3d3':'#f9bb8e')
 if(a<.004)return
 for(let x=-360;x<360;x+=3){
  const height=1280*depth(x+1.5)
  c.drawImage(texture,x+360,0,3,1280,left(x),640-height/2,left(x+3)-left(x)+.66,height)
 }
}
function updateFlip(){
 $('#duration').textContent=(accounts.length>6?12:accounts.length>3?9:7)+' sec · 360°'
 $('#flip').textContent=back?'Show worth':'Show profiles'
 $('#flip').setAttribute('aria-pressed',String(back))
 $('#saveImage').textContent=back?'Save back':'Save card'
 canvas.setAttribute('aria-label',back?list().map(a=>a.n+' @'+a.id).join(', '):'@'+model.id+' · '+money(model.worth)+' · '+list().length+' profiles')
}
function flip(){
 back=!back;updateFlip();draw(.49)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)canvas.animate([{transform:'rotateY(-88deg)'},{transform:'rotateY(0deg)'}],{duration:260,easing:'ease-out'})
}
$('#flip').onclick=flip
canvas.onclick=flip

promptBox.oninput=()=>{variation=0;direct()}
promptBox.onkeydown=e=>{if(e.key==='Enter'&&!busy&&!e.isComposing)$('#record').click()}
$('#random').onclick=()=>{variation++;suggest();back=false;direct()}
const screen=$('.screen')
let dx=0,dy=0
function tilt(x,y){
 dx=x;dy=y
 screen.style.setProperty('--rx',(-y*10)+'deg')
 screen.style.setProperty('--ry',(x*14)+'deg')
 screen.style.setProperty('--lx',(50+40*x)+'%')
 screen.style.setProperty('--ly',(50+40*y)+'%')
 screen.classList.toggle('tilted',!!(x||y))
 if(paused&&!session)draw(frozen/6000)
}
screen.onpointermove=e=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const r=screen.getBoundingClientRect()
 tilt(Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1)),Math.max(-1,Math.min(1,2*(e.clientY-r.top)/r.height-1)))
}
screen.onpointerleave=screen.onpointercancel=()=>tilt(0,0)
screen.onpointerup=e=>{if(e.pointerType==='touch')tilt(0,0)}
$('#help').onclick=()=>$('#guide').showModal()
$('#closeGuide').onclick=()=>$('#guide').close()
$('#guide').onclick=e=>{if(e.target===$('#guide'))e.target.close()}

function restart(){clock=performance.now();frozen=2900;draw(.48)}
function state(){ $('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'Play preview':'Pause preview')}
$('#pause').onclick=()=>{if(paused)clock=performance.now()-frozen;else frozen=(performance.now()-clock)%6000;paused=!paused;state()}
function load(src){return new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=err;document.head.append(s)})}
let tools
async function screenshot(m){
 $('#message').textContent='Checking visible X posts…'
 const res=await fetch('https://image.thum.io/get/width/1200/fullpage/maxAge/1/noanimate/'+m.u,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(24000)})
 if(!res.ok)return
 tools??=Promise.all([load('/ocr/tesseract.min.js'),load('/ocr-read.js')])
 await tools
 const page=await readWindow(await res.blob(),m)
 if(page.blocked||(!page.xRows?.length&&!(page.audience>0)))return
 const x={...m,a:page.audience,xRows:page.xRows,reachOnly:true,e:0}
 const value=quote(x).raw
 if(Number.isFinite(value)){m.worth=value;m.scope=x.xRows.length?'Visible X posts':'Audience only'}
}
function refresh(){
 const values=accounts.map(a=>a.worth).filter(Number.isFinite).sort((a,b)=>b-a)
 const high=values[0],rest=values.slice(1).reduce((v,a)=>v+a,0)
 model=accounts.length?{id:accounts[0].id,worth:high==null?null:Math.round((high+Math.min(.5*high,.25*rest))*100)/100}:{id:'midnight',worth:1280,scope:'Sample'}
 link.placeholder=accounts.length?'Paste another profile link':'Paste one or more profile links'
 $('#accounts').replaceChildren(...accounts.map(a=>{
 const li=document.createElement('li'),url=document.createElement('a'),img=document.createElement('img'),copy=document.createElement('span'),name=document.createElement('strong'),handle=document.createElement('span'),value=document.createElement('span'),remove=document.createElement('button')
 url.href=a.u;url.target='_blank';url.rel='noopener noreferrer'
 img.src=logos[iconName(a.n)].src;img.alt='';name.textContent=a.n;handle.textContent='@'+a.id
 value.textContent=a.worth==null?'Unpriced':money(a.worth);value.title=a.scope
 if(a.scope==='Audience only')value.textContent+='*'
 remove.textContent='×';remove.setAttribute('aria-label','Remove '+a.n+' @'+a.id)
 remove.onclick=()=>{accounts.splice(accounts.indexOf(a),1);refresh();if(!busy)msg.textContent=accounts.length?'Paste another link to add a profile.':'Paste a link to start.'}
 copy.append(name,handle);url.append(img,copy);li.append(url,value,remove);return li
 }))
 $('#summary').hidden=!accounts.length
 $('#summary').textContent=accounts.length+' '+(accounts.length===1?'profile':'profiles')+(values.length?' · '+money(model.worth)+' estimated monthly':' · Metrics unavailable')+(accounts.some(a=>a.scope==='Audience only')?' · *Audience only':'')
 back=false;updateFlip();direct()
}
let busy=false,auto
const msg=$('#message'),link=$('#link')
link.onpaste=e=>{
 const raw=e.clipboardData?.getData('text/plain')
 if(!raw||busy)return
 e.preventDefault();link.value=raw.trim().replace(/[\r\n]+/g,' ')
 clearTimeout(auto);if(link.value)$('#lookup').requestSubmit()
}
link.oninput=e=>{
 clearTimeout(auto)
 if(!busy&&/^[^ ]+\.[a-z]+\/[^ ]+/i.test(link.value.trim()))auto=setTimeout(()=>{if(!busy)$('#lookup').requestSubmit()},950)
}
async function lookup(raw){
 const url=/^https?:/i.test(raw)?raw:'https://'+raw
 const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(36000)})
 const next=await response.json()
 if(!next.n||!next.id||!next.u)throw Error()
 if(next.n==='X'){
 if(next.worth==null)await screenshot(next).catch(()=>{})
 const handle=new URL(url).pathname.split('/').filter(Boolean)[0]?.replace(/^@/,'')
 if(handle?.toLowerCase()===next.id)next.id=handle
 }
 return next
}
$('#lookup').onsubmit=async e=>{
 e.preventDefault();clearTimeout(auto);if(busy)return
 const all=[...new Set(link.value.trim().split(/[\s,;]+/).filter(Boolean))]
 if(!all.length)return
 const urls=all.slice(0,12)
 busy=true;link.readOnly=true;$('#record').disabled=$('#saveImage').disabled=$('#add').disabled=true
 msg.textContent='Reading public activity…'
 let added=0,duplicate=0,errors=0,extra=all.length-urls.length
 try{
 for(let start=0;start<urls.length;start+=3){
 const rows=await Promise.allSettled(urls.slice(start,start+3).map(lookup))
 for(const row of rows){
 if(row.status==='rejected'){errors++;continue}
 const next=row.value
 const at=accounts.findIndex(a=>a.u.toLowerCase()===next.u.toLowerCase())
 if(at>=0){if(next.worth!=null||accounts[at].worth==null)accounts[at]=next;duplicate++}
 else if(accounts.length<12){accounts.push(next);added++}
 else extra++
 }
 refresh()
 }
 if(added||duplicate)link.value=''
 msg.textContent=[added?'Paste another link or flip the card.':'',duplicate?'Duplicate profiles counted once.':'',errors?errors+' unsupported or unreadable.':'',extra?'Up to 12 profiles per card.':''].filter(Boolean).join(' ')
 }finally{busy=false;link.readOnly=false;$('#record').disabled=$('#saveImage').disabled=$('#add').disabled=false}
}

const readyArt=Promise.all([...assets,...Object.values(logos)].map(img=>img.decode())).then(()=>true,()=>false)
const dialog=$('#film'),player=$('#player'),hint=$('#hint'),progress=$('#progress')
let session,videoURL
function download(file,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('#saveImage').onclick=async()=>{await readyArt;await document.fonts.ready;draw(.52);canvas.toBlob(file=>{if(file)download(file,'Socialworth-'+model.id+(back?'-profiles':'-worth')+'.png')})}
function beat(audio,dest,seconds){
 const notes=[[220,330,440,554,660],[110,147,165,220,294],[196,247,294,370,440],[165,247,330,392,494],[110,165,220,330,440],[196,220,294,330,392],[130,196,247,294,392]][style===7?seed%7:style]
 function note(time,freq,end,len,vol,type='sine'){
 const o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+len*.64)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(vol,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+len)
 o.connect(g).connect(dest);o.start(time);o.stop(time+len)
 }
 const start=audio.currentTime+.02
 for(let j=0;j<seconds*4;j++){
 const time=start+j*.25,n=notes[[0,2,1,4,3,1,2,3][(j+style+seed%8)%8]]
 if(j%2===0)note(time,152,43,.25,.38)
 if(j%4===2)note(time,380,136,.115,.12,'triangle')
 if(j%3!==1||style===1)note(time,n,n,Math.min(seconds-.08-j*.25,.48),.145,'triangle')
 if(j%4===0)note(time,n/4,n/4,.79,.18)
 }
}
function stop(s){
 if(!s)return
 cancelAnimationFrame(s.raf);clearTimeout(s.timer)
 if(s.rec?.state==='recording')s.rec.stop()
 s.stream?.getTracks().forEach(t=>t.stop())
 if(s.audio&&s.audio.state!=='closed')s.audio.close().catch(()=>{})
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{const prev=session;session=null;stop(prev);player.replaceChildren();if(videoURL)URL.revokeObjectURL(videoURL);$('#save').onclick=$('#share').onclick=null;restart()}
$('#record').onclick=async()=>{
 const seconds=accounts.length>6?12:accounts.length>3?9:7;const s=session={};$('#ready').hidden=true;progress.textContent='Exporting…';hint.textContent='Keep this tab open for '+seconds+' seconds.'
 const out=document.createElement('canvas');out.width=720;out.height=1280;player.replaceChildren(out)
 dialog.showModal()
 try{
 s.stream=out.captureStream(30)
 if($('#sound').checked){
 try{s.audio=new AudioContext();await s.audio.resume()
 if(session!==s)return
 s.dest=s.audio.createMediaStreamDestination();s.stream.addTrack(s.dest.stream.getAudioTracks()[0])}catch{s.dest=null}
 }
 if(!await readyArt)throw Error();await document.fonts.ready;if(session!==s)return
 const type=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!type)throw Error()
 const rec=s.rec=new MediaRecorder(s.stream,{mimeType:type,videoBitsPerSecond:6000000}),parts=[]
 const result=new Promise((ok,fail)=>{
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=fail;rec.onstop=()=>parts.length?ok():fail()
 })
 const g=out.getContext('2d')
 scene(g,style,0,shift,model)
 rec.start();const start=performance.now()
 if(s.dest)beat(s.audio,s.dest,seconds)
 function tick(){
 if(session!==s||rec.state!=='recording')return
 const t=Math.min(1,(performance.now()-start)/(seconds*1000))
 scene(g,style,t,shift,model);progress.textContent='Exporting · '+Math.floor(t*100)+'%'
 if(t<1)s.raf=requestAnimationFrame(tick)
 else rec.stop()
 }
 s.timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},seconds*1000+100)
 tick();await result
 if(session!==s)return
 const mime=rec.mimeType.split(';')[0],file=new File(parts,'Socialworth-'+model.id+'-'+styles[style]+(mime==='video/mp4'?'.mp4':'.webm'),{type:mime})
 const video=document.createElement('video');video.src=videoURL=URL.createObjectURL(file);video.playsInline=video.controls=video.loop=true;video.muted=true
 player.replaceChildren(video);video.play().catch(()=>{})
 progress.textContent='Your video is ready'
 $('#save').onclick=()=>download(file,file.name)
 const share=$('#share');share.hidden=!navigator.canShare?.({files:[file]})
 share.onclick=async()=>{try{await navigator.share({files:[file],title:'My Socialworth card'})}catch(e){if(e.name!=='AbortError')hint.textContent='Download to share from your device.'}}
 $('#ready').hidden=false
 hint.textContent=(s.dest?'Unmute to hear the beat. ':'Silent video. ')+(share.hidden?'Download to share from your device.':'')
 }catch{if(session===s){progress.textContent='Video unavailable';hint.textContent='Try Chrome or Safari, or save an image instead.'}}
 finally{stop(s)}
}
let last=0
function preview(now){
 if(!session&&!paused&&now-last>40){last=now;draw(((now-clock)%6000)/6000)}
 requestAnimationFrame(preview)
}
state();suggest();direct();draw(.48);Promise.all([document.fonts.ready,readyArt]).then(()=>draw(.48));requestAnimationFrame(preview)
