// X profile picture is 400×400 and shown as a circle. The header is 1500×500,
// and the avatar overlaps the lower-left of that banner.
export const PROFILE_SIZE=800
export const BANNER_WIDTH=1500
export const BANNER_HEIGHT=500
export const BANNER_SAFE={left:400,right:1420,top:56,bottom:340}

function coverImage(c,image,x,y,w,h,focusX=.5,focusY=.38){
 if(!image?.width&&!image?.naturalWidth)return
 const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height
 const scale=Math.max(w/iw,h/ih)
 const dw=iw*scale,dh=ih*scale
 c.drawImage(image,x+(w-dw)*focusX,y+(h-dh)*focusY,dw,dh)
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
 coverImage(c,kit.photo,0,0,PROFILE_SIZE,PROFILE_SIZE,kit.focusX??.5,kit.focusY??.22)
 const shade=c.createRadialGradient(400,330,210,400,400,540)
 shade.addColorStop(0,'#0000');shade.addColorStop(1,'#09070d59')
 c.fillStyle=shade;c.fillRect(0,0,PROFILE_SIZE,PROFILE_SIZE)
 return canvas
}

export function drawProfileBanner(canvas,kit){
 canvas.width=BANNER_WIDTH;canvas.height=BANNER_HEIGHT
 const c=canvas.getContext('2d')
 c.save();c.filter='blur(28px) saturate(1.05)';c.drawImage(kit.photo,-40,-80,BANNER_WIDTH+80,BANNER_HEIGHT+160);c.restore()
 const wash=c.createLinearGradient(0,0,BANNER_WIDTH,0)
 wash.addColorStop(0,'#120f16e6');wash.addColorStop(.42,'#120f1699');wash.addColorStop(.72,'#120f1633');wash.addColorStop(1,'#120f1614')
 c.fillStyle=wash;c.fillRect(0,0,BANNER_WIDTH,BANNER_HEIGHT)
 const photoX=980,photoW=520
 c.save();c.beginPath();c.rect(photoX,0,photoW,BANNER_HEIGHT);c.clip()
 coverImage(c,kit.photo,photoX,-30,photoW,BANNER_HEIGHT+40,kit.focusX??.5,kit.focusY??.18)
 const photoFade=c.createLinearGradient(photoX,0,photoX+180,0)
 photoFade.addColorStop(0,'#120f16');photoFade.addColorStop(1,'#120f1600')
 c.fillStyle=photoFade;c.fillRect(photoX,0,180,BANNER_HEIGHT)
 c.restore()
 const handle=kit.handle?'@'+kit.handle:'Your X profile'
 c.textAlign='left';c.textBaseline='middle'
 c.fillStyle='#f7f1e4';c.font='650 58px Display, Inter, sans-serif'
 c.fillText(handle,BANNER_SAFE.left,188,620)
 c.fillStyle='#e4d3ae';c.font='500 28px Inter, sans-serif'
 c.fillText(kit.subtitle||'Enhanced profile picture and banner',BANNER_SAFE.left,248,620)
 c.fillStyle='#cbbfa6';c.font='500 20px Inter, sans-serif'
 c.fillText('Visible on your X profile',BANNER_SAFE.left,292,620)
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
