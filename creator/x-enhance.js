import {readDraft} from './draft-cache.js'
import {drawEmptyPreview,drawProfilePicture,drawProfileBanner,drawProfilePreview} from './x-profile-kit.js'

const $=s=>document.querySelector(s)
const profileCanvas=document.createElement('canvas')
const bannerCanvas=document.createElement('canvas')
const enhancedCanvas=document.createElement('canvas')
const looks=['Studio','Clean','Cinematic']
let sourceImage=null,lookIndex=0,focusX=.5,focusY=.36,bound=false

export function cleanEnhanceHandle(value){
 const raw=String(value||'').trim()
 const fromUrl=raw.match(/(?:x|twitter)\.com\/@?([A-Za-z0-9_]{1,15})/i)
 const handle=(fromUrl?fromUrl[1]:raw.replace(/^@/,'')).replace(/[^A-Za-z0-9_]/g,'').slice(0,15)
 return /^[A-Za-z0-9_]{1,15}$/.test(handle)?handle:''
}
function currentHandle(){return cleanEnhanceHandle($('#enhanceHandle')?.value)}
function draftHandle(){
 return readDraft()?.accounts.find(account=>account.n==='X')?.id||''
}
function download(file,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function loadImage(src){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>reject(Error('Photo could not be read'))
  image.src=src
 })
}
async function detectFace(image){
 if(!window.FaceDetector)return null
 try{
  const faces=await new FaceDetector({fastMode:true,maxDetectedFaces:1}).detect(image)
  return faces[0]?.boundingBox||null
 }catch{return null}
}
function cropBox(image,face){
 const width=image.naturalWidth,height=image.naturalHeight
 if(face){
  const size=Math.min(width,height,Math.max(face.width,face.height)*2.2)
  const cx=face.x+face.width/2,cy=face.y+face.height*.42
  return {sx:Math.max(0,Math.min(width-size,cx-size/2)),sy:Math.max(0,Math.min(height-size,cy-size/2)),size}
 }
 const size=Math.min(width,height)
 return {sx:(width-size)/2,sy:Math.max(0,(height-size)*0.08),size}
}
function measure(ctx,size){
 const data=ctx.getImageData(0,0,size,size).data
 let sum=0
 for(let i=0;i<data.length;i+=16)sum+=data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722
 return sum/(data.length/16)
}
function gradeFilter(look,mean){
 const lift=mean<92?1.12:mean>188?.94:1.04
 if(look==='Clean')return `brightness(${lift*1.06}) contrast(1.05) saturate(.96)`
 if(look==='Cinematic')return `brightness(${lift*.98}) contrast(1.16) saturate(1.12)`
 return `brightness(${lift}) contrast(1.08) saturate(1.04)`
}
export async function enhancePhoto(image,look='Studio'){
 const face=await detectFace(image)
 const crop=cropBox(image,face)
 focusX=face?.x!=null?.5:.5
 focusY=face?.y!=null?.32:.22
 enhancedCanvas.width=800;enhancedCanvas.height=800
 const c=enhancedCanvas.getContext('2d')
 c.drawImage(image,crop.sx,crop.sy,crop.size,crop.size,0,0,800,800)
 const mean=measure(c,800)
 c.filter=gradeFilter(look,mean)
 c.drawImage(enhancedCanvas,0,0)
 c.filter='none'
 if(look==='Cinematic'){
  const wash=c.createLinearGradient(0,0,800,800)
  wash.addColorStop(0,'#3a241433');wash.addColorStop(1,'#10182833')
  c.fillStyle=wash;c.fillRect(0,0,800,800)
 }
 return {photo:enhancedCanvas,face:!!face,look}
}
function setLooks(){
 for(const button of document.querySelectorAll('[data-enhance-look]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceLook===looks[lookIndex]))
}
function renderEmpty(){
 drawEmptyPreview($('#enhancePreview'))
 $('#downloadProfile').disabled=true
 $('#downloadBanner').disabled=true
 $('#remixEnhance').disabled=true
 $('#enhanceStatus').textContent='Upload a photo to enhance your profile picture and create a matching banner.'
}
async function renderEnhanceKit(){
 if(!sourceImage){renderEmpty();return}
 $('#enhanceStatus').textContent='Enhancing your photo and building the banner…'
 const result=await enhancePhoto(sourceImage,looks[lookIndex])
 const handle=currentHandle()
 const kit={photo:result.photo,focusX,focusY,handle,subtitle:result.look+' enhancement · ready for X'}
 drawProfilePicture(profileCanvas,kit)
 drawProfileBanner(bannerCanvas,kit)
 drawProfilePreview($('#enhancePreview'),profileCanvas,bannerCanvas)
 $('#downloadProfile').disabled=false
 $('#downloadBanner').disabled=false
 $('#remixEnhance').disabled=false
 setLooks()
 const faceNote=result.face?'Face-aware crop applied.':'Centered crop applied.'
 $('#enhanceStatus').textContent=(handle?'Ready for @'+handle+'. ':'Add your X handle to put it on the banner. ')+faceNote+' The banner keeps your name and photo in the visible area.'
}
async function usePhoto(file){
 if(!file||!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>12e6)throw Error('Use a PNG, JPEG, WebP or AVIF photo under 12 MB.')
 const url=URL.createObjectURL(file)
 try{
  sourceImage=await loadImage(url)
  lookIndex=0
  await renderEnhanceKit()
 }finally{URL.revokeObjectURL(url)}
}
function bindEnhanceKit(){
 if(bound)return
 bound=true
 const dialog=$('#enhanceDialog')
 dialog.querySelector('.dismiss').onclick=()=>dialog.close()
 $('#enhancePhoto').onchange=async()=>{
  try{await usePhoto($('#enhancePhoto').files[0])}
  catch(error){$('#enhanceStatus').textContent=error.message||'Could not read that photo. Please try another image.'}
 }
 $('#enhanceUpload').onclick=()=>$('#enhancePhoto').click()
 for(const button of document.querySelectorAll('[data-enhance-look]')){
  button.onclick=async()=>{
   lookIndex=Math.max(0,looks.indexOf(button.dataset.enhanceLook))
   try{await renderEnhanceKit()}catch{$('#enhanceStatus').textContent='Could not apply that edit. Please retry.'}
  }
 }
 $('#remixEnhance').onclick=async()=>{
  lookIndex=(lookIndex+1)%looks.length
  try{await renderEnhanceKit()}catch{$('#enhanceStatus').textContent='Could not remix the profile kit. Please retry.'}
 }
 $('#enhanceHandle').oninput=()=>{renderEnhanceKit().catch(()=>{$('#enhanceStatus').textContent='Could not update the profile kit. Please retry.'})}
 $('#downloadProfile').onclick=()=>profileCanvas.toBlob(file=>{if(file)download(file,'Socialworth-'+(currentHandle()||'x')+'-profile.png')})
 $('#downloadBanner').onclick=()=>bannerCanvas.toBlob(file=>{if(file)download(file,'Socialworth-'+(currentHandle()||'x')+'-banner.png')})
}
export async function openEnhanceKit(){
 bindEnhanceKit()
 if(!$('#enhanceHandle').value)$('#enhanceHandle').value=draftHandle()
 $('#enhanceDialog').showModal()
 if(sourceImage)await renderEnhanceKit()
 else renderEmpty()
}
