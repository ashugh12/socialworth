import { torus, transform } from './higgsfield.mjs'

const mesh = torus(1, 0.048, {segments: 64, sides: 8})
// Project a rotating chrome ring in two passes so the card can pass through it.
function orbit(angle, tilt, radius) {
  const {positions, normals, indices} = transform(mesh, {rotation:[tilt,angle,angle*.35],scale:radius})
  const triangles = []
  for(let i=0;i<indices.length;i+=3){
    const face = [indices[i]*3,indices[i+1]*3,indices[i+2]*3]
    const z = face.reduce((sum,j)=>sum+positions[j+2],0)/3
    const light = face.reduce((sum,j)=>sum+normals[j]*.38-normals[j+1]*.65+normals[j+2]*.65,0)/3
    const points = face.map(j=>{
      const zoom = 1500/(1500-positions[j+2])
      return [positions[j]*zoom,positions[j+1]*zoom]
    })
    triangles.push({points,z,light})
  }
  return triangles.sort((a,b)=>a.z-b.z)
}

function paintRing(ctx,faces,hue,front){
  for(const {points,z,light} of faces){
    if((z>0)!==front)continue
    ctx.fillStyle='hsl('+(hue+light*40)+' 85% '+(33+light*21+45*Math.pow(Math.abs(light),8))+'%)'
    ctx.beginPath()
    ctx.moveTo(...points[0])
    ctx.lineTo(...points[1])
    ctx.lineTo(...points[2])
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle=ctx.fillStyle
    ctx.stroke()
  }
}

const $=s=>document.querySelector(s), canvas=$('#preview'),ctx=canvas.getContext('2d')
const styles=['Orbit','Velocity','Scrapbook','Afterglow']
const palettes=[['#110933','#7538fa','#fc81da'],['#0c1009','#beff37','#f7ffae'],['#fa9c65','#ffe5c4','#f64826'],['#0b193f','#1571fe','#ff704b']]
let model={id:'midnight',n:'Instagram',worth:1280,scope:'Sample'},style=0,shift=0,images=[],offset=0,artVersion=0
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
function grad(c,colors,height=1280){
 const g=c.createLinearGradient(0,0,0,height)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function cover(c,img,x,y,w,h,z=1){
 const k=Math.max(w/img.width,h/img.height)*z
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.drawImage(img,x+(w-img.width*k)/2,y+(h-img.height*k)/2,img.width*k,img.height*k);c.restore()
}
function stars(c,t,count=90){
 for(let i=0;i<count;i++){
 const x=(i*397.7)%720,y=(i*701+1280-t*150)%1280
 const s=i%12===0?8:1.7
 c.fillStyle='rgba(255,255,255,'+(.54+.4*Math.sin(i+t*6))+')'
 c.fillRect(x-s,y-1,s*2,2);c.fillRect(x-1,y-s,2,2*s)
 }
}
function disc(c,x,y,r,colors){
 const g=c.createRadialGradient(x-r*.33,y-r*.42,1,x,y,r)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()
}
function landscape(c,t,a,b,d){
 c.fillStyle=grad(c,[a,b,d,'#ffb083',a]);c.fillRect(0,0,720,1280)
 stars(c,t)
 const y=514+25*Math.cos(t*6.28)
 disc(c,360,y,205,['#fffde9','#ffeda4',d])
 for(let i=0;i<12;i++){
 c.beginPath();c.moveTo(-5,1280)
 for(let x=-5;x<=730;x+=6){
 const h=575+i*41+82*Math.sin(x/181+i*.58+t*4)+34*Math.cos(x/85+.6*i+t*3)+8*Math.sin(x/18+i)
 c.lineTo(x,h)}
 c.lineTo(730,1280);c.fillStyle=grad(c,[d,b,a,'#080814'],1150-i*23);c.fill()
 c.strokeStyle='#ffffff48';c.stroke()
 }
}
function scene(c,i,t,pics,hue,mod,thumb=false){
 const [a,b,d]=palettes[i],beat=t*12,step=Math.floor(beat)%12,u=beat%1,kick=(1-u)**4,phase=t*Math.PI*2
 const pic=n=>pics[(n+offset)%pics.length]
 const title=mod.worth==null?'@'+mod.id:'$'+mod.worth.toLocaleString('en-US',{maximumFractionDigits:mod.worth<100?2:0})
 c.save()
 if(hue)c.filter='hue-rotate('+hue+'deg)'
 if(i===0){
 c.fillStyle=grad(c,[a,'#311675',b,d,a,'#070511']);c.fillRect(0,0,720,1280)
 stars(c,t)
 c.save();c.translate(360,thumb?635:475)
 const faces=orbit(phase*57.296,58+14*Math.cos(phase),thumb?316:292)
 c.rotate(-.48);c.lineWidth=1.5;paintRing(c,faces,255,false)
 const r=(thumb?228:200)+6*kick
 disc(c,0,0,r,['#fffaff','#ffb5de','#f259ce','#6e26fc','#150642','#d7baff'])
 c.save();c.rotate(.48);c.beginPath();c.arc(0,0,r-2,0,7);c.clip()
 if(pics.length)cover(c,pic(Math.floor(step/3)),-r,-r,2*r,2*r,1+u*.04)
 else{c.rotate(-.55);for(let n=0;n<38;n++){c.strokeStyle='rgba(255,255,255,'+(.09+n*.006)+')';c.beginPath();c.ellipse(0,Math.sin(n*.12+phase)*r,r*1.02,r*.24,n*.009,0,7);c.stroke()}}
 c.restore();if(pics.length)c.globalAlpha=.35;paintRing(c,faces,303,true);c.restore()
 }else if(i===1){
 c.fillStyle=a;c.fillRect(0,0,720,1280)
 c.save();c.translate(360,590);c.rotate(-.17)
 for(let j=-6;j<7;j++){
 const x=(t*1400%700-350)*(j%2?1:-1)
 for(let q=-1;q<=1;q++)label(c,j%2?'WORTH':'SOCIAL',x+q*700,j*138,163,j%3?'#25331c':b,'Display',670)
 }
 c.restore()
 c.save();c.translate(360,485);c.rotate((step%2?1:-1)*(.045+kick*.08));c.scale(1+.08*kick,1+.08*kick)
 if(pics.length){rect(c,-251,-262,502,524,4,b);cover(c,pic(step),-242,-253,484,506)}
 else{c.fillStyle=b;c.beginPath();for(let j=0;j<32;j++){let r=j%2?164:295;c.lineTo(r*Math.cos(j*Math.PI/16+phase),r*Math.sin(j*Math.PI/16+phase))}c.closePath();c.fill();label(c,thumb?'✳':step<3?['MY','SOCIAL','WORTH'][step]:'$',0,9,step<3?92:235,a,'Display',355)}
 c.restore()
 }else if(i===2){
 c.fillStyle='#e9cccc';c.fillRect(0,0,720,1280)
 for(let j=0;j<2700;j++){c.fillStyle=j%2?'#8d392523':'#ffffff44';c.fillRect(j*317%720,j*431%1280,3,3)}
 for(let j=-1;j<=1;j++){
 c.save();c.translate(360+j*129,(thumb?635:488)+Math.abs(j)*53+Math.sin(phase+j)*12);c.rotate(j*.31-.08+.045*Math.sin(phase));c.shadowColor='#55221265';c.shadowBlur=32;rect(c,-219,-253,438,537,2,'#fffcf3');c.shadowBlur=0
 if(pics.length)cover(c,pic(2+j+Math.floor(step/3)),-199,-233,398,408,1.04)
 else{c.save();c.translate(-199,-233);c.beginPath();c.rect(0,0,398,408);c.clip();c.scale(.554,.47);landscape(c,t+j*.2,...palettes[j+2]);c.restore()}
 label(c,'@'+mod.id,0,226,43,'#231718','SerifArt',385,400);c.restore()
 }
 c.save();c.translate(360,thumb?650:497);c.rotate(.05-.025*Math.cos(phase))
 rect(c,-218,-256,436,531,3,'#fffaf2')
 if(pics.length)cover(c,pic(Math.floor(step/3)),-198,-236,396,410)
 else{c.save();c.translate(-198,-236);c.beginPath();c.rect(0,0,396,410);c.clip();c.scale(.55,.46);landscape(c,t,'#382287','#ff6857','#ffd76f');c.restore()}
 label(c,'@'+mod.id,0,223,49,'#231718','SerifArt',378,400)
 rect(c,-95,-277,190,56,1,'#f6d271bc');c.restore()
 }else{
 landscape(c,t,a,b,d)
 if(pics.length){c.save();c.beginPath();c.roundRect(132,206,456,558,[230,230,12,12]);c.clip();cover(c,pic(Math.floor(step/4)),132,206,456,558,1+t*.12);c.restore()}
 }
 c.restore()
 if(thumb)return
 c.save()
 c.fillStyle=grad(c,['#0006','#0000','#0000','#07060bea','#060509']);c.fillRect(0,0,720,1280)
 const icon=logos[mod.n==='DEV Community'?'devdotto':mod.n.toLowerCase()]
 rect(c,56,68,62,62,18,'#fff')
 if(icon?.naturalWidth)c.drawImage(icon,69,81,36,36)
 label(c,'Socialworth',221,100,34,'white','Display',184)
 if(mod.scope==='Sample')label(c,'PREVIEW',588,101,22,'#fff','Inter',140)
 const reveal=Math.min(1,t*5)
 c.translate(0,34*(1-reveal)**3)
 if(mod.worth!=null)label(c,'@'+mod.id,360,821,38,'#fff','Display',595,600)
 const shown=mod.worth==null?title:'$'+(mod.worth*(1-(1-reveal)**4)).toLocaleString('en-US',{maximumFractionDigits:mod.worth<100?2:0})
 label(c,shown,360,943,mod.worth==null?88:154,'white','Display',615)
 label(c,mod.worth==null?mod.n+'  /  PROFILE':mod.scope==='Sample'?'SAMPLE  /  MONTHLY ESTIMATE':mod.scope==='Audience only'?'MONTHLY EST.  /  AUDIENCE ONLY':'MONTHLY EST.  /  '+mod.scope.toUpperCase(),360,1056,23,'#ded8f7','Inter',600,550)
 label(c,$('#caption').value.trim()||'Your social worth is your networth.',360,1140,47,'#fff','SerifArt',590,400)
 c.restore()
}
function draw(t){scene(ctx,style,t,images,shift,model)}
function thumbs(){
 $('#styles').replaceChildren()
 styles.forEach((name,i)=>{
 const el=document.createElement('button'),art=document.createElement('canvas')
 art.width=300;art.height=234
 const g=art.getContext('2d');g.scale(300/720,300/720);g.translate(0,-335)
 scene(g,i,.42,[],0,{id:'studio'},true)
 el.append(art,name);el.setAttribute('aria-pressed',i===style);el.onclick=()=>{style=i;shift=0;offset=0;thumbs();restart()}
 $('#styles').append(el)
 })
}
function restart(){clock=performance.now();frozen=2900;draw(.48)}
function state(){ $('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'Play preview':'Pause preview')}
$('#pause').onclick=()=>{if(paused)clock=performance.now()-frozen;else frozen=(performance.now()-clock)%6000;paused=!paused;state()}
$('#random').onclick=()=>{style=(style+1+Math.floor(Math.random()*3))%4;shift=30+Math.random()*280;offset=Math.floor(Math.random()*4);thumbs();restart()}
$('#caption').oninput=()=>draw(.5)
function setImages(list){
 images=list;$('#photos').replaceChildren(...images);$('#remove').hidden=!images.length
 if(!images.length)$('#photos').textContent='＋'
 $('#uploadLabel').textContent=images.length?'Replace':'Add images'
 $('#imageNote').textContent='Up to 4 images you own. They stay on this device.'
 restart()
}
$('#remove').onclick=()=>{artVersion++;setImages([])}
$('#art').onchange=async e=>{
 const v=++artVersion,files=[...e.target.files].slice(0,4);e.target.value=''
 if(!files.length)return
 try{
 const out=[]
 for(const file of files){
 if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>15000000)throw Error()
 const img=await createImageBitmap(file)
 const k=Math.min(1,1280/Math.max(img.width,img.height))
 const a=document.createElement('canvas');a.width=Math.max(1,img.width*k);a.height=Math.max(1,img.height*k)
 a.getContext('2d').drawImage(img,0,0,a.width,a.height);img.close();out.push(a)
 }
 if(v===artVersion)setImages(out)
 }catch{$('#imageNote').textContent='Use JPG, PNG or WebP up to 15 MB each.'}
}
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
let busy=false,auto
const msg=$('#message'),link=$('#link')
link.onpaste=()=>{clearTimeout(auto);auto=setTimeout(()=>{if(link.value.trim()&&!busy)$('#lookup').requestSubmit()},100)}
$('#lookup').onsubmit=async e=>{
 e.preventDefault();clearTimeout(auto);if(busy)return
 busy=true;link.readOnly=true;$('#go').disabled=true;$('#record').disabled=$('#saveImage').disabled=true
 msg.textContent='Reading public activity…'
 try{
 const raw=link.value.trim(),url=/^https?:/i.test(raw)?raw:'https://'+raw
 const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(36000)})
 const next=await response.json()
 if(next.error){msg.textContent=next.error;return}
 if(!next.n||!next.id)throw Error()
 if(next.n==='X'&&next.worth==null)await screenshot(next).catch(()=>{})
 model=next;canvas.setAttribute("aria-label","@"+model.id+" on "+model.n+(model.worth==null?"":" · Estimated monthly value $"+model.worth))
 msg.textContent='@'+model.id+' · '+(model.worth==null?'Metrics unavailable. Handle card ready.':model.scope+' · Estimated monthly value in USD')
 restart()
 if(matchMedia('(max-width:830px)').matches)$('.stage').scrollIntoView({block:'center',behavior:'smooth'})
 }catch{msg.textContent='Couldn’t read the link. Check the URL and try again.'}
 finally{busy=false;link.readOnly=false;$('#go').disabled=$('#record').disabled=$('#saveImage').disabled=false}
}
const dialog=$('dialog'),player=$('#player'),hint=$('#hint'),progress=$('#progress')
let session,videoURL
function download(file,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('#saveImage').onclick=()=>{draw(.52);canvas.toBlob(file=>{if(file)download(file,'Socialworth-'+model.id+'.png')})}
function beat(audio,dest){
 const notes=[[220,330,440,554,660],[110,147,165,220,294],[196,247,294,370,440],[165,247,330,392,494]][style]
 function note(time,freq,end,len,vol,type='sine'){
 const o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+len*.64)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(vol,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+len)
 o.connect(g).connect(dest);o.start(time);o.stop(time+len)
 }
 const start=audio.currentTime+.02
 for(let j=0;j<24;j++){
 const time=start+j*.25,n=notes[[0,2,1,4,3,1,2,3][(j+style)%8]]
 if(j%2===0)note(time,152,43,.25,.38)
 if(j%4===2)note(time,380,136,.115,.12,'triangle')
 if(j%3!==1||style===1)note(time,n,n,Math.min(5.92-j*.25,.48),.145,'triangle')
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
 const s=session={};$('#ready').hidden=true;progress.textContent='Exporting…';hint.textContent='Keep this tab open for six seconds.'
 const out=document.createElement('canvas');out.width=720;out.height=1280;player.replaceChildren(out)
 dialog.showModal()
 try{
 s.stream=out.captureStream(30)
 if($('#sound').checked){
 try{s.audio=new AudioContext();await s.audio.resume()
 if(session!==s)return
 s.dest=s.audio.createMediaStreamDestination();s.stream.addTrack(s.dest.stream.getAudioTracks()[0])}catch{s.dest=null}
 }
 const type=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!type)throw Error()
 const rec=s.rec=new MediaRecorder(s.stream,{mimeType:type,videoBitsPerSecond:6000000}),parts=[]
 const result=new Promise((ok,fail)=>{
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=fail;rec.onstop=()=>parts.length?ok():fail()
 })
 const g=out.getContext('2d')
 scene(g,style,0,images,shift,model)
 rec.start();const start=performance.now()
 if(s.dest)beat(s.audio,s.dest)
 function tick(){
 if(session!==s||rec.state!=='recording')return
 const t=Math.min(1,(performance.now()-start)/6000)
 scene(g,style,t,images,shift,model);progress.textContent='Exporting · '+Math.floor(t*100)+'%'
 if(t<1)s.raf=requestAnimationFrame(tick)
 else rec.stop()
 }
 s.timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},6100)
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
state();thumbs();draw(.48);document.fonts.ready.then(()=>{thumbs();draw(.48)});requestAnimationFrame(preview)
