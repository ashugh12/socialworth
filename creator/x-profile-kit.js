// X profile picture is 400×400 and shown as a circle. The header is 1500×500,
// and the avatar overlaps the lower-left of that banner.
export const PROFILE_SIZE=800
export const BANNER_WIDTH=1500
export const BANNER_HEIGHT=500
export const BANNER_SAFE={left:400,right:1420,top:56,bottom:340}

export function imageSize(image){
 return {width:image?.naturalWidth||image?.width||0,height:image?.naturalHeight||image?.height||0}
}

export function coverRect(image,w,h,zoom=1,panX=0,panY=0){
 const {width:iw,height:ih}=imageSize(image)
 const scale=Math.max(w/Math.max(1,iw),h/Math.max(1,ih))*Math.max(1,zoom)
 const dw=iw*scale,dh=ih*scale
 const maxX=Math.max(0,(dw-w)/2),maxY=Math.max(0,(dh-h)/2)
 return {dx:(w-dw)/2+clamp(panX,-1,1)*maxX,dy:(h-dh)/2+clamp(panY,-1,1)*maxY,dw,dh,maxX,maxY}
}

function clamp(value,min,max){return Math.max(min,Math.min(max,value))}

export function drawCover(c,image,x,y,w,h,zoom=1,panX=0,panY=0){
 if(!imageSize(image).width)return
 const box=coverRect(image,w,h,zoom,panX,panY)
 c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
 c.drawImage(image,x+box.dx,y+box.dy,box.dw,box.dh)
 c.restore()
}

export function orientPhoto(image,rotate=0,flip=1){
 const {width,height}=imageSize(image)
 const turns=((rotate%360)+360)%360
 const swap=turns===90||turns===270
 const canvas=document.createElement('canvas')
 canvas.width=swap?height:width
 canvas.height=swap?width:height
 const c=canvas.getContext('2d')
 c.translate(canvas.width/2,canvas.height/2)
 c.rotate(turns*Math.PI/180)
 c.scale(flip<0?-1:1,1)
 c.drawImage(image,-width/2,-height/2)
 return canvas
}

function fitText(c,text,x,y,maxWidth,weight,size,min,family){
 let next=size
 c.font=weight+' '+next+'px '+family
 while(next>min&&c.measureText(text).width>maxWidth){
  next-=2
  c.font=weight+' '+next+'px '+family
 }
 c.fillText(text,x,y,maxWidth)
 return next
}

export function drawEmptyPreview(canvas){
 canvas.width=1500;canvas.height=620
 const c=canvas.getContext('2d')
 c.fillStyle='#15202b';c.fillRect(0,0,1500,620)
 c.fillStyle='#1d2a36';c.fillRect(0,0,1500,500)
 c.fillStyle='#8b98a5';c.font='600 36px Inter, sans-serif';c.textAlign='center';c.textBaseline='middle'
 c.fillText('Upload a photo to enhance your X profile',750,230)
 c.beginPath();c.arc(210,500,118,0,Math.PI*2);c.fillStyle='#15202b';c.fill()
 c.beginPath();c.arc(210,500,108,0,Math.PI*2);c.fillStyle='#243140';c.fill()
 return canvas
}

export function drawProfilePicture(canvas,kit){
 canvas.width=PROFILE_SIZE;canvas.height=PROFILE_SIZE
 const c=canvas.getContext('2d')
 c.fillStyle='#1a1714';c.fillRect(0,0,PROFILE_SIZE,PROFILE_SIZE)
 const crop=kit.profile||{}
 drawCover(c,kit.photo,0,0,PROFILE_SIZE,PROFILE_SIZE,crop.zoom??1,crop.panX??0,crop.panY??0)
 const vignette=Math.max(0,Math.min(1,kit.vignette??.28))
 if(vignette){
  const shade=c.createRadialGradient(400,330,210,400,400,540)
  shade.addColorStop(0,'#0000');shade.addColorStop(1,'rgba(9,7,13,'+(0.42*vignette)+')')
  c.fillStyle=shade;c.fillRect(0,0,PROFILE_SIZE,PROFILE_SIZE)
 }
 return canvas
}

function serviceList(value){
 return String(value||'').split(/[,|]/).map(item=>item.trim()).filter(Boolean).slice(0,4)
}
function drawServiceChips(c,services,x,y,maxWidth,dark){
 if(!services.length)return 0
 const fill=dark?'#1c1914cc':'#f7f1e4ee'
 const stroke=dark?'#1c1914':'#fff8ea'
 const text=dark?'#f7f1e4':'#1c1914'
 c.font='650 18px Inter, sans-serif'
 c.textAlign='left';c.textBaseline='middle'
 let cursor=x
 const height=36
 for(const service of services){
  const width=Math.min(maxWidth,c.measureText(service).width+30)
  if(cursor>x&&cursor+width>x+maxWidth)break
  c.fillStyle=fill;c.strokeStyle=stroke;c.lineWidth=1.5
  c.beginPath()
  if(c.roundRect)c.roundRect(cursor,y,width,height,18)
  else c.rect(cursor,y,width,height)
  c.fill();c.stroke()
  c.fillStyle=text;c.fillText(service,cursor+15,y+height/2,width-30)
  cursor+=width+10
 }
 return height
}
function drawBannerText(c,kit){
 const dark=kit.textColor==='dark'
 const title=dark?'#1c1914':'#f7f1e4'
 const sub=dark?'#4a4336':'#e4d3ae'
 const maxWidth=(kit.layout==='full'||kit.layout==='text'?BANNER_SAFE.right:kit.layout==='split'?820:900)-BANNER_SAFE.left
 const name=(kit.name||'').trim()
 const handle=kit.handle?'@'+kit.handle:''
 const role=(kit.role||'').trim()
 const services=serviceList(kit.services)
 const fun=(kit.fun||kit.tagline||'').trim()
 const rows=[]
 if(name)rows.push({kind:'text',text:name,weight:'650',size:52,min:32,family:'Display, Inter, sans-serif',color:title,gap:10})
 if(handle)rows.push({kind:'text',text:handle,weight:name?'600':'650',size:name?24:52,min:20,family:'Display, Inter, sans-serif',color:name?sub:title,gap:16})
 else if(!name&&!role)rows.push({kind:'text',text:'Your X profile',weight:'650',size:52,min:32,family:'Display, Inter, sans-serif',color:title,gap:16})
 if(role)rows.push({kind:'text',text:role,weight:'600',size:24,min:18,family:'Inter, sans-serif',color:title,gap:14})
 if(services.length)rows.push({kind:'chips',services,gap:16})
 if(fun)rows.push({kind:'text',text:fun,weight:'500',size:24,min:16,family:'SerifArt, Georgia, serif',color:sub,gap:0})
 const blockH=rows.reduce((sum,row)=>sum+(row.kind==='chips'?36:row.size)+row.gap,0)
 let y=BANNER_SAFE.top+Math.max(10,(BANNER_SAFE.bottom-BANNER_SAFE.top-blockH)/2)
 c.textAlign='left'
 for(const row of rows){
  if(row.kind==='chips'){
   drawServiceChips(c,row.services,BANNER_SAFE.left,y,maxWidth,dark)
   y+=36+row.gap
  }else{
   c.fillStyle=row.color
   c.textBaseline='top'
   fitText(c,row.text,BANNER_SAFE.left,y,maxWidth,row.weight,row.size,row.min,row.family)
   y+=row.size+row.gap
  }
 }
}

export function drawProfileBanner(canvas,kit){
 canvas.width=BANNER_WIDTH;canvas.height=BANNER_HEIGHT
 const c=canvas.getContext('2d')
 const crop=kit.banner||{}
 const layout=kit.layout||'photo-right'
 const overlay=Math.max(0,Math.min(.85,kit.overlay??.42))
 const zoom=crop.zoom??1,panX=crop.panX??0,panY=crop.panY??0
 const photo=kit.bannerPhoto||kit.photo
 if(layout==='text'){
  const wash=c.createLinearGradient(0,0,BANNER_WIDTH,BANNER_HEIGHT)
  wash.addColorStop(0,'#1a1612');wash.addColorStop(.55,'#2a241c');wash.addColorStop(1,'#3a3124')
  c.fillStyle=wash;c.fillRect(0,0,BANNER_WIDTH,BANNER_HEIGHT)
 }else if(layout==='full'){
  drawCover(c,photo,0,0,BANNER_WIDTH,BANNER_HEIGHT,zoom,panX,panY)
  c.fillStyle='rgba(18,15,22,'+overlay+')';c.fillRect(0,0,BANNER_WIDTH,BANNER_HEIGHT)
 }else if(layout==='split'){
  c.fillStyle='#16131a';c.fillRect(0,0,BANNER_WIDTH,BANNER_HEIGHT)
  drawCover(c,photo,860,0,640,BANNER_HEIGHT,zoom,panX,panY)
  c.fillStyle='rgba(18,15,22,'+(overlay*.45)+')';c.fillRect(860,0,640,BANNER_HEIGHT)
  const fade=c.createLinearGradient(860,0,1040,0)
  fade.addColorStop(0,'#16131a');fade.addColorStop(1,'#16131a00')
  c.fillStyle=fade;c.fillRect(860,0,180,BANNER_HEIGHT)
 }else{
  c.save();c.filter='blur(28px) saturate(1.05)';drawCover(c,photo,-40,-80,BANNER_WIDTH+80,BANNER_HEIGHT+160,1.08,panX,panY);c.restore()
  const wash=c.createLinearGradient(0,0,BANNER_WIDTH,0)
  wash.addColorStop(0,'rgba(18,15,22,'+Math.min(.92,overlay+.42)+')')
  wash.addColorStop(.42,'rgba(18,15,22,'+Math.min(.78,overlay+.18)+')')
  wash.addColorStop(.72,'rgba(18,15,22,'+Math.max(.12,overlay-.18)+')')
  wash.addColorStop(1,'rgba(18,15,22,'+Math.max(.06,overlay-.28)+')')
  c.fillStyle=wash;c.fillRect(0,0,BANNER_WIDTH,BANNER_HEIGHT)
  const photoX=940,photoW=560
  drawCover(c,photo,photoX,-10,photoW,BANNER_HEIGHT+20,zoom,panX,panY)
  const photoFade=c.createLinearGradient(photoX,0,photoX+240,0)
  photoFade.addColorStop(0,'#120f16');photoFade.addColorStop(.55,'#120f1688');photoFade.addColorStop(1,'#120f1600')
  c.fillStyle=photoFade;c.fillRect(photoX,0,240,BANNER_HEIGHT)
 }
 drawBannerText(c,kit)
 return canvas
}

export function drawProfilePreview(canvas,profile,banner){
 canvas.width=1500;canvas.height=620
 const c=canvas.getContext('2d')
 c.fillStyle='#15202b';c.fillRect(0,0,1500,620)
 c.drawImage(banner,0,0,1500,500)
 c.beginPath();c.arc(210,500,118,0,Math.PI*2);c.fillStyle='#15202b';c.fill()
 c.save();c.beginPath();c.arc(210,500,108,0,Math.PI*2);c.clip()
 c.drawImage(profile,102,392,216,216)
 c.restore()
 c.strokeStyle='#15202b';c.lineWidth=10;c.beginPath();c.arc(210,500,113,0,Math.PI*2);c.stroke()
 return canvas
}
