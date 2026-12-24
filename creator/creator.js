import {DRAFT_PRICING,readDraft,writeDraft} from './draft-cache.js'
import {ocrWords,inspectAnalyticsFrame,mergeFrame,FrameGate,requiredXMetrics,parseXHandle} from './browser-x.js'
import {decodeFreefall,freefallAccount} from './freefall-card.js'
import {estimateFreefall,estimatePublicX} from './x-worth.js'
import {drawSocialFrame} from './social-film.js'
import {drawCinemaCard,cinemaCoordinates} from './cinema-camera.js'
import {cinematicScore,soundtracks} from './cinematic-score.js'
import {startPresence} from './presence.js'
import {toMp4,shareDestinations} from './mp4-export.js'
import {developerShot} from './tech-film.js'
import {compose,atmosphere,world,lexiconReady} from './world.js'
import {portraits,choosePortrait} from './artwork.js'
import {clearPersonalPhoto,drawPersonalPhoto,faceBias,loadPersonalPhoto,readPersonalPhoto,savePersonalPhoto} from './personal-photo.js'
import {drawPlatformArtifacts,drawPlatformFilmMarks} from './platform-artifacts.js'
import {wanAvailable,animateInspiration,coverMotion,releaseMotion} from './wan-film.js'
import {portfolioWorth,portfolioInsights,profileInsight} from './agent-insights.js'
const $=s=>document.querySelector(s), canvas=$('#preview'),ctx=canvas.getContext('2d')
let sessionSeed=crypto.getRandomValues(new Uint32Array(1))[0]
let seed=0,variation=0,speed=1
const promptBox=$('#inspiration')
let musicTrack='cinematic',musicPreview=null,musicTimer=0
try{const saved=localStorage.getItem('sw-soundtrack');if(Object.hasOwn(soundtracks,saved))musicTrack=saved}catch{}
function hash(text){
 let h=2166136261
 for(const ch of text)h=Math.imul(h^ch.codePointAt(0),16777619)
 return h>>>0
}
function rand(i){const v=Math.sin(i*37.053+seed%93281)*17532.324;return v-Math.floor(v)}
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=performance.now(),frozen=2900
const logos={}
for(const name of ['x','instagram','github','gitlab','devdotto','linkedin','youtube','bluesky','mastodon','threads','tiktok','reddit','docker','codepen']){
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
let artworkVersion=2,portraitIndex=0,generated=false
const generatedImage=new Image();let generatedKey='',makeAvatar=null
let personalPhoto=null,photoBias=-.12,photoRestore=Promise.resolve()
const sheets=Array.from({length:7},(_,i)=>({img:new Image(),src:i===6?'art/celebrity-icons.png':i===5?'art/tech-icons.jpg':'art/collection-'+i+'.jpg',loaded:false}))
function loadSheet(index){
 const sheet=sheets[index]
 if(!sheet.loaded){
  sheet.img.src=sheet.src
  sheet.loaded=true
  sheet.img.addEventListener('load',()=>{if(!session)draw(paused?frozen/previewMs():previewTime())},{once:true})
 }
 return sheet.img
}
async function avatarFor(prompt,value){
 makeAvatar??=(await import('./generator.js')).originalAvatar
 return makeAvatar(prompt,value)
}
const assets=['ronin.jpg','nova.jpg','brand/mark.svg'].map(src=>{const img=new Image();img.src=src;return img})
const iconName=n=>n==='DEV Community'?'devdotto':n.toLowerCase()
const money=v=>v==null?'—':v.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:Number.isInteger(v)?0:2})
const list=()=>accounts.length?accounts:sample
const ideas=['Steve Jobs','Ada Lovelace','Alan Turing','Linus Torvalds','Ronin · Fire','Nova · Rain']
const techCache=new Map()
function techAccount(){
 return (portraits[portraitIndex]?.group==='Tech icons'||/\b(code|coder|coding|developer|github|tech|technology|terminal|engineer|engineering|software|programmer|robot|cyberpunk|hacker|open.source)\b/i.test(promptBox.value))?accounts.find(a=>a.n==='GitHub'):null
}
function fetchTech(account){
 if(!account)return Promise.resolve(null)
 if(!techCache.has(account.u)){
  const task=fetch('/api/github-film?url='+encodeURIComponent(account.u),{signal:AbortSignal.timeout(40000)})
   .then(async response=>{if(!response.ok)throw Error();return response.json()})
   .catch(()=>({handle:account.id,calendar:null,projects:[],snippet:null}))
   .then(async data=>{
    if(data.projects?.length&&data.snippet)return data
    try{
     const {getProjects}=await import('./tech-public.js')
     const result=await getProjects(account.id)
     return {...data,projects:data.projects?.length?data.projects:result.projects,snippet:data.snippet||result.snippet}
    }catch{return data}
   })
  techCache.set(account.u,task)
 }
 return techCache.get(account.u)
}
const socialPlatforms=new Set(['X','LinkedIn','Instagram','Reddit','YouTube','Threads','TikTok'])
const socialTasks=new Map(),verifiedCaptures=new Map()
const socialAccounts=()=>{
 const found=new Set()
 return accounts.filter(a=>socialPlatforms.has(a.n)&&!found.has(a.n)&&found.add(a.n))
}
const socialSeconds=()=>socialAccounts().length*5
function publicPostImage(post,account){
 if(!post.image)return Promise.resolve(null)
  const loadImage=url=>fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)}).then(r=>r.ok?r.blob():null).then(b=>b&&b.size<=2000000?createImageBitmap(b):null).catch(()=>null)
 return loadImage('/api/social-film-image?platform='+encodeURIComponent(account.n)+'&url='+encodeURIComponent(post.image)).then(img=>img||loadImage(post.image))
}
async function screenshotProof(account){
 if(verifiedCaptures.has(account.u))return verifiedCaptures.get(account.u)
 try{
  const res=await fetch('https://image.thum.io/get/width/1200/'+(account.n==='X'?'fullpage/':'crop/900/')+'maxAge/1/noanimate/'+account.u,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(15000)})
  if(!res.ok)return null
  const blob=await res.blob()
  tools??=Promise.all([load('/ocr/tesseract.min.js'),load('/ocr-read.js')]);await tools
  const read=await readWindow(blob,account)
  if(read.blocked)return null
  if(account.n==='X'){
   const row=read.xRows?.find(r=>r.bounds)
   if(!row)return null
   const bmp=await createImageBitmap(blob)
   try{
    const b=row.bounds,x=Math.round(bmp.width*.135)+b.x,y=b.y
    if(x+b.width<=bmp.width&&y+b.height<=bmp.height){
     const proof=await createImageBitmap(bmp,x,y,b.width,Math.min(b.height,520))
     verifiedCaptures.set(account.u,proof);return proof
    }
   }finally{bmp.close()}
  }else if(read.identity){
   const picture=await createImageBitmap(blob)
   verifiedCaptures.set(account.u,picture);return picture
  }
 }catch{}
 return null
}
function beginSocial(account){
 if(account.scope==='Connected X analytics')return Promise.resolve({account,data:{posts:[],comments:[],summary:account.summary||{},source:'Private capture'},capture:null})
 if(!socialTasks.has(account.u)){
  const task=(async()=>{
   let data={posts:account.film?.posts||[],comments:[],summary:account.summary||{},source:account.film?.source}
   const archiveFallback=account.n==='Reddit'?import('./social-recover.js').then(({recoverFilm})=>recoverFilm(account)).catch(()=>null):null
   // Use the public listing if the valuation did not already collect usable evidence.
   if(!data.posts.length||account.n==='Reddit'){
    try{
     const r=await fetch('/api/social-film?url='+encodeURIComponent(account.u),{signal:AbortSignal.timeout(27000)})
     if(r.ok){const next=await r.json();data={posts:next.posts?.length?next.posts:data.posts,comments:next.comments||[],summary:next.summary||data.summary,valuation:next.valuation,source:next.source}}
    }catch{}
   }
   if(!data.posts.length&&!data.comments.length){
    try{
     const next=archiveFallback?await archiveFallback:await import('./social-recover.js').then(({recoverFilm})=>recoverFilm(account))
     if(next?.posts?.length||next?.comments?.length)data={...data,posts:next.posts||[],comments:next.comments||[],valuation:next.valuation||data.valuation,source:next.source||data.source}
    }catch{}
   }
   await Promise.all(data.posts.slice(0,2).filter(p=>p.image).map(async p=>{p.bitmap=await publicPostImage(p,account)}))
   const post=data.posts[0]
   let capture=verifiedCaptures.get(account.u)||null
   if(!post?.bitmap&&!post?.text&&!data.comments.length)capture=await screenshotProof(account)
   if(accounts.includes(account)&&account.worth==null&&Number.isFinite(data.valuation?.worth)){
    account.worth=data.valuation.worth;account.scope=data.valuation.scope
    if(!busy&&!session)refresh()
   }
   return {account,data,capture}
  })().catch(()=>({account,data:{posts:[],comments:[],summary:account.summary||{}},capture:null}))
  socialTasks.set(account.u,task)
 }
 return socialTasks.get(account.u)
}


function cardSeconds(){return accounts.length>6?17:accounts.length>3?14:11}
function filmSeconds(){return Math.ceil(cardSeconds()+socialSeconds()+(techAccount()?7:0))}
function previewMs(){return cardSeconds()*1000}
function previewTime(now=performance.now()){return ((now-clock)%previewMs())/previewMs()}
function direct(){
 const p=promptBox.value.trim().toLowerCase()
 seed=hash(p+list().map(x=>x.id+x.n).join('/')+variation+sessionSeed)
 const nova=/nova|cyber|future|neon|tokyo|city|galax|blue|girl|electric|night/.test(p)
 style=/ronin|samurai|warrior/.test(p)?0:nova?1:variation%2
 direction=compose(p|| (style?'neon rain':'fire'),seed,rand)
 portraitIndex=choosePortrait(p,direction,seed,variation)
 generated=!portraits.some(a=>a.name.toLowerCase()===p)&&(/\b(original|custom|pixel|robot|android|avatar|8.bit|terminal)\b/i.test(p)||!!(p&&!direction.flags.size&&!portraits.some(a=>a.name.toLowerCase().split(' ').some(w=>w.length>3&&p.includes(w)))))
 if(generated){
  const key=p+seed
  if(generatedKey!==key){
   generatedKey=key
   avatarFor(p,seed).then(src=>{if(generatedKey!==key)return;generatedImage.src=src;generatedImage.onload=()=>{if(paused&&!session)draw(.48)}}).catch(()=>{})
  }
 }
 speed=direction.speed
 $('#direction').textContent=generated?'Original character':''
 for(const b of $('#styles').children)b.setAttribute('aria-pressed',b.textContent===promptBox.value)
 fetchTech(techAccount());if(!guest)for(const a of socialAccounts())beginSocial(a);captureProfiles();updateFlip();updateShare();restart()
}
function suggest(){
 $('#styles').replaceChildren(...ideas.map(text=>{
 const b=document.createElement('button');b.textContent=text
 b.onclick=()=>{promptBox.value=text;variation=0;back=false;direct();selected=portraitIndex;rail()}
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
function techEmblems(c,portrait,t){
 const symbols=['‹/›','github','docker'],offset=Math.sin(t*Math.PI*2)*7
 c.save();c.shadowBlur=12;c.shadowColor='#69d8ff70'
 for(let i=0;i<symbols.length;i++){
  const x=646,y=82+i*65+offset*Math.sin(i+1)
  const fill=c.createLinearGradient(x-24,y-24,x+24,y+24);fill.addColorStop(0,'#5db8cf46');fill.addColorStop(1,'#081322d9')
  rect(c,x-24,y-24,48,48,12,fill);c.strokeStyle='#adf1ff88';c.lineWidth=1.5;c.strokeRect(x-19,y-19,38,38)
  if(logos[symbols[i]]?.naturalWidth){c.save();c.filter='invert(1)';c.drawImage(logos[symbols[i]],x-13,y-13,26,26);c.restore()}else label(c,symbols[i],x,y,23,'#e1faff','Inter',42,720)
 }
 c.restore();imprint(c,'INSPIRED BY '+portrait.name.toUpperCase(),50,142,19,530,'#e3f8fb',650)
}
function face(c,t,reverse,motion){
 const items=list(),n=items.length,art=assets[style],portrait=portraits[portraitIndex],accent=artworkVersion===2?'#d6cfed':style?'#91dfff':'#ffb388'
 c.save()
 c.fillStyle='#0b090f';c.fillRect(0,0,720,1280)
 if(motion&&!personalPhoto?.naturalWidth){
  coverMotion(c,motion,0,0,720,900,reverse?.30:1)
 }else if(artworkVersion===2){
  c.save()
  world(c,direction,t*.45,0,0)
  const sheet=loadSheet(portrait.sheet)
  if(personalPhoto?.naturalWidth){
   drawPersonalPhoto(c,personalPhoto,t,reverse,zoom(t),photoBias)
  }else if(generated&&generatedImage.naturalWidth){
   c.save();c.globalAlpha=reverse?.26:1
   const z=zoom(t)
   c.translate(360,423);c.scale(z,z);c.translate(-360,-423)
   const size=590;c.drawImage(generatedImage,65,105,size,size);c.restore()
  }else if(sheet?.naturalWidth){
   const cols=portrait.cols||5,rows=portrait.rows||5,tileW=sheet.naturalWidth/cols,tileH=sheet.naturalHeight/rows
   c.save()
   c.globalAlpha=reverse?.25:1
   c.translate(360,365);c.scale(1+(zoom(t)-1)*.65,1+(zoom(t)-1)*.65);c.translate(-360,-365)
   c.drawImage(sheet,(portrait.tile%cols)*tileW+1,Math.floor(portrait.tile/cols)*tileH+1,tileW-2,tileH-2,0,0,720,780)
   c.restore()
  }
  c.restore()
 }else{
 if(art.naturalWidth){
  c.save()
  c.globalAlpha=reverse?.36:1
  const w=style?826:814
  const z=zoom(t)
  c.translate(360,260);c.scale(z,z);c.translate(-360,-260)
  c.drawImage(art,art.naturalWidth-w,0,w,941,0,0,720,941*720/w)
  c.restore()
 }
 }
 const shade=c.createLinearGradient(0,0,0,900)
 shade.addColorStop(0,'#08061099');shade.addColorStop(.23,'#0b090f00');shade.addColorStop(.56,reverse?'#0b090fc9':'#0b090f00');shade.addColorStop(.92,'#0b090f');shade.addColorStop(1,'#0b090f')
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
 imprint(c,'socialworth',125,80,30,255)
 if(!reverse&&!personalPhoto&&!accounts.length&&portrait.group==='Tech icons'&&!motion)techEmblems(c,portrait,t)
 if(!reverse)extras(c,t)
 if(reverse){
  label(c,accounts.length?'Social profiles':'Add your profiles',360,207,65)
  const gap=Math.min(148,874/n),start=692-gap*(n-1)/2
  items.forEach((a,i)=>{
   const y=start+i*gap,s=Math.min(75,gap*.73)
   rect(c,46,y-gap*.448,628,gap*.896,Math.min(gap*.22,26),'#17141ef2')
   badge(c,a.n,91+s*.16,y,s)
   imprint(c,a.n,160,y-16,22,467,accent,580)
   imprint(c,accounts.length?'@'+a.id:'Your handle',160,y+15,Math.min(35,gap*.39),485)
  })
  label(c,'SOCIALWORTH',360,1202,22,'#bcb6cf','Inter',610,500)
 }else{
  label(c,accounts.length?'@'+model.id:'',360,756,39,'#fff','Display',582,650)
  const total=!accounts.length?'$ —':model.worth==null?'—':money(model.worth)
  label(c,total,360,862,!accounts.length||model.worth==null?102:150,'white','Display',614)
  const count=items.filter(a=>a.worth!=null).length
  const detail=model.worth==null?'METRICS UNAVAILABLE':!accounts.length?'MONTHLY SOCIAL WORTH':count<n?'MONTHLY EST.  ·  '+count+' OF '+n+' PRICED':items.every(a=>a.scope==='Audience only')?'MONTHLY EST.  ·  AUDIENCE ONLY':'EST. MONTHLY'
  imprint(c,detail,360,965,22,617,accent,620,'center')
  rect(c,120,1021,480,1,1,'#ffffff22')
  const cols=n>7?Math.ceil(n/2):n,s=n>7?65:Math.min(84,551/cols),step=s+15
  items.forEach((a,i)=>{
   const row=Math.floor(i/cols),len=Math.min(cols,n-row*cols)
   badge(c,a.n,360+(i%cols-(len-1)*.5)*step,n>7?1087+row*83:1120,s)
  })

 }
 if(accounts.length)drawPlatformArtifacts(c,accounts.map(a=>a.n),logos,iconName,t,reverse)
 c.restore()
}
function promoLockup(c,t,shot){
 if(shot.reverse)return
 const open=t<.42,close=t>.86
 if(!open&&!close)return
 const fade=open?Math.min(1,t/.07,(.42-t)/.05):Math.min(1,(t-.86)/.05)
 if(fade<=0)return
 const handle=accounts.length?'@'+model.id:'Your card'
 const worth=!accounts.length?'Monthly estimate':model.worth==null?'Worth pending':money(model.worth)+' / month'
 const platforms=list().map(a=>a.n).slice(0,4).join('  ·  ')
 c.save();c.globalAlpha=fade
 c.fillStyle='#08070cf0';c.beginPath();c.roundRect(36,1128,648,112,22);c.fill()
 c.fillStyle='#d9c9ff';c.font='650 18px Inter,sans-serif';c.textAlign='left';c.textBaseline='middle'
 c.fillText(handle,58,1162,360)
 c.fillStyle='#f4efe4';c.font='700 28px Display,sans-serif'
 c.fillText(worth,58,1196,400)
 if(platforms){c.fillStyle='#cfc6de';c.font='550 16px Inter,sans-serif';c.textAlign='right';c.fillText(platforms,662,1178,240)}
 c.restore()
}
function draw(t){
 if(spinning&&direction){
  const shot=drawCinemaCard(ctx,t,{texture,paintBackdrop:(c,p)=>backdrop(c,p),paintFace:(c,p,reverse)=>face(c,p,reverse),hue:direction.h||260})
  promoLockup(ctx,t,shot)
  if(accounts.length)drawPlatformFilmMarks(ctx,accounts.map(a=>a.n),logos,iconName)
  frameState={cinema:shot,side:shot.reverse?-1:1}
  return
 }
 frameState=null;face(ctx,t,back)
}
const texture=document.createElement('canvas')
texture.width=720;texture.height=1280
const painter=texture.getContext('2d')
const cardPerspective=1560
function angleAt(t){
 const ease=x=>.5-.5*Math.cos(Math.PI*Math.max(0,Math.min(1,x)))
 return Math.PI*(ease((t-.18)/.18)+ease((t-.67)/.18))
}
function backdrop(c,t,motion){
 const bg=c.createRadialGradient(360,600,20,360,600,760)
 bg.addColorStop(0,'hsl('+Math.round(direction.h||254)+' 62% 30%)');bg.addColorStop(1,'#050408')
 c.fillStyle=bg;c.fillRect(0,0,720,1280)
 if(motion&&!personalPhoto?.naturalWidth)coverMotion(c,motion,0,0,720,1280,.42)
 c.save();c.globalAlpha=.42;atmosphere(c,direction,t,0,0);c.restore()
 if(artworkVersion===2){
  const glow=c.createLinearGradient(0,0,720,1280)
  glow.addColorStop(0,'#ffffff00');glow.addColorStop(Math.max(.01,Math.min(.98,t)),'#cdbbff36');glow.addColorStop(1,'#ffffff00')
  c.fillStyle=glow;c.fillRect(0,0,720,1280)
  if(/code|tech|robot|terminal|github|engineer|cyber|developer/i.test(promptBox.value)){
   c.save();c.strokeStyle='hsla('+Math.round(direction.h||190)+',80%,75%,.25)';c.lineWidth=1.5
   for(let k=0;k<14;k++){
    const y=(k*99+t*190)%1280
    c.beginPath();c.moveTo(0,y);c.lineTo(23+35*Math.sin(k+t*6),y);c.lineTo(65,y+22);c.stroke()
    c.beginPath();c.moveTo(720,y+45);c.lineTo(680,y+45);c.lineTo(656,y+65);c.stroke()
   }c.restore()
  }
 }

}
function scene(c,i,t,motion){
 const angle=angleAt(t),s=Math.sin(angle),cos=Math.cos(angle)
 const a=Math.abs(cos),side=cos<0?-1:1
 const scale=(.935+.012*Math.sin(t*Math.PI*2))*(1-360/cardPerspective*Math.abs(s))
 if(c===ctx)frameState={side,scale,edge:side*s,a}
 backdrop(c,t,motion)

 painter.clearRect(0,0,720,1280);painter.save()
 painter.beginPath();painter.roundRect(0,0,720,1280,52);painter.clip()
 face(painter,t,side<0,motion)
 const sheen=painter.createLinearGradient(0,0,720,0)
 sheen.addColorStop(0,'#ffffff00');sheen.addColorStop(.5+.44*s,'#ffffff40');sheen.addColorStop(1,'#ffffff00')
 painter.globalAlpha=.28+.7*Math.abs(s);painter.fillStyle=sheen;painter.fillRect(0,0,720,1280)
 const sweep=painter.createLinearGradient(0,0,720,1280);const center=.15+.7*t;sweep.addColorStop(Math.max(0,center-.12),'#ffffff00');sweep.addColorStop(center,'#c8f5ff63');sweep.addColorStop(Math.min(1,center+.12),'#ffffff00');painter.globalAlpha=.8;painter.fillStyle=sweep;painter.fillRect(0,0,720,1280)
 painter.globalAlpha=1;painter.lineWidth=6;painter.strokeStyle='#e2f5ff9c';painter.stroke();painter.restore()
 c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=38;c.shadowOffsetY=20;rect(c,360-Math.max(7,330*a*scale),640-600*scale,Math.max(14,660*a*scale),1200*scale,38,'#06061180');c.restore()
 if(a>.99998){c.drawImage(texture,360-360*scale,640-640*scale,720*scale,1280*scale);return}
 // Project vertical strips onto a rotating plane. Each side has its own upright texture.
 const edge=side*s,depth=x=>scale*cardPerspective/(cardPerspective+x*edge),left=x=>360+x*a*depth(x)
 const near=edge>0?-360:360
 const thick=Math.abs(s)*19
 rect(c,left(near)-thick/2,640-608*depth(near),thick,1216*depth(near),thick/2,style?'#ada3d3':'#f9bb8e')
 if(a<.004)return
 for(let x=-360;x<360;x+=3){
  const height=1280*depth(x+1.5)
  c.drawImage(texture,x+360,0,3,1280,left(x),640-height/2,left(x+3)-left(x)+.66,height)
 }
}
function updateFlip(){
 $('#duration').textContent=filmSeconds()+' sec · '+(techAccount()?'Tech film':socialAccounts().length?'Social film':'360°')
 const flipLabel=spinning?'Flip card':back?'Show worth':'Show profiles'
 $('#flip').title=flipLabel;$('#flip').setAttribute('aria-label',flipLabel)
 $('#flip').setAttribute('aria-pressed',String(back))
 $('#saveImage').title=back?'Save back':'Save card';$('#saveImage').setAttribute('aria-label',$('#saveImage').title)
 $('#saveImage .buttonLabel').textContent=back?'Save back':'Save card'
 canvas.setAttribute('aria-label',!accounts.length?'Add your profile':back?list().map(a=>a.n+' @'+a.id).join(', '):'@'+model.id+' · '+money(model.worth)+' · '+list().length+(list().length===1?' profile':' profiles'))
}
function flip(){
 if(spinning){back=frameState?.side<0;spinning=false;paused=true;frozen=previewMs()*.5;state()}
 back=!back;updateFlip();draw(.49)
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)canvas.animate([{transform:'rotateY(-88deg)'},{transform:'rotateY(0deg)'}],{duration:260,easing:'ease-out'})
}
$('#flip').onclick=flip
canvas.onclick=cardClick

promptBox.oninput=()=>{artworkVersion=2;variation=0;direct();selected=portraitIndex;rail()}
promptBox.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('#styleDialog').close()}}
$('#random').onclick=()=>{artworkVersion=2;variation++;suggest();back=false;direct();selected=portraitIndex;rail()}
const screen=$('.screen')
let dx=0,dy=0
function tilt(x,y){
 dx=x;dy=y
 screen.style.setProperty('--rx',(-y*14)+'deg')
 screen.style.setProperty('--ry',(x*18)+'deg')
 screen.style.setProperty('--lx',(50+40*x)+'%')
 screen.style.setProperty('--ly',(50+40*y)+'%')
 screen.classList.toggle('tilted',!!(x||y))
 if(paused&&!session)draw(frozen/previewMs())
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

function restart(){clock=performance.now();frozen=previewMs()*.28;draw(.48)}
function state(){ $('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'Play preview':'Pause preview')}
$('#pause').onclick=()=>{if(paused)clock=performance.now()-frozen;else frozen=(performance.now()-clock)%previewMs();paused=!paused;if(!paused){spinning=true;updateFlip();runPreview()}state()}
function load(src){return new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=err;document.head.append(s)})}
let tools
async function screenshot(m){
 $('#message').textContent='Finding activity…'
 const res=await fetch('https://image.thum.io/get/width/1200/fullpage/maxAge/1/noanimate/'+m.u,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(24000)})
 if(!res.ok)return
 tools??=Promise.all([load('/ocr/tesseract.min.js'),load('/ocr-read.js')])
 await tools
 const blob=await res.blob(),page=await readWindow(blob,m)
 if(page.blocked||(!page.xRows?.length&&!(page.audience>0)))return
 const x={...m,a:page.audience,xRows:page.xRows,reachOnly:true,e:0}
 const sample=xSample(x),value=estimatePublicX(sample)
 if(Number.isFinite(value)){
 m.worth=value;m.scope=x.xRows.length?'Visible X posts':'Audience only'
 const sample=xSample(x)
 m.summary={audience:x.a??null,posts:sample?.posts??null,likes:sample?.likes??null,replies:sample?.replies??null,reposts:sample?.reposts??null,views:sample?.views??null,windowDays:sample?7:null,activeDays:sample?new Set(x.xRows.map(row=>new Date(row.at).toISOString().slice(0,10))).size:null,coverage:sample?'Visible screenshot sample':null,source:'Public screenshot OCR',observed:Date.now()}
 const row=page.xRows?.find(r=>r.bounds)
 if(row){
  try{
   const b=row.bounds,bmp=await createImageBitmap(blob)
   try{
    const x=Math.round(bmp.width*.135)+b.x
    if(x+b.width<=bmp.width&&b.y+b.height<=bmp.height)verifiedCaptures.set(m.u,await createImageBitmap(bmp,x,b.y,b.width,Math.min(b.height,520)))
   }finally{bmp.close()}
  }catch{}
 }
 }
}
function refresh(){
 const values=accounts.map(a=>a.worth).filter(Number.isFinite).sort((a,b)=>b-a)
 model=accounts.length?{id:accounts[0].id,worth:portfolioWorth(accounts)}:{id:'midnight',worth:1280,scope:'Sample'}
 link.placeholder=accounts.length?'Add another profile':'Paste a profile link or @username'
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
 showInsights();updateConnectPrompt()
 back=false;spinning=accounts.length>0&&!paused;updateFlip();direct()
}
function showInsights(){
 const panel=$('#agentInsights'),result=portfolioInsights(accounts)
 panel.hidden=!accounts.length;$('#insightsOpen').hidden=!accounts.length
 if(!accounts.length&&$('#insightsDialog').open)$('#insightsDialog').close()
 $('#insightCoverage').textContent=result.priced+' of '+result.total+' profiles priced'+(result.strongest?' · '+result.strongest+' leads':'')+(result.priced>1?' · Additional profiles count at 25%, capped at 50% of the leader.':'')
 $('#insightList').replaceChildren(...result.profiles.map(profile=>{
  const card=document.createElement('article'),title=document.createElement('h3'),desc=document.createElement('p'),metrics=document.createElement('div'),action=document.createElement('p'),source=document.createElement('small')
  const heading=document.createElement('div'),badge=document.createElement('img'),identity=document.createElement('div'),handle=document.createElement('small')
  heading.className='insightCardHead';badge.src='/icons/'+iconName(profile.platform)+'.svg';badge.alt=''
  title.textContent=profile.platform;handle.textContent='@'+profile.handle;identity.append(title,handle);heading.append(badge,identity)
  desc.textContent=profile.detail;metrics.className='insightMetrics';action.className='insightAction';action.textContent=profile.action
  for(const fact of profile.facts.slice(0,6)){
   const box=document.createElement('span'),value=document.createElement('strong'),name=document.createElement('small');value.textContent=fact.value.toLocaleString('en-US');name.textContent=fact.label;box.append(value,name);metrics.append(box)
  }
  card.append(heading,desc,metrics)
  if(profile.calculation){
   const c=profile.calculation,details=document.createElement('details'),summary=document.createElement('summary'),body=document.createElement('div')
   details.className='worthMethod';summary.textContent='How worth is calculated'
   const rows=[['Monthly reach value',money(c.base)],['Engagement adjustment',money(c.premium)],['Estimated monthly value',money(c.total)]]
   for(const [label,value] of rows){const row=document.createElement('p'),name=document.createElement('span'),amount=document.createElement('strong');name.textContent=label;amount.textContent=value;row.append(name,amount);body.append(row)}
   const note=document.createElement('small'),source=document.createElement('a')
   note.textContent='7-day impressions × 30/7, at $8.04 per 1,000, then × 2.76. Engagement adds up to 50% based on interactions per impression. Range '+money(c.low)+'–'+money(c.high)+'. Your social worth is your networth. '
   source.href=c.source;source.target='_blank';source.rel='noopener noreferrer';source.textContent='CPM benchmark'
   note.append(source);body.append(note);details.append(summary,body);card.append(details)
  }
  if(profile.analysis.length){const derived=document.createElement('p');derived.className='insightDerived';derived.textContent=profile.analysis.join(' · ');card.append(derived)}
  if(profile.topPost){const post=document.createElement('a');post.className='insightPost';post.href=profile.topPost.url;post.target='_blank';post.rel='noopener noreferrer';post.textContent='Top captured post · '+profile.topPost.views.toLocaleString('en-US')+' views';card.append(post)}
  for(const item of profile.posts||[]){
   const post=document.createElement(item.url?'a':'p');post.className='insightPost'
   if(item.url){post.href=item.url;post.target='_blank';post.rel='noopener noreferrer'}
   post.textContent=item.text||'View public post'
   card.append(post)
  }
  source.className='insightSource';source.textContent=[profile.source,profile.coverage].filter(Boolean).join(' · ')
  card.append(action,source);return card
 }))
 $('#monitorX').hidden=!accounts.some(a=>a.n==='X')
}
let monitored,timelineScript,monitorTimer,timelineTimer,monitorBusy=false
function monitorEvidence(){
 if(!monitored)return
 const info=profileInsight(monitored)
 $('#monitorEvidence').textContent=info.detail+' · '+info.source
 $('#monitorTimestamp').textContent=Number.isFinite(monitored.summary?.observed)?'Captured '+new Date(monitored.summary.observed).toLocaleString():'Awaiting measurable public activity'
 const target=$('#monitorMetrics');target.replaceChildren(...info.facts.map(f=>{
  const box=document.createElement('span'),strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=f.value.toLocaleString('en-US');small.textContent=f.label;box.append(strong,small);return box
 }))
 const posts=(monitored.film?.posts||[]).filter(p=>/^https:\/\/x\.com\/[a-z0-9_]+\/status\/\d+$/i.test(p.url||'')).slice(0,3)
 $('#monitorPosts').replaceChildren(...posts.map(post=>{
  const row=document.createElement('a'),detail=document.createElement('small');row.href=post.url;row.target='_blank';row.rel='noopener noreferrer';row.textContent=(post.text||'View public post').replace(/https?:\/\/\S+/g,'').trim().slice(0,150)||'View public post'
  detail.textContent=[Number.isFinite(post.at)?new Date(post.at).toISOString().slice(0,10):null,Number.isFinite(post.views)?post.views.toLocaleString('en-US')+' views':null].filter(Boolean).join(' · ');row.append(detail);return row
 }))
}
async function refreshMonitor(){
 if(!monitored||monitorBusy)return
 monitorBusy=true;$('#monitorTimestamp').textContent='Checking public activity…'
 try{
  const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:monitored.u}),signal:AbortSignal.timeout(36000)})
  const updated=await response.json()
  if(!updated.n||!updated.id||!updated.u)throw Error()
  if(updated.n==='X'&&updated.worth==null&&monitored.worth==null)await screenshot(updated).catch(()=>{})
  if(!updated.film?.posts?.length)await extractProfileContent(updated)
  if(!monitored||updated.u.toLowerCase()!==monitored.u.toLowerCase())return
  if(monitored.scope==='Connected X analytics'){monitorEvidence();$('#monitorTimestamp').textContent='Connect X again to refresh your analytics.';return}
  if(updated.worth!=null||monitored.worth==null){Object.assign(monitored,updated);refresh()}
  else{$('#monitorTimestamp').textContent='Refresh unavailable · showing previous capture';return}
  monitorEvidence()
 }catch{$('#monitorTimestamp').textContent='Public refresh unavailable. Open X to view activity.'}
 finally{monitorBusy=false}
}
$('#monitorX').onclick=async()=>{
 monitored=accounts.find(a=>a.n==='X');if(!monitored)return
 const dialog=$('#xMonitor'),frame=$('#xTimeline'),profile=monitored
 $('#monitorHandle').textContent='@'+profile.id;$('#openX').href=profile.u
 frame.textContent='Loading public X timeline…';monitorEvidence();dialog.showModal()
 clearInterval(monitorTimer);monitorTimer=setInterval(refreshMonitor,120000)
 try{
  timelineScript??=load('https://platform.twitter.com/widgets.js').catch(error=>{timelineScript=null;throw error})
  await timelineScript
  if(monitored===profile&&dialog.open&&window.twttr?.widgets){
   frame.replaceChildren()
   const widget=await window.twttr.widgets.createTimeline({sourceType:'profile',screenName:profile.id},frame,{height:340,theme:'dark',chrome:'noheader nofooter'})
   if(!widget)throw Error()
   clearTimeout(timelineTimer);timelineTimer=setTimeout(()=>{
    if(dialog.open&&monitored===profile&&widget.getBoundingClientRect().height<40)frame.textContent='The embedded timeline is unavailable. Open X to view the live profile.'
   },8000)
  }else if(dialog.open)throw Error('Timeline unavailable')
 }catch{if(dialog.open)frame.textContent='The X timeline is unavailable here. Open X to view posts.'}
}
$('#refreshMonitor').onclick=refreshMonitor
$('#closeMonitor').onclick=()=>$('#xMonitor').close()
$('#xMonitor').onclose=()=>{clearInterval(monitorTimer);clearTimeout(timelineTimer);monitored=null;$('#xTimeline').replaceChildren()}
let busy=false,auto
const msg=$('#message'),link=$('#link')
const connectDialog=$('#connectDialog'),connectButton=$('#connectX'),connectionState=$('#connectionState'),connectProgress=$('#connectProgress'),capturePreview=$('#capturePreview'),shareAnalytics=$('#shareAnalytics'),scrollAnalytics=$('#scrollAnalytics')
let captureRun=null
const connectionDone=$('#connectionDone'),connectionMeter=$('#connectMeter'),connectionTasks=4+requiredXMetrics.length
const xHandleField=$('#xHandle'),confirmWeek=$('#confirmWeek')
const scanMetrics=$('#scanMetrics')
function showScanMetrics(state){
 const labels={impressions:'Impressions',interactions:'Engagements',likes:'Likes',replies:'Replies',reposts:'Reposts'}
 const visible=!!state.range7&&!state.invalid
 scanMetrics.hidden=!visible
 if(!visible){scanMetrics.replaceChildren();delete scanMetrics.dataset.values;return}
 const signature=JSON.stringify(requiredXMetrics.map(key=>state.metrics?.[key]??null))
 if(scanMetrics.dataset.values===signature)return
 scanMetrics.dataset.values=signature
 scanMetrics.replaceChildren(...requiredXMetrics.map(key=>{
  const item=document.createElement('span'),name=document.createElement('small'),value=document.createElement('strong')
  name.textContent=labels[key];value.textContent=Number.isFinite(state.metrics?.[key])?state.metrics[key].toLocaleString('en-US'):'Waiting'
  item.className=Number.isFinite(state.metrics?.[key])?'read':'';item.append(name,value);return item
 }))
}
confirmWeek.onclick=()=>{
  if(!captureRun)return
  captureRun.confirmedWeek=true;confirmWeek.hidden=true
  connectProgress.textContent='7D confirmed. Keep the metric tiles visible while we read them.'
}
xHandleField.oninput=()=>{if(captureRun)captureRun.handleChanged=true}
function setConnectionProgress(done){
 const count=Math.max(0,Math.min(connectionTasks,done)),percent=Math.round(100*count/connectionTasks)
 connectionMeter.max=connectionTasks;connectionMeter.value=count
 connectionMeter.closest('.connectionMeter').classList.toggle('complete',count===connectionTasks)
 $('#connectPercent').textContent=percent+'%'
 $('#connectSteps').textContent=count+' of '+connectionTasks+' tasks'
}
function scannedTasks(state){
 if(!state.range7||state.invalid)return 2
 return 3+requiredXMetrics.filter(key=>state.metrics?.[key]!=null).length
}
connectionDone.onclick=()=>connectDialog.close()
let rankQueue=Promise.resolve(),draftSaved=true
function connectedAccount(){return accounts.find(a=>a.n==='X'&&a.scope==='Connected X analytics')}
function renderXConnection(){
 if(guest)return
 const account=connectedAccount(),link=$('#connectedRankLink')
 connectButton.classList.toggle('connected',Boolean(account))
 $('#connectCheck').hidden=!account
 $('#connectLabel').textContent=account?'X connected':'Connect X'
 connectButton.title=account?'X connected. Click to refresh analytics.':'Connect your X analytics';connectButton.setAttribute('aria-label',connectButton.title)
 if(!account){connectionState.textContent='';link.hidden=true;return}
 const date=new Date(account.summary?.observed||0).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})
 connectionState.textContent='@'+account.id+' · Captured '+date+(draftSaved?' · Saved on device':' · Browser storage unavailable')+' · Stays on this device'
 link.hidden=true
}
function publishConnectedRank(account){
 account.rankStatus='pending';updateShare()
 const score={username:account.id,worth:account.worth}
 rankQueue=rankQueue.catch(()=>{}).then(async()=>{
  if(!accounts.includes(account))return
  const response=await fetch('https://socialworth-leaderboard.dotingferry32.chatgpt.site/api/connected-x',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(score),credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error('Rank unavailable.')
  if(accounts.includes(account)){account.rankStatus='saved';updateShare()}
 }).catch(()=>{if(accounts.includes(account)){account.rankStatus='failed';updateShare()}})
}
function applyFreefallCapture(evidence,{rank=false}={}){
 const account=freefallAccount(evidence,estimateFreefall)
 const index=accounts.findIndex(a=>a.u.toLowerCase()===account.u.toLowerCase())
 if(index>=0)accounts[index]=account
 else if(accounts.length<12)accounts.push(account)
 else throw Error('Your card already has 12 profiles.')
 account.rankStatus=rank?'pending':null;refresh();msg.textContent=''
 if(rank)publishConnectedRank(account)
}
function stopBrowserCapture(){
 const run=captureRun;if(!run)return
 run.cancelled=true;run.stream?.getTracks().forEach(track=>track.stop());run.worker?.terminate().catch(()=>{})
 capturePreview.srcObject=null;capturePreview.hidden=true;scrollAnalytics.hidden=true;confirmWeek.hidden=true;captureRun=null;shareAnalytics.disabled=false
}
let xOcrLibrary
async function startXScanner(){
 if(!globalThis.Tesseract){
  xOcrLibrary??=load('/ocr/tesseract.min.js').catch(error=>{xOcrLibrary=null;throw error})
  await xOcrLibrary
 }
 const dir=new URL('/ocr/',location.href).href
 let expired=false,timer
 const worker=globalThis.Tesseract.createWorker('eng',1,{workerPath:dir+'worker.min.js',corePath:dir+'tesseract-core-lstm.wasm.js',langPath:dir.slice(0,-1),workerBlobURL:false,errorHandler:()=>{}})
 worker.then(w=>{if(expired)w.terminate().catch(()=>{})},()=>{})
 try{return await Promise.race([worker,new Promise((_,reject)=>{timer=setTimeout(()=>{expired=true;reject(Error('The X scanner could not start. Check your connection and try again.'))},30000)})])}
 finally{clearTimeout(timer)}
}
$('#promptConnect').onclick=()=>connectButton.click()
connectButton.onclick=()=>{
 if(busy)return
 const connected=connectedAccount()
 setConnectionProgress(0);connectionDone.hidden=true;shareAnalytics.hidden=false;$('#openAnalytics').hidden=false
 showScanMetrics({})
 confirmWeek.hidden=true
 const xAccounts=accounts.filter(a=>a.n==='X')
 xHandleField.value=connected?.id||(xAccounts.length===1?xAccounts[0].id:'')
 $('#connectTitle').textContent=connected?'Refresh X analytics':'Connect your X'
 connectProgress.textContent=connected?'Your last capture is saved. Share your X analytics tab only when you want fresh numbers.':'Open X Analytics, sign in, choose 7D, then share the X tab.'
 shareAnalytics.disabled=!navigator.mediaDevices?.getDisplayMedia
 if(shareAnalytics.disabled)connectProgress.textContent='Open Socialworth in a desktop browser that supports tab sharing, such as Chrome.'
 $('#disconnectX').hidden=!connected
 shareAnalytics.textContent=connected?'Share updated X tab':'Share X tab'
 connectDialog.showModal()
}
$('#disconnectX').onclick=()=>{
 const index=accounts.findIndex(a=>a.n==='X'&&a.scope==='Connected X analytics')
 if(index<0)return
 stopBrowserCapture();accounts.splice(index,1)
 lastLink='';lastKey='';refresh()
 connectDialog.close()
 msg.textContent='X disconnected from this browser. Connect again to capture fresh analytics.'
}
$('#closeConnection').onclick=()=>connectDialog.close()
connectDialog.onclose=stopBrowserCapture
scrollAnalytics.onclick=async()=>{
 try{await captureRun?.controller?.forwardWheel(capturePreview);connectProgress.textContent='Scroll the analytics preview down to the metric tiles.';scrollAnalytics.hidden=true}
 catch{connectProgress.textContent='Scroll down inside your X analytics tab, then return here.'}
}
shareAnalytics.onclick=async()=>{
 if(captureRun||!navigator.mediaDevices?.getDisplayMedia)return
 showScanMetrics({})
 if(xHandleField.value.trim()&&!parseXHandle(xHandleField.value)){connectProgress.textContent='Enter a valid X @handle or profile link.';xHandleField.focus();return}
 setConnectionProgress(0);connectProgress.textContent='Select your X analytics tab in the browser picker.'
 const run={cancelled:false,controller:typeof CaptureController==='function'?new CaptureController():null,stream:null,worker:null}
 captureRun=run;shareAnalytics.disabled=true
 try{
  const options={video:{displaySurface:'browser'},audio:false,preferCurrentTab:false,selfBrowserSurface:'exclude',monitorTypeSurfaces:'exclude',surfaceSwitching:'exclude',...(run.controller?{controller:run.controller}:{})}
  run.stream=await navigator.mediaDevices.getDisplayMedia(options)
  if(run.cancelled){run.stream.getTracks().forEach(track=>track.stop());return}
  const track=run.stream.getVideoTracks()[0]
  if(track?.getSettings().displaySurface!=='browser')throw Error('Share only the X analytics browser tab. Try again.')
  setConnectionProgress(1)
  try{run.controller?.setFocusBehavior('no-focus-change')}catch{}
  track.addEventListener('ended',()=>{if(captureRun===run){stopBrowserCapture();connectProgress.textContent='Tab sharing stopped. Share again to scan.'}},{once:true})
  capturePreview.srcObject=run.stream;capturePreview.hidden=false;await capturePreview.play()
  scrollAnalytics.hidden=typeof run.controller?.forwardWheel!=='function'
  connectProgress.textContent='Reading your shared tab privately. Scroll to the engagement tiles when prompted.'
  run.worker=await startXScanner()
  if(run.cancelled){await run.worker.terminate().catch(()=>{});return}
  await run.worker.setParameters({tessedit_pageseg_mode:'11'})
  setConnectionProgress(2)
  const canvas=document.createElement('canvas'),gate=new FrameGate(),started=Date.now()
  let state={},expected=parseXHandle(xHandleField.value)
  while(!run.cancelled&&Date.now()-started<120000){
   if(capturePreview.videoWidth){
    const ratio=Math.min(1,2200/capturePreview.videoWidth,1800/capturePreview.videoHeight)
    const width=Math.round(capturePreview.videoWidth*ratio),height=Math.round(capturePreview.videoHeight*ratio)
    if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
    canvas.getContext('2d').drawImage(capturePreview,0,0,width,height)
    if(gate.changed(canvas)){
     let readTimer
     const result=await Promise.race([
      run.worker.recognize(canvas,{}, {tsv:true,text:false}),
      new Promise((_,reject)=>{readTimer=setTimeout(()=>reject(Error('The scanner timed out. Share the X tab again to retry.')),30000)})
     ]).finally(()=>clearTimeout(readTimer))
     if(run.cancelled)return
     if(run.handleChanged){
      const next=parseXHandle(xHandleField.value)
      if(next?.toLowerCase()!==expected?.toLowerCase()){state={};expected=next;setConnectionProgress(2);showScanMetrics({})}
      run.handleChanged=false
     }
     const frame=inspectAnalyticsFrame(ocrWords(result.data.tsv),{fallbackHandle:expected||state.handle,continuation:!!state.range7,confirmedWeek:!!run.confirmedWeek})
     if(frame?.rangeOther)run.confirmedWeek=false
     confirmWeek.hidden=!(frame?.overview&&!frame.range7&&!frame.rangeOther&&!run.confirmedWeek)
     if(frame?.needsHandle){connectProgress.textContent='X has hidden the handle. Enter your X profile above to continue.';await new Promise(resolve=>setTimeout(resolve,900));continue}
     if(frame?.handle&&expected&&frame.handle.toLowerCase()!==expected.toLowerCase())throw Error('The shared X account does not match your added profile.')
     state=mergeFrame(state,frame,expected)
     setConnectionProgress(scannedTasks(state))
     showScanMetrics(state)
     if(state.invalid)connectProgress.textContent='Metrics changed during capture. Return to the 7D overview to rescan.'
     else if(state.complete){
      applyFreefallCapture({version:1,source:'browser',handle:state.handle,week:state.metrics,quarter:null,frames:state.frames,observed:Date.now()})
      setConnectionProgress(connectionTasks)
      connectProgress.textContent='X connected. Your worth card is ready.'
      shareAnalytics.hidden=true;$('#openAnalytics').hidden=true;$('#disconnectX').hidden=true;connectionDone.hidden=false
      connectionDone.focus();return
     }else if(state.range7)connectProgress.textContent='Seven-day view confirmed. Scroll down to impressions, likes, replies and reposts.'
     else if(frame?.rangeOther)connectProgress.textContent='X shows a different date range. Select 7D in Account overview.'
     else if(!confirmWeek.hidden)connectProgress.textContent='Select 7D in X, then confirm it here if the date range is not visible.'
     else connectProgress.textContent='Show Account overview in X with the 7D date range and metric tiles.'
    }
   }
   await new Promise(resolve=>setTimeout(resolve,900))
  }
  if(!run.cancelled)throw Error('The complete analytics could not be read. Return to the 7D overview and share again.')
 }catch(error){if(!run.cancelled)connectProgress.textContent=error.name==='NotAllowedError'?'Tab sharing permission is needed. Select your X analytics tab to try again.':error.message||'Could not read this tab.'}
 finally{if(captureRun===run)stopBrowserCapture()}
}
function importFreefallCapture(){
 if(!location.hash.startsWith('#freefall='))return
 const fragment=location.hash
 history.replaceState(history.state,'',location.pathname+location.search)
 try{applyFreefallCapture(decodeFreefall(fragment),{rank:false});msg.textContent='Freefall capture loaded. This card stays on this device until you create a share link.'}catch(error){msg.textContent=error.message||'Freefall capture could not be read.'}
}
link.onpaste=e=>{
 const raw=e.clipboardData?.getData('text/plain')
 if(!raw||busy)return
 e.preventDefault();link.value=raw.trim().replace(/[\r\n]+/g,' ')
 clearTimeout(auto);if(link.value)$('#lookup').requestSubmit()
}
link.oninput=e=>{
 clearTimeout(auto)
 if(!busy&&(/^[^ ]+\.[a-z]+\/[^ ]+/i.test(link.value.trim())||/^@[a-z0-9_]{1,15}$/i.test(link.value.trim())))auto=setTimeout(()=>{if(!busy)$('#lookup').requestSubmit()},950)
}
async function lookup(raw){
 const url=/^@[a-z0-9_]{1,15}$/i.test(raw)?'https://x.com/'+raw.slice(1):/^https?:/i.test(raw)?raw:'https://'+raw
 const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(36000)})
 const next=await response.json()
 if(!next.n||!next.id||!next.u)throw Error()
 const jobs=[]
 if(next.worth==null&&['GitHub','GitLab','Bluesky','Mastodon','DEV Community'].includes(next.n)){
  jobs.push(import('./recover.js').then(({recover})=>recover(next)).catch(()=>{}))
 }
 if(next.n==='X'){
  const handle=new URL(url).pathname.split('/').filter(Boolean)[0]?.replace(/^@/,'')
  if(handle?.toLowerCase()===next.id)next.id=handle
  if(next.worth==null)jobs.push(screenshot(next).catch(()=>{}))
 }
 jobs.push(extractProfileContent(next))
 await Promise.all(jobs)
 if(next.n==='X'&&next.worth==null)next.scope='Public X data unavailable'
 return next
}
const extractPlatforms=new Set(['X','LinkedIn','Instagram','Reddit','YouTube','Threads','TikTok'])
async function extractProfileContent(account){
 if(account.n==='GitHub'){
  try{
   const data=await fetchTech(account)
   const posts=(data?.projects||[]).slice(0,4).map(p=>({text:[p.name,p.language].filter(Boolean).join(' · '),url:p.url,likes:Number.isFinite(p.stars)?p.stars:null}))
   if(data?.snippet?.lines?.length)posts.push({text:data.snippet.lines.slice(0,3).join(' '),url:data.snippet.url||account.u})
   if(posts.length)account.film={source:'GitHub public projects',posts:posts.slice(0,4)}
  }catch{}
  return
 }
 if(!extractPlatforms.has(account.n)||account.film?.posts?.length)return
 try{
  const response=await fetch('/api/social-film?url='+encodeURIComponent(account.u),{signal:AbortSignal.timeout(27000)})
  if(!response.ok)return
  const data=await response.json()
  if(data.posts?.length)account.film={posts:data.posts,source:data.source}
  if(data.summary){
   account.summary=account.summary||{}
   for(const key of ['audience','posts','likes','replies','reposts','views'])if(account.summary[key]==null&&data.summary[key]!=null)account.summary[key]=data.summary[key]
  }
  if(account.worth==null&&Number.isFinite(data.valuation?.worth)){account.worth=data.valuation.worth;account.scope=data.valuation.scope}
 }catch{}
}
function updateConnectPrompt(){
 const prompt=$('#connectPrompt')
 if(!prompt||guest)return
 const needs=accounts.some(a=>a.n==='X'&&a.scope!=='Connected X analytics'&&a.worth==null)&&!connectedAccount()
 prompt.hidden=!needs
}
$('#lookup').onsubmit=async e=>{
 e.preventDefault();clearTimeout(auto);if(busy)return
 const all=[...new Set(link.value.trim().split(/[\s,;]+/).filter(Boolean))]
 if(!all.length)return
 const urls=all.slice(0,12)
 busy=true;updateShare();link.readOnly=true;$('#record').disabled=$('#saveImage').disabled=$('#add').disabled=true
 msg.textContent='Making your card…'
 let added=0,duplicate=0,errors=0,extra=all.length-urls.length
 try{
 for(let start=0;start<urls.length;start+=3){
 const rows=await Promise.allSettled(urls.slice(start,start+3).map(lookup))
 for(const row of rows){
 if(row.status==='rejected'){errors++;continue}
 const next=row.value
 const at=accounts.findIndex(a=>a.u.toLowerCase()===next.u.toLowerCase())
 if(at>=0){if(accounts[at].scope!=='Connected X analytics'&&(next.worth!=null||accounts[at].worth==null||next.film?.posts?.length))accounts[at]=next;duplicate++}
 else if(accounts.length<12){accounts.push(next);added++}
 else extra++
 }
 refresh()
 }
 if(added||duplicate)link.value=''
 const needsConnect=accounts.some(a=>a.n==='X'&&a.scope!=='Connected X analytics'&&a.worth==null)
 const extracted=accounts.some(a=>a.film?.posts?.length)
 const xPosts=accounts.some(a=>a.n==='X'&&a.film?.posts?.length)
 msg.textContent=[duplicate?'Already added.':'',errors?errors+' unreadable.':'',extra?'Maximum 12 profiles.':'',extracted&&!needsConnect?'Public profile content extracted.':'',needsConnect?(xPosts?'Public X metrics are unavailable. Visible posts were kept. Connect X on this device if you want to price this card.':'Public X data is unavailable. Connect X on this device if you want to price this card.'):''].filter(Boolean).join(' ')
 updateConnectPrompt()
 }finally{busy=false;link.readOnly=false;$('#record').disabled=$('#saveImage').disabled=$('#add').disabled=false;updateShare()}
}

const readyArt=Promise.allSettled([...assets,...Object.values(logos)].map(img=>img.decode()))
async function ensureArt(){
 await photoRestore
 if(artworkVersion===2&&!personalPhoto&&generated&&!generatedImage.naturalWidth){
  generatedImage.src=await avatarFor(promptBox.value.trim().toLowerCase(),seed)
 }
 const required=[artworkVersion===2?(personalPhoto|| (generated?generatedImage:loadSheet(portraits[portraitIndex].sheet))):assets[style],assets[2],...accounts.map(a=>logos[iconName(a.n)])]
 await Promise.all(required.map(async img=>{
 if(img.naturalWidth)return
 try{await img.decode()}catch{img.src=img.src;await img.decode()}
 }))
 await document.fonts.ready
}
const dialog=$('#film'),player=$('#player'),hint=$('#hint'),progress=$('#progress')
let session,videoURL
let wanReady
function checkWan(){
 return wanReady??=wanAvailable().then(ready=>{
  if(ready){$('#record').title='Create cinematic video';$('#record').setAttribute('aria-label','Create cinematic video')}
  return ready
 })
}
function download(file,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function xAccount(){return accounts.find(a=>a.n==='X')}
$('#enhanceX').onclick=()=>{
 const handle=xAccount()?.id
 location.href='/enhance'+(handle?'?handle='+encodeURIComponent(handle):'')
}
function photoReady(){
 const using=!!personalPhoto?.naturalWidth
 $('#uploadPhoto .buttonLabel').textContent=using?'Replace photo':'Your photo'
 $('#uploadPhoto').setAttribute('aria-label',using?'Replace your photo':'Upload your photo')
 $('#uploadPhoto').title=$('#uploadPhoto').getAttribute('aria-label')
 $('#clearPhoto').hidden=!using
}
async function applyPersonalPhoto(image){
 if(personalPhoto?.dataset?.objectUrl)URL.revokeObjectURL(personalPhoto.dataset.objectUrl)
 personalPhoto=image
 photoBias=image?await faceBias(image):-.12
 photoReady();if(paused&&!session)draw(.48);else restart()
}
function restorePersonalPhoto(){
 photoRestore=(async()=>{
  const image=await loadPersonalPhoto()
  if(image)await applyPersonalPhoto(image)
  else photoReady()
 })()
 return photoRestore
}
$('#uploadPhoto').onclick=()=>$('#photoFile').click()
$('#photoFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  const blob=await readPersonalPhoto(file)
  await savePersonalPhoto(blob)
  const url=URL.createObjectURL(blob),image=new Image()
  image.src=url;await image.decode();image.dataset.objectUrl=url
  await applyPersonalPhoto(image)
  msg.textContent='Your photo is on the card. It stays on this device and appears in saved images and videos.'
 }catch(err){msg.textContent=err.message||'Unable to use this photo.'}
}
$('#clearPhoto').onclick=async()=>{
 await clearPersonalPhoto();await applyPersonalPhoto(null)
 msg.textContent='The illustrated character is back on the card.'
}
$('#saveImage').onclick=async()=>{try{await ensureArt()}catch{msg.textContent='Image unavailable. Please retry.';return}draw(.52);canvas.toBlob(file=>{if(file)download(file,'Socialworth-'+model.id+(back?'-profiles':'-worth')+'.png')})}
function stop(s){
 if(!s)return
 s.controller?.abort();releaseMotion(s.motion)
 cancelAnimationFrame(s.raf);clearTimeout(s.timer)
 if(s.rec?.state==='recording')s.rec.stop()
 s.stream?.getTracks().forEach(t=>t.stop())
 if(s.audio&&s.audio.state!=='closed')s.audio.close().catch(()=>{})
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{const prev=session;session=null;stop(prev);player.replaceChildren();$('#shareOptions').hidden=true;$('#shareOptions').dataset.ready='false';if(videoURL)URL.revokeObjectURL(videoURL);$('#save').onclick=$('#share').onclick=null;restart();runPreview()}
$('#record').onclick=async()=>{
 stopMusicPreview()
 const tech=techAccount(),intro=tech?7:0,seconds=filmSeconds();const s=session={controller:new AbortController()};$('#ready').hidden=true;progress.textContent='Preparing film…';hint.textContent='Keep this tab open.'
 const out=document.createElement('canvas');out.width=720;out.height=1280;player.replaceChildren(out)
 dialog.showModal()
 try{
 await ensureArt();if(session!==s)return
 let techData=null
 if(tech){progress.textContent='Setting the scene…';techData=await fetchTech(tech);if(session!==s)return}
 const xAccount=accounts.find(a=>a.n==='X')
 let socialStages=[]
 if(socialAccounts().length){
  progress.textContent='Setting the scene…'
  socialStages=await Promise.all(socialAccounts().map(beginSocial))
  if(session!==s)return
 }
 const wan=personalPhoto?.naturalWidth?null:await checkWan()
 if(wan){
  if(session!==s)return
  progress.textContent='Creating your scene…';hint.textContent='Good things take a moment.'
  try{s.motion=await animateInspiration(promptBox.value,s.controller.signal,state=>{if(session===s)progress.textContent=state==='queued'?'Your scene is in line…':'Creating your scene…'},wan.backend)}
  catch{if(session!==s)return;s.wanUnavailable=true}
  if(session!==s){stop(s);return}
 }
 const socialCard=document.createElement('canvas')
 socialCard.width=720;socialCard.height=1280
 const socialCtx=socialCard.getContext('2d')
 const g=out.getContext('2d')
 function render(t){
  const elapsed=t*seconds
  if(techData&&elapsed<intro){developerShot(g,techData,xAccount,elapsed,logos.github);return}
  const usedIntro=techData?intro:0
  const tCard=Math.max(0,elapsed-usedIntro),socialSpan=socialStages.length*5
  const cardSpan=seconds-usedIntro-socialSpan,first=socialSpan?cardSpan*.60:cardSpan
  if(socialSpan&&tCard>=first&&tCard<first+socialSpan){
   const pos=(tCard-first)/5,index=Math.min(socialStages.length-1,Math.floor(pos)),stage=socialStages[index]
   scene(socialCtx,style,Math.min(.60,first/cardSpan),s.motion)
   drawSocialFrame(g,socialCard,stage,pos-index,logos[iconName(stage.account.n)])
   return
  }
  const ct=!socialSpan ? tCard/cardSpan : tCard<first ? .60*tCard/first : .60+.40*(tCard-first-socialSpan)/(cardSpan-first)
  const shot=drawCinemaCard(g,Math.max(0,Math.min(1,ct)),{
   texture,paintBackdrop:(c,t)=>backdrop(c,t,s.motion),
   paintFace:(c,t,reverse)=>face(c,t,reverse,s.motion),
   hue:direction.h||260
  })
  promoLockup(g,Math.max(0,Math.min(1,ct)),shot)
  if(accounts.length)drawPlatformFilmMarks(g,accounts.map(a=>a.n),logos,iconName)
 }
 const score=$('#sound').checked?{seed,track:musicTrack,cardStart:techData?intro:0,cardSpan:seconds-(techData?intro:0)-socialStages.length*5,socialSpan:socialStages.length*5}:null
 let blob=null
 try{
  const {canFastExport,exportFilm}=await import('./fast-export.js')
  if(await canFastExport({audio:true})){
   hint.textContent=(s.wanUnavailable?'Using standard motion. ':'')+'Exporting as fast as this device allows.'
   blob=await exportFilm({canvas:out,seconds,render,score,signal:s.controller.signal,onProgress:p=>{if(session===s)progress.textContent='Exporting · '+Math.floor(p*100)+'%'}})
  }
 }catch(error){
  if(error?.name==='AbortError'||session!==s)throw error
  blob=null
 }
 if(!blob){
 hint.textContent=(s.wanUnavailable?'Using standard motion. ':'')+'Keep this tab open for '+seconds+' seconds.'
 s.stream=out.captureStream(30)
 try{s.audio=new AudioContext();await s.audio.resume()
 if(session!==s)return
 s.dest=s.audio.createMediaStreamDestination();s.stream.addTrack(s.dest.stream.getAudioTracks()[0])}catch{s.dest=null}
 const formats=s.dest?['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm']:['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp8','video/webm']
 const type=formats.find(t=>MediaRecorder.isTypeSupported(t))
 if(!type)throw Error()
 const rec=s.rec=new MediaRecorder(s.stream,{mimeType:type,videoBitsPerSecond:6000000}),parts=[]
 const result=new Promise((ok,fail)=>{
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=fail;rec.onstop=()=>parts.length?ok():fail()
 })
 render(0)
 rec.start();const start=performance.now()
 if(s.dest&&score)cinematicScore(s.audio,s.dest,seconds,score)
 function tick(){
 if(session!==s||rec.state!=='recording')return
 const t=Math.min(1,(performance.now()-start)/(seconds*1000))
 render(t);progress.textContent='Exporting · '+Math.floor(t*100)+'%'
 if(t<1)s.raf=requestAnimationFrame(tick)
 else rec.stop()
 }
 s.timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},seconds*1000+100)
 tick();await result
 if(session!==s)return
 const mime=rec.mimeType.split(';')[0]
 blob=new Blob(parts,{type:mime})
 progress.textContent='Finishing MP4…';hint.textContent='Writing AAC audio for sharing.'
 blob=await toMp4(blob,{signal:s.controller.signal,onProgress:p=>{if(session===s)progress.textContent='Finishing MP4 · '+Math.floor(p*100)+'%'}})
 if(session!==s)return
 }
 const file=new File([blob],'Socialworth-'+model.id+'-'+(personalPhoto?'photo':artworkVersion===2?portraits[portraitIndex].name.replaceAll(' ','-'):styles[style])+'.mp4',{type:'video/mp4'})
 const video=document.createElement('video');video.src=videoURL=URL.createObjectURL(file);video.playsInline=video.controls=video.loop=true;video.muted=true
 player.replaceChildren(video);video.play().catch(()=>{})
 progress.textContent='Your video is ready'
 $('#save').onclick=()=>download(file,file.name)
 const share=$('#share'),options=$('#shareOptions'),native=$('#shareNative')
 options.hidden=true;share.setAttribute('aria-expanded','false');share.disabled=false
 native.hidden=!navigator.canShare?.({files:[file]})
 native.onclick=async()=>{try{await navigator.share({files:[file],title:'My Socialworth card'})}catch(e){if(e.name!=='AbortError')hint.textContent='Download the MP4 to share it.'}}
 share.onclick=async()=>{
  options.hidden=!options.hidden;share.setAttribute('aria-expanded',String(!options.hidden))
  if(options.hidden||options.dataset.ready==='true')return
  const help=$('#shareHelp');help.textContent='Preparing your card link…'
  $('#shareX').removeAttribute('href');$('#shareLinkedIn').removeAttribute('href')
  try{
   const key=snapshot()
   let url=lastLink&&lastKey===key?lastLink:null
   if(!url){
    const r=await fetch('/api/cards',{method:'POST',headers:{'Content-Type':'application/json'},body:key})
    const result=await r.json()
    if(!r.ok||!result.id)throw Error()
    url=location.origin+'/?c='+result.id
    lastKey=key;lastLink=url;updateShare()
   }
   if(session!==s)return
   const links=shareDestinations(url)
   $('#shareX').href=links.x;$('#shareLinkedIn').href=links.linkedin
   options.dataset.ready='true'
   help.textContent='Platform links share your card. Attach the downloaded MP4 to include the video.'
  }catch{help.textContent='Could not create the card link. Close and reopen Share to retry.'}
 }
 for(const id of ['#shareX','#shareLinkedIn'])$(id).onclick=()=>{if(!$(id).hasAttribute('href'))return;download(file,file.name)}
 options.dataset.ready='false'
 $('#ready').hidden=false
 hint.textContent=score?'Unmute to hear the beat.':''
 }catch{if(session===s){progress.textContent='Video unavailable';hint.textContent='Please try again or save your card as an image.'}}
 finally{stop(s)}
}
let last=0,previewFrame=0
function preview(now){
 previewFrame=0
 if(document.hidden||session||paused)return
 if(direction){last=now;draw(previewTime(now))}
 previewFrame=requestAnimationFrame(preview)
}
function runPreview(){
 if(!previewFrame&&!document.hidden&&!session&&!paused)previewFrame=requestAnimationFrame(preview)
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){if(previewFrame){cancelAnimationFrame(previewFrame);previewFrame=0}}
 else runPreview()
})
const cardId=new URLSearchParams(location.search).get('c')
const guest=cardId!==null
let spinning=!paused,frameState=null,lastLink='',lastKey='',publishing=false
const camera=$('#motion'),layer=$('#overlay'),strength=$('#strength')
const library=portraits.map((p,i)=>({name:p.name,prompt:p.name,character:i,m:p.group==='Tech icons'?3:i%5,fx:p.group,hue:(i*137)%360,overlay:0}))
let selected=0
function preset(i){
 selected=(i+library.length)%library.length
 const item=library[selected]
 artworkVersion=2;variation=0;back=false;promptBox.value=item.prompt;camera.selectedIndex=item.m;layer.selectedIndex=item.overlay;direct();rail()
 $('#catalog').close();if($('#search').value)$('#search').value=''
}
function tile(i,small){
 const item=library[i],b=document.createElement('button'),art=document.createElement('span')
 b.className='swatch';b.title=item.name;b.setAttribute('aria-label',item.name);b.setAttribute('aria-pressed',String(promptBox.value===item.prompt))
 const p=portraits[item.character]
 art.style.backgroundImage='url('+p.src+')'
 const cols=p.cols||5,rows=p.rows||5
 art.style.backgroundSize=(cols*100)+'% '+(rows*100)+'%'
 art.style.backgroundPosition=(p.tile%cols)*100/(cols-1)+'% '+Math.floor(p.tile/cols)*100/(rows-1)+'%'
 b.append(art);if(!small)b.append(item.name);b.onclick=()=>preset(i);return b
}
function rail(){
 const buttons=[-1,1].map(d=>{
 const b=document.createElement('button');b.textContent=d>0?'⌄':'⌃';b.setAttribute('aria-label',d>0?'Next style':'Previous style');b.onclick=()=>preset(selected+d);return b
 })
 $('#rail').replaceChildren(buttons[0],...[-1,0,1].map(d=>tile((selected+d+library.length)%library.length,true)),buttons[1])
}
function gallery(){
 const q=$('#search').value.toLowerCase().trim()
 const tiles=library.flatMap((a,i)=>(a.prompt+" "+a.fx+" "+portraits[i].tags).toLowerCase().includes(q)?[tile(i,false)]:[])
 $('#grid').replaceChildren(...(tiles.length?tiles:['Try a mood, color or platform.']))
}
$('#stylePrompt').onclick=()=>{if($('#catalog').open)$('#catalog').close();$('#styleDialog').showModal();promptBox.focus()}
$('#styleDialog').addEventListener('close',()=>$('#browse').focus())
$('#insightsOpen').onclick=()=>$('#insightsDialog').showModal()
function musicStatus(){
 $('#musicStatus').textContent=$('#sound').checked?'Included in your video when sound is on.':'Sound is off for your video.'
}
function stopMusicPreview(){
 clearTimeout(musicTimer);musicTimer=0
 const audio=musicPreview;musicPreview=null
 if(audio&&audio.state!=='closed')audio.close().catch(()=>{})
 $('#previewMusic').textContent='▶ Preview';$('#previewMusic').setAttribute('aria-pressed','false')
 musicStatus()
}
function showTracks(){
 $('#trackChoices').replaceChildren(...Object.entries(soundtracks).map(([id,track])=>{
  const button=document.createElement('button');button.type='button';button.textContent=track.name
  button.setAttribute('aria-pressed',String(id===musicTrack))
  button.onclick=()=>{
   stopMusicPreview();musicTrack=id
   try{localStorage.setItem('sw-soundtrack',id)}catch{}
   for(const choice of $('#trackChoices').children)choice.setAttribute('aria-pressed',String(choice===button))
  }
  return button
 }))
}
$('#previewMusic').onclick=async()=>{
 if(musicPreview){stopMusicPreview();return}
 try{
  const audio=musicPreview=new AudioContext()
  $('#previewMusic').textContent='■ Stop';$('#previewMusic').setAttribute('aria-pressed','true')
  await audio.resume()
  if(musicPreview!==audio)return
  cinematicScore(audio,audio.destination,8,{track:musicTrack,cardSpan:8})
  $('#musicStatus').textContent='Playing '+soundtracks[musicTrack].name+'.'
  musicTimer=setTimeout(stopMusicPreview,8250)
 }catch{stopMusicPreview();$('#musicStatus').textContent='Audio preview is unavailable in this browser.'}
}
$('#controls').addEventListener('close',stopMusicPreview)
$('#music').onclick=()=>{showTracks();musicStatus();$('#controls').showModal();$('#previewMusic').focus();$('#musicSettings').scrollIntoView({block:'nearest'})}
$('#sound').onchange=()=>{const use=$('.soundToggle use');use.setAttribute('href',$('#sound').checked?'#i-sound':'#i-mute');$('.soundToggle').title=$('#sound').checked?'Mute soundtrack':'Enable soundtrack';musicStatus()}
showTracks();musicStatus()
$('#browse').onclick=()=>{gallery();$('#catalog').showModal()}
$('#search').oninput=gallery
$('#effects').onclick=()=>{visualEffects();$('#controls').showModal()}
document.querySelectorAll('.dismiss').forEach(b=>b.onclick=()=>b.closest('dialog').close())
for(const el of [camera,layer,strength])el.oninput=()=>{direct();updateShare()}
function visualEffects(){
 for(const [select,id,names] of [[camera,'cameraChoices',['Still','Push in','Pull out','Breathe','Rhythm']],[layer,'overlayChoices',['Clean','Profile','Message','Both','Live view']]]){
  const root=$('#'+id)
  root.replaceChildren(...names.map((name,i)=>{
   const button=document.createElement('button'),demo=document.createElement('span'),frame=document.createElement('i')
   button.type='button';button.className='effectTile';button.setAttribute('aria-label',name);button.setAttribute('aria-pressed',i===select.selectedIndex)
   demo.className='effectDemo '+(select===camera?'motion'+i:'detail'+i);frame.className='miniCard';demo.append(frame)
   button.append(demo,name);button.onclick=()=>{select.selectedIndex=i;direct();visualEffects()}
   return button
  }))
 }
}
function cheer(){
 const tech=accounts.some(a=>['GitHub','GitLab','DEV Community'].includes(a.n))
 if(/ronaldo|cr7|football|messi|kickoff/i.test(promptBox.value))return tech?'Train like Ronaldo. Ship one small fix today and enjoy the win.':'Take a cue from Ronaldo. Practice one move today. Enjoy getting better.'
 const lines={GitHub:'One small commit today can make someone’s work easier tomorrow.',X:'Share one thing you learned today. It could save someone an hour.',LinkedIn:'Write about a mistake you fixed. Someone else is working through it.',Reddit:'A thoughtful reply can turn a stranger into a regular.',Instagram:'Post one frame you love. Let your eye lead the next one.'}
 return lines[accounts[0]?.n]||'Keep showing up for the work you enjoy. Small wins count.'
}
function profilePanel(c,a,y){
 rect(c,42,y,636,93,28,'#0b0914e8');badge(c,a.n,99,y+47,54)
 imprint(c,a.n,149,y+28,21,310,'#deccff')
 imprint(c,'@'+a.id,149,y+61,27,348)
 imprint(c,a.worth==null?'Profile':money(a.worth),649,y+49,26,131,'white',650,'right')
}
const captures=new Map()
function captureProfiles(){
 if(layer.selectedIndex!==4)return
 for(const a of accounts){
  if(a.scope==='Connected X analytics'||captures.has(a.u))continue
  captures.set(a.u,null)
  fetch('https://image.thum.io/get/width/1000/crop/750/maxAge/1/noanimate/'+a.u,{referrerPolicy:'no-referrer',credentials:'omit',signal:AbortSignal.timeout(16000)})
   .then(async res=>{
    if(!res.ok)return
    const pic=await createImageBitmap(await res.blob())
    if(pic.width>=700&&pic.height>=300)captures.set(a.u,pic)
    if(paused&&!session)draw(.48)
   }).catch(()=>{})
 }
}
function extras(c,t){
 const level=layer.selectedIndex
 if(!level||!accounts.length)return
 const a=accounts[Math.floor(t*accounts.length)%accounts.length]
 const y=level===3?442:535
 c.save()
 c.translate(0,7*Math.sin(t*6.28))
 if(level===4){
  const capture=captures.get(a.u)
  if(capture?.width){
   const height=Math.min(capture.height,capture.width*.41)
   c.save();c.translate(360,521);c.rotate(.025*Math.sin(t*6))
   rect(c,-304,-124,608,248,29,'#fdfdfd')
   c.beginPath();c.roundRect(-298,-118,596,236,24);c.clip()
   c.drawImage(capture,0,0,capture.width,height,-298,-118,596,236)
   c.restore()
  }else profilePanel(c,a,535)
  c.restore();return
 }
 if(level===1||level===3){
 profilePanel(c,a,y)
 }
 if(level===2||level===3){
 const top=level===3?548:526,line=cheer(),split=line.lastIndexOf(' ',Math.ceil(line.length*.56))
 rect(c,42,top,636,112,27,'#fbf8ffff')
 imprint(c,'Socialworth',68,top+23,19,280,'#7744aa')
 imprint(c,line.slice(0,split),68,top+52,23,580,'#14101d')
 imprint(c,line.slice(split+1),68,top+82,23,580,'#14101d')
 }
 c.restore()
}
function zoom(t){
 const x=(1-Math.cos(t*Math.PI*2))/2
 const values=[0,t,1-t,x,(1-(t*12)%1)**3]
 return 1+Number(strength.value)*.0042*values[camera.selectedIndex]
}
function snapshot(){
 return JSON.stringify({accounts:accounts.map(({id,n,u,worth,scope,summary})=>({id,n,u,worth,scope,...(scope==='Connected X analytics'?{summary}:{})})),theme:promptBox.value,artworkVersion,variation,sessionSeed,motion:camera.selectedIndex,overlay:layer.selectedIndex,strength:Number(strength.value)})
}
let draftTimer=0
let draftPricingReady=false
function saveCreatorDraft(){
 const shareId=lastLink&&lastKey===snapshot()?new URL(lastLink,location.origin).searchParams.get('c'):null
 draftSaved=writeDraft({version:1,accounts,theme:promptBox.value,artworkVersion,variation,sessionSeed,motion:camera.selectedIndex,overlay:layer.selectedIndex,strength:Number(strength.value),shareId,pricing:draftPricingReady?DRAFT_PRICING:null})
 renderXConnection()
}
function scheduleDraft(){
 clearTimeout(draftTimer)
 draftTimer=setTimeout(saveCreatorDraft,350)
}
addEventListener('pagehide',()=>{clearTimeout(draftTimer);if(!guest)saveCreatorDraft()})
function restoreCreatorDraft(){
 const draft=readDraft();if(!draft)return false
 accounts.push(...draft.accounts);promptBox.value=draft.theme;artworkVersion=draft.artworkVersion;variation=draft.variation;sessionSeed=draft.sessionSeed??sessionSeed
 camera.selectedIndex=draft.motion;layer.selectedIndex=draft.overlay;strength.value=draft.strength
 draftPricingReady=draft.pricing===DRAFT_PRICING
 if(draft.shareId&&accounts.length){lastLink=location.origin+'/?c='+draft.shareId;lastKey=snapshot()}
 return true
}
async function repriceRestoredWorth(){
 if(draftPricingReady)return
 const stale=accounts.filter(account=>account.n!=='X')
 let failed=false
 await Promise.all(stale.map(async account=>{
  try{
   const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:account.u}),signal:AbortSignal.timeout(36000)})
   const next=await response.json()
   if(!accounts.includes(account)||!next.n)throw Error()
   if(Number.isFinite(next.worth)||next.worth==null){
    account.worth=next.worth
    account.scope=next.scope||account.scope
    if(next.summary)account.summary={...account.summary,...next.summary}
   }
  }catch{failed=true}
 }))
 if(failed)return
 draftPricingReady=true
 lastLink=null;lastKey=null
 refresh();saveCreatorDraft()
}
function updateShare(){
 if(guest)return
 const same=lastLink&&lastKey===snapshot()
 $('#publish').disabled=busy||!accounts.length||publishing
 $('#publish').title=same?'Copy link':'Create link';$('#publish').setAttribute('aria-label',$('#publish').title)
 $('#publish .buttonLabel').textContent=$('#publish').title
 $('#openLink').hidden=!same;$('#publicURL').hidden=!same
 if(same){$('#openLink').href=lastLink;$('#publicURL').value=lastLink}
 $('#shareStatus').textContent=same?'Anyone with this link can view your card.':'Anyone with the link can view your card.'
 $('#publish').parentElement.hidden=!accounts.length
 for(const b of [$('#saveImage'),$('#record')])b.disabled=busy||!accounts.length
 scheduleDraft()
}
$('#publish').onclick=async()=>{
 const key=snapshot()
 if(!accounts.length||busy||publishing)return
 publishing=true;updateShare()
 try{
 if(lastKey!==key){
 $('#shareStatus').textContent='Creating your link…'
 const r=await fetch('/api/cards',{method:'POST',headers:{'Content-Type':'application/json'},body:key})
 const result=await r.json()
 if(!r.ok||!result.id)throw Error(String(r.status))
 lastKey=key;lastLink=location.origin+'/?c='+result.id
 }
 if(key!==snapshot())return
 $('#openLink').href=lastLink;$('#publicURL').value=lastLink
 publishing=false;updateShare()
 try{await navigator.clipboard.writeText(lastLink);$('#shareStatus').textContent='Link copied. Anyone with it can view your card.'}
 catch{$('#publicURL').select();$('#shareStatus').textContent='Copy your link below.'}
 }catch(err){publishing=false;updateShare();$('#shareStatus').textContent=err.message==='429'?'Link limit reached. Try again in ten minutes.':'Could not save the link. Please retry shortly.'}
 finally{if(publishing){publishing=false;updateShare()}}
}
function visit(a){
 const url=document.createElement('a'),img=document.createElement('img')
 url.href=a.u;url.target='_blank';url.rel='noopener noreferrer';img.src=logos[iconName(a.n)].src;img.alt=a.n
 url.append(img,'@'+a.id);return url
}
async function showShared(){
 try{
 if(!/^(?:[a-f0-9]{32}|s[A-Za-z0-9_-]{10,16000})$/.test(cardId))throw Error()
 const r=await fetch('/api/cards?id='+encodeURIComponent(cardId))
 if(!r.ok)throw Error()
 const data=await r.json()
 artworkVersion=data.artworkVersion||1;sessionSeed=data.sessionSeed;variation=data.variation;promptBox.value=data.theme
 camera.selectedIndex=data.motion;layer.selectedIndex=data.overlay;strength.value=data.strength
 accounts.push(...data.accounts)
 refresh()
 $('#handle').textContent='@'+model.id
 document.title='@'+model.id+' · Socialworth'
 $('#about').textContent=cheer()
 $('#visitLinks').replaceChildren(...accounts.map(visit))
 $('#duration').textContent='360°'
 await readyArt;document.body.classList.remove('loading');restart()
 }catch{
 $('#handle').textContent='Card unavailable'
 $('#about').textContent='Check the link or make a new card.'
 document.body.classList.add('missing');$('#disclaimer').hidden=true
 }
}
function cardClick(e){
 const r=canvas.getBoundingClientRect()
 const {side,scale,edge,a}=frameState||{side:back?-1:1,scale:1,edge:0,a:1}
 const tx=(e.clientX-r.left)*720/r.width-360,ty=(e.clientY-r.top)*1280/r.height-640
 let x,y,visible=true
 if(frameState?.cinema){
  const point=cinemaCoordinates(frameState.cinema,tx+360,ty+640)
  visible=!!point;[x,y]=point||[0,0]
 }else{
  const local=tx/(a*scale-tx*edge/cardPerspective)
  x=360+local;y=640+ty*(cardPerspective+local*edge)/(cardPerspective*scale)
 }
 const n=accounts.length
 if(visible&&(frameState?.cinema||a>.45)&&n){
 const cols=n>7?Math.ceil(n/2):n,s=n>7?65:Math.min(84,551/cols),gap=Math.min(148,874/n)
 const hit=accounts.find((acc,i)=>{
 const row=Math.floor(i/cols),len=Math.min(cols,n-row*cols)
 if(side<0)return x>46&&x<674&&Math.abs(y-(692-gap*(n-1)/2+i*gap))<gap*.45
 return Math.abs(x-(360+(i%cols-(len-1)*.5)*(s+15)))<s*.58&&Math.abs(y-(n>7?1087+row*83:1120))<s*.58
 })
 if(hit){window.open(hit.u,'_blank','noopener,noreferrer');return}
 }
 flip()
}
startPresence()


state();if(guest){visualEffects();showShared()}else{
 const restored=restoreCreatorDraft();suggest();if(!restored&&!promptBox.value)promptBox.value='Steve Jobs'
 const requestedStyle=new URLSearchParams(location.search).get('style')
 if(requestedStyle&&portraits.some(p=>p.name===requestedStyle)){promptBox.value=requestedStyle;artworkVersion=2;variation=0}
 visualEffects()
 if(restored&&accounts.length){refresh();msg.textContent='';repriceRestoredWorth()}else{draftPricingReady=true;direct()}
 selected=portraitIndex;rail();draw(.48);restorePersonalPhoto()
 const hasFreshCapture=location.hash.startsWith('#freefall=');importFreefallCapture()
 const profiles=new URLSearchParams(location.search).get('profiles');if(profiles&&profiles.length<=3200){link.value=profiles;$('#lookup').requestSubmit()}
 const entry=new URLSearchParams(location.search).get('create')
 if(entry==='x'){link.placeholder='Paste your X profile link';msg.textContent='Paste your X profile link. Public activity is extracted when the page exposes it.';link.focus()}
 else if(entry){link.placeholder='Paste your '+(entry==='github'?'GitHub':'public')+' profile link';msg.textContent='Paste a public profile link to extract its content and create a worth card.';link.focus()}
};Promise.all([document.fonts.ready,readyArt]).then(()=>direction&&draw(.48));lexiconReady.then(()=>{if(!direction)return;const p=promptBox.value.trim().toLowerCase();direction=compose(p||(style?'neon rain':'fire'),seed,rand);if((paused||document.hidden)&&!session)draw(.48)});runPreview()
