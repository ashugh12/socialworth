// Personal card photos stay in this browser. They are never posted with a share link.
const DB_NAME='socialworth-studio',STORE='photos',KEY='personal'
const TYPES=new Set(['image/png','image/jpeg','image/webp','image/avif'])
const MAX_BYTES=12*1024*1024

function openDb(){
 return new Promise((ok,no)=>{
  const req=indexedDB.open(DB_NAME,1)
  req.onupgradeneeded=()=>req.result.createObjectStore(STORE)
  req.onsuccess=()=>ok(req.result)
  req.onerror=()=>no(req.error)
 })
}
function idb(mode,run){
 return openDb().then(db=>new Promise((ok,no)=>{
  const tx=db.transaction(STORE,mode),store=tx.objectStore(STORE)
  const req=run(store)
  req.onsuccess=()=>ok(req.result)
  req.onerror=()=>no(req.error)
  tx.oncomplete=()=>db.close()
 }))
}
export function photoSize(image){
 return {width:image?.naturalWidth||image?.width||0,height:image?.naturalHeight||image?.height||0}
}
export function coverPhoto(image,w,h,biasY=-.12){
 const {width:iw,height:ih}=photoSize(image)
 const scale=Math.max(w/Math.max(1,iw),h/Math.max(1,ih))
 const dw=iw*scale,dh=ih*scale
 const maxY=Math.max(0,(dh-h)/2)
 return {dx:(w-dw)/2,dy:(h-dh)/2+Math.max(-1,Math.min(1,biasY))*maxY,dw,dh}
}
export async function readPersonalPhoto(file){
 if(!file||!TYPES.has(file.type))throw Error('Choose a PNG, JPEG, WebP or AVIF photo.')
 if(file.size>MAX_BYTES)throw Error('Choose a photo smaller than 12 MB.')
 const bitmap=window.createImageBitmap?await createImageBitmap(file,{imageOrientation:'from-image'}).catch(()=>null):null
 const image=bitmap||await loadFile(file)
 const {width,height}=photoSize(image)
 if(width<32||height<32)throw Error('That photo is too small to use on a card.')
 const scale=Math.min(1,1600/Math.max(width,height))
 const canvas=document.createElement('canvas')
 canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#0b090f';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(image,0,0,canvas.width,canvas.height)
 if(bitmap?.close)bitmap.close()
 const blob=await new Promise(ok=>canvas.toBlob(ok,'image/jpeg',.92))
 if(!blob)throw Error('Unable to read this photo.')
 return blob
}
function loadFile(file){
 return new Promise((ok,no)=>{
  const url=URL.createObjectURL(file),image=new Image()
  image.onload=()=>{URL.revokeObjectURL(url);ok(image)}
  image.onerror=()=>{URL.revokeObjectURL(url);no(Error('Photo could not be read'))}
  image.src=url
 })
}
export async function savePersonalPhoto(blob){
 await idb('readwrite',store=>store.put(blob,KEY))
}
export async function loadPersonalPhoto(){
 try{
  const blob=await idb('readonly',store=>store.get(KEY))
  if(!blob)return null
  const url=URL.createObjectURL(blob),image=new Image()
  image.src=url
  await image.decode()
  image.dataset.objectUrl=url
  return image
 }catch{return null}
}
export async function clearPersonalPhoto(){
 try{await idb('readwrite',store=>store.delete(KEY))}catch{}
}
export async function faceBias(image){
 if(!window.FaceDetector)return -.12
 try{
  const faces=await new FaceDetector({fastMode:true,maxDetectedFaces:1}).detect(image)
  const box=faces[0]?.boundingBox
  if(!box)return -.12
  const {height}=photoSize(image)
  const center=(box.y+box.height/2)/Math.max(1,height)
  return Math.max(-.42,Math.min(.18,(center-.42)*1.4))
 }catch{return -.12}
}
export function drawPersonalPhoto(c,image,t,reverse,zoom,biasY=-.12){
 if(!photoSize(image).width)return
 const box=coverPhoto(image,720,780,biasY)
 c.save()
 c.globalAlpha=reverse?.26:1
 const z=zoom||1
 c.translate(360,365);c.scale(1+(z-1)*.65,1+(z-1)*.65);c.translate(-360,-365)
 c.drawImage(image,box.dx,box.dy,box.dw,box.dh)
 const fade=c.createLinearGradient(0,500,0,780)
 fade.addColorStop(0,'#0b090f00');fade.addColorStop(1,'#0b090f')
 c.fillStyle=fade;c.fillRect(0,500,720,280)
 c.restore()
}
