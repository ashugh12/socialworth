import {readDraft} from './draft-cache.js'
import {BANNER_HEIGHT,BANNER_WIDTH,PROFILE_SIZE,coverRect,drawEmptyPreview,drawProfileBanner,drawProfilePicture,drawProfilePreview,imageSize,orientPhoto} from './x-profile-kit.js'

const $=s=>document.querySelector(s)
const profileCanvas=document.createElement('canvas')
const bannerCanvas=document.createElement('canvas')
const workCanvas=document.createElement('canvas')
const bannerWorkCanvas=document.createElement('canvas')
const looks={
 Studio:{brightness:4,contrast:10,saturation:6,warmth:4,sharpness:28,vignette:28},
 Clean:{brightness:10,contrast:6,saturation:-4,warmth:-6,sharpness:18,vignette:12},
 Cinematic:{brightness:-2,contrast:18,saturation:12,warmth:10,sharpness:34,vignette:46}
}
const defaults=()=>({
 look:'Studio',auto:true,brightness:4,contrast:10,saturation:6,warmth:4,sharpness:28,vignette:28,
 rotate:0,flip:1,tab:'picture',layout:'photo-right',overlay:42,textColor:'light',
 name:'',role:'',services:'',fun:'',bannerSource:'profile',
 profile:{zoom:1.08,panX:0,panY:-.12},
 banner:{zoom:1.02,panX:.08,panY:-.22}
})
let sourceImage=null,bannerImage=null,state=defaults(),bound=false,drag=null,faceBox=null,gradeToken=0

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
function clamp(value,min,max){return Math.max(min,Math.min(max,Number(value)||0))}
function loadImage(src){
 return new Promise((resolve,reject)=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>reject(Error('Photo could not be read'))
  image.src=src
 })
}
async function readPhoto(file){
 if(window.createImageBitmap){
  try{return await createImageBitmap(file,{imageOrientation:'from-image'})}catch{}
 }
 const url=URL.createObjectURL(file)
 try{return await loadImage(url)}
 finally{URL.revokeObjectURL(url)}
}
async function detectFace(image){
 if(!window.FaceDetector)return null
 try{
  const faces=await new FaceDetector({fastMode:true,maxDetectedFaces:1}).detect(image)
  return faces[0]?.boundingBox||null
 }catch{return null}
}
function percentileBounds(data){
 const hist=new Uint32Array(256)
 for(let i=0;i<data.length;i+=16){
  hist[Math.round(data[i]*.2126+data[i+1]*.7152+data[i+2]*.0722)]++
 }
 const total=data.length/16
 let seen=0,lo=0,hi=255
 for(let i=0;i<256;i++){seen+=hist[i];if(seen>=total*.02){lo=i;break}}
 seen=0
 for(let i=255;i>=0;i--){seen+=hist[i];if(seen>=total*.02){hi=i;break}}
 if(hi-lo<24){lo=Math.max(0,lo-12);hi=Math.min(255,hi+12)}
 return {lo,hi}
}
function applyAutoLevels(imageData){
 const {lo,hi}=percentileBounds(imageData.data)
 const span=Math.max(1,hi-lo)
 const data=imageData.data
 for(let i=0;i<data.length;i+=4){
  data[i]=clamp((data[i]-lo)*255/span,0,255)
  data[i+1]=clamp((data[i+1]-lo)*255/span,0,255)
  data[i+2]=clamp((data[i+2]-lo)*255/span,0,255)
 }
}
function applyAdjustments(imageData,edit){
 const data=imageData.data
 const brightness=edit.brightness*2.2
 const contrast=1+edit.contrast/70
 const saturation=1+edit.saturation/70
 const warmth=edit.warmth*1.4
 for(let i=0;i<data.length;i+=4){
  let r=data[i],g=data[i+1],b=data[i+2]
  r=(r-128)*contrast+128+brightness+warmth
  g=(g-128)*contrast+128+brightness
  b=(b-128)*contrast+128+brightness-warmth
  const gray=r*.2126+g*.7152+b*.0722
  data[i]=clamp(gray+(r-gray)*saturation,0,255)
  data[i+1]=clamp(gray+(g-gray)*saturation,0,255)
  data[i+2]=clamp(gray+(b-gray)*saturation,0,255)
 }
}
function applySharpen(imageData,amount){
 if(amount<=0)return
 const {width,height,data}=imageData
 const src=new Uint8ClampedArray(data)
 const a=amount/140
 for(let y=1;y<height-1;y++){
  for(let x=1;x<width-1;x++){
   const i=(y*width+x)*4
   for(let c=0;c<3;c++){
    const center=src[i+c]
    const blur=(src[i-4+c]+src[i+4+c]+src[i-width*4+c]+src[i+width*4+c])/4
    data[i+c]=clamp(center+(center-blur)*a*4,0,255)
   }
  }
 }
}
function scaledSize(image){
 const {width,height}=imageSize(image)
 const scale=Math.min(1,1600/Math.max(width,height,1))
 return {width:Math.max(1,Math.round(width*scale)),height:Math.max(1,Math.round(height*scale))}
}
function gradeInto(image,canvas,rotate=0,flip=1){
 const oriented=orientPhoto(image,rotate,flip)
 const size=scaledSize(oriented)
 canvas.width=size.width;canvas.height=size.height
 const c=canvas.getContext('2d',{willReadFrequently:true})
 c.drawImage(oriented,0,0,size.width,size.height)
 const imageData=c.getImageData(0,0,size.width,size.height)
 if(state.auto)applyAutoLevels(imageData)
 applyAdjustments(imageData,state)
 applySharpen(imageData,state.sharpness)
 c.putImageData(imageData,0,0)
 return canvas
}
function gradePhoto(){
 gradeInto(sourceImage,workCanvas,state.rotate,state.flip)
 if(bannerImage)gradeInto(bannerImage,bannerWorkCanvas)
 return workCanvas
}
function bannerPhoto(){
 return bannerImage?bannerWorkCanvas:workCanvas
}
function kitFromState(){
 return {
  photo:workCanvas,
  bannerPhoto:bannerPhoto(),
  profile:state.profile,
  banner:state.banner,
  vignette:state.vignette/100,
  layout:state.layout,
  overlay:state.overlay/100,
  textColor:state.textColor,
  handle:currentHandle(),
  name:state.name,
  role:state.role,
  services:state.services,
  fun:state.fun
 }
}
function syncControls(){
 const editor=$('#enhanceEditor')
 if(editor)editor.hidden=!sourceImage
 const drop=$('#enhanceDrop')
 if(drop)drop.hidden=!!sourceImage
 for(const button of document.querySelectorAll('[data-enhance-look]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceLook===state.look))
 for(const button of document.querySelectorAll('[data-enhance-tab]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceTab===state.tab))
 for(const button of document.querySelectorAll('[data-enhance-layout]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceLayout===state.layout))
 for(const button of document.querySelectorAll('[data-enhance-text]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceText===state.textColor))
 for(const button of document.querySelectorAll('[data-enhance-banner-source]'))button.setAttribute('aria-pressed',String(button.dataset.enhanceBannerSource===(bannerImage?'custom':'profile')))
 $('#enhancePicturePanel').hidden=state.tab!=='picture'
 $('#enhanceBannerPanel').hidden=state.tab!=='banner'
 const bannerPhotoControls=$('#enhanceBannerPhotoControls')
 if(bannerPhotoControls)bannerPhotoControls.hidden=state.layout==='text'
 const set=(id,value)=>{const el=$(id);if(el&&el.value!==String(value))el.value=value}
 set('#enhanceZoom',Math.round(state.profile.zoom*100))
 set('#enhanceBannerZoom',Math.round(state.banner.zoom*100))
 set('#enhanceBrightness',state.brightness)
 set('#enhanceContrast',state.contrast)
 set('#enhanceSaturation',state.saturation)
 set('#enhanceWarmth',state.warmth)
 set('#enhanceSharpness',state.sharpness)
 set('#enhanceVignette',state.vignette)
 set('#enhanceOverlay',state.overlay)
 set('#enhanceName',state.name)
 set('#enhanceRole',state.role)
 set('#enhanceServices',state.services)
 set('#enhanceFun',state.fun)
 $('#enhanceAuto').setAttribute('aria-pressed',String(state.auto))
 $('#enhancePreview').style.cursor=sourceImage?'grab':'default'
}
function renderEmpty(){
 drawEmptyPreview($('#enhancePreview'))
 $('#downloadProfile').disabled=true
 $('#downloadBanner').disabled=true
 syncControls()
 $('#enhanceStatus').textContent='Upload a profile photo. The banner can use a different picture, plus what you do, services, or a fun line.'
}
function paint(){
 if(!sourceImage){renderEmpty();return}
 const kit=kitFromState()
 drawProfilePicture(profileCanvas,kit)
 drawProfileBanner(bannerCanvas,kit)
 drawProfilePreview($('#enhancePreview'),profileCanvas,bannerCanvas)
 $('#downloadProfile').disabled=false
 $('#downloadBanner').disabled=false
 syncControls()
 const handle=currentHandle()
 const photoNote=bannerImage?'Banner uses a different photo.':'Banner is using the profile photo. Upload another if you want a different banner picture.'
 $('#enhanceStatus').textContent=(handle?'Ready for @'+handle+'. ':'Add your X handle to put it on the banner. ')+photoNote+' Banner text stays clear of the X avatar.'
}
function renderEnhanceKit(){
 if(!sourceImage){renderEmpty();return}
 const token=++gradeToken
 $('#enhanceStatus').textContent='Enhancing your photo…'
 gradePhoto()
 if(token!==gradeToken)return
 paint()
}
function frameFromFace(face,image){
 if(!face)return
 const {width,height}=imageSize(image)
 const cx=(face.x+face.width/2)/width
 const cy=(face.y+face.height*.42)/height
 state.profile.zoom=clamp(Math.max(width,height)/Math.max(face.width,face.height)/2.15,1.05,1.8)
 state.profile.panX=clamp((.5-cx)*2.2,-1,1)
 state.profile.panY=clamp((.42-cy)*2.2,-1,1)
 state.banner.zoom=clamp(state.profile.zoom+.04,1.08,1.7)
 state.banner.panX=clamp(state.profile.panX+.12,-1,1)
 state.banner.panY=state.profile.panY
}
function applyLook(name){
 const look=looks[name]||looks.Studio
 state.look=name in looks?name:'Studio'
 Object.assign(state,look)
}
function validPhoto(file){
 if(!file||!/^image\/(png|jpeg|webp|avif)$/.test(file.type)||file.size>12e6)throw Error('Use a PNG, JPEG, WebP or AVIF photo under 12 MB.')
}
async function usePhoto(file){
 validPhoto(file)
 const keep={name:state.name,role:state.role,services:state.services,fun:state.fun,layout:state.layout,textColor:state.textColor,overlay:state.overlay,banner:state.banner,tab:state.tab}
 sourceImage=await readPhoto(file)
 state=defaults()
 Object.assign(state,keep)
 applyLook('Studio')
 faceBox=await detectFace(sourceImage)
 frameFromFace(faceBox,sourceImage)
 if(bannerImage){
  state.banner.zoom=1.02
  state.banner.panX=0
  state.banner.panY=0
 }
 renderEnhanceKit()
}
async function useBannerPhoto(file){
 validPhoto(file)
 bannerImage=await readPhoto(file)
 state.bannerSource='custom'
 state.banner={zoom:1.04,panX:0,panY:0}
 state.tab='banner'
 renderEnhanceKit()
}
function useProfilePhotoForBanner(){
 bannerImage=null
 state.bannerSource='profile'
 state.banner={zoom:1.02,panX:.08,panY:-.22}
 paint()
}
function nudgePan(target,dx,dy){
 const crop=target==='banner'?state.banner:state.profile
 const bannerWidth=state.layout==='split'?640:state.layout==='full'?BANNER_WIDTH:560
 const box=target==='banner'
  ?coverRect(bannerPhoto(),bannerWidth,BANNER_HEIGHT,crop.zoom,crop.panX,crop.panY)
  :coverRect(workCanvas,PROFILE_SIZE,PROFILE_SIZE,crop.zoom,crop.panX,crop.panY)
 const scale=target==='picture'?PROFILE_SIZE/216:1
 if(box.maxX)crop.panX=clamp(crop.panX-(dx*scale)/box.maxX,-1,1)
 if(box.maxY)crop.panY=clamp(crop.panY-(dy*scale)/box.maxY,-1,1)
}
function bindSlider(id,apply){
 const el=$(id)
 el.oninput=()=>{apply(Number(el.value));paint()}
}
function bindEnhanceKit(){
 if(bound)return
 bound=true
 const root=$('#enhanceApp')||$('#enhanceDialog')||document
 const preview=$('#enhancePreview')
 const dismiss=root.querySelector?.('.dismiss')
 if(dismiss)dismiss.onclick=()=>$('#enhanceDialog')?.close()
 $('#enhancePhoto').onchange=async()=>{
  try{await usePhoto($('#enhancePhoto').files[0])}
  catch(error){$('#enhanceStatus').textContent=error.message||'Could not read that photo. Please try another image.'}
  $('#enhancePhoto').value=''
 }
 $('#enhanceUpload').onclick=()=>$('#enhancePhoto').click()
 $('#enhanceReplace').onclick=()=>$('#enhancePhoto').click()
 $('#enhanceBannerUpload').onclick=()=>$('#enhanceBannerPhoto').click()
 $('#enhanceBannerPhoto').onchange=async()=>{
  try{await useBannerPhoto($('#enhanceBannerPhoto').files[0])}
  catch(error){$('#enhanceStatus').textContent=error.message||'Could not read that banner photo. Please try another image.'}
  $('#enhanceBannerPhoto').value=''
 }
 for(const button of document.querySelectorAll('[data-enhance-banner-source]')){
  button.onclick=()=>{
   if(button.dataset.enhanceBannerSource==='custom')$('#enhanceBannerPhoto').click()
   else useProfilePhotoForBanner()
  }
 }
 const drop=$('#enhanceDrop')
 drop.onclick=()=>$('#enhancePhoto').click()
 for(const eventName of ['dragenter','dragover'])drop.addEventListener(eventName,event=>{event.preventDefault();drop.classList.add('isOver')})
 drop.addEventListener('dragleave',()=>drop.classList.remove('isOver'))
 drop.addEventListener('drop',async event=>{
  event.preventDefault();drop.classList.remove('isOver')
  try{await usePhoto(event.dataTransfer.files[0])}
  catch(error){$('#enhanceStatus').textContent=error.message||'Could not read that photo. Please try another image.'}
 })
 root.addEventListener('dragover',event=>event.preventDefault())
 root.addEventListener('drop',async event=>{
  if(!event.dataTransfer?.files?.[0])return
  event.preventDefault()
  try{
   if(sourceImage&&state.tab==='banner')await useBannerPhoto(event.dataTransfer.files[0])
   else await usePhoto(event.dataTransfer.files[0])
  }catch(error){$('#enhanceStatus').textContent=error.message||'Could not read that photo. Please try another image.'}
 })
 for(const button of document.querySelectorAll('[data-enhance-look]')){
  button.onclick=()=>{applyLook(button.dataset.enhanceLook);renderEnhanceKit()}
 }
 for(const button of document.querySelectorAll('[data-enhance-tab]')){
  button.onclick=()=>{state.tab=button.dataset.enhanceTab;paint()}
 }
 for(const button of document.querySelectorAll('[data-enhance-layout]')){
  button.onclick=()=>{state.layout=button.dataset.enhanceLayout;paint()}
 }
 for(const button of document.querySelectorAll('[data-enhance-text]')){
  button.onclick=()=>{state.textColor=button.dataset.enhanceText;paint()}
 }
 $('#enhanceAuto').onclick=()=>{state.auto=!state.auto;renderEnhanceKit()}
 $('#enhanceRotate').onclick=()=>{state.rotate=(state.rotate+90)%360;renderEnhanceKit()}
 $('#enhanceFlip').onclick=()=>{state.flip=state.flip<0?1:-1;renderEnhanceKit()}
 $('#enhanceReset').onclick=()=>{
  const tab=state.tab,name=state.name,role=state.role,services=state.services,fun=state.fun,layout=state.layout
  state=defaults();state.tab=tab;state.name=name;state.role=role;state.services=services;state.fun=fun;state.layout=layout
  applyLook('Studio');frameFromFace(faceBox,sourceImage);renderEnhanceKit()
 }
 bindSlider('#enhanceZoom',value=>{state.profile.zoom=clamp(value,100,220)/100})
 bindSlider('#enhanceBannerZoom',value=>{state.banner.zoom=clamp(value,100,220)/100})
 bindSlider('#enhanceBrightness',value=>{state.brightness=clamp(value,-40,40);gradePhoto()})
 bindSlider('#enhanceContrast',value=>{state.contrast=clamp(value,-40,40);gradePhoto()})
 bindSlider('#enhanceSaturation',value=>{state.saturation=clamp(value,-40,40);gradePhoto()})
 bindSlider('#enhanceWarmth',value=>{state.warmth=clamp(value,-40,40);gradePhoto()})
 bindSlider('#enhanceSharpness',value=>{state.sharpness=clamp(value,0,100);gradePhoto()})
 bindSlider('#enhanceVignette',value=>{state.vignette=clamp(value,0,100)})
 bindSlider('#enhanceOverlay',value=>{state.overlay=clamp(value,0,85)})
 $('#enhanceName').oninput=()=>{state.name=$('#enhanceName').value.slice(0,40);paint()}
 $('#enhanceRole').oninput=()=>{state.role=$('#enhanceRole').value.slice(0,48);paint()}
 $('#enhanceServices').oninput=()=>{state.services=$('#enhanceServices').value.slice(0,80);paint()}
 $('#enhanceFun').oninput=()=>{state.fun=$('#enhanceFun').value.slice(0,72);paint()}
 $('#enhanceHandle').oninput=()=>{if(sourceImage)paint();else renderEmpty()}
 preview.addEventListener('pointerdown',event=>{
  if(!sourceImage)return
  preview.setPointerCapture(event.pointerId)
  preview.style.cursor='grabbing'
  drag={x:event.clientX,y:event.clientY,target:state.tab==='banner'&&state.layout==='text'?'picture':state.tab}
 })
 preview.addEventListener('pointermove',event=>{
  if(!drag)return
  const rect=preview.getBoundingClientRect()
  const dx=(event.clientX-drag.x)/rect.width*1500
  const dy=(event.clientY-drag.y)/rect.height*620
  drag.x=event.clientX;drag.y=event.clientY
  nudgePan(drag.target,dx,dy)
  paint()
 })
 const endDrag=()=>{drag=null;preview.style.cursor=sourceImage?'grab':'default'}
 preview.addEventListener('pointerup',endDrag)
 preview.addEventListener('pointercancel',endDrag)
 $('#downloadProfile').onclick=()=>profileCanvas.toBlob(file=>{if(file)download(file,'Socialworth-'+(currentHandle()||'x')+'-profile.png')})
 $('#downloadBanner').onclick=()=>bannerCanvas.toBlob(file=>{if(file)download(file,'Socialworth-'+(currentHandle()||'x')+'-banner.png')})
}
export function startEnhancePage(){
 bindEnhanceKit()
 const handle=cleanEnhanceHandle(new URLSearchParams(location.search).get('handle'))||draftHandle()
 if(handle&&!$('#enhanceHandle').value)$('#enhanceHandle').value=handle
 if(sourceImage)paint()
 else renderEmpty()
}
export async function openEnhanceKit(){
 if(!$('#enhanceDialog')){
  location.href='/enhance'
  return
 }
 bindEnhanceKit()
 if(!$('#enhanceHandle').value)$('#enhanceHandle').value=draftHandle()
 $('#enhanceDialog').showModal()
 if(sourceImage)paint()
 else renderEmpty()
}
