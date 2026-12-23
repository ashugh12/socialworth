import {startPresence} from './presence.js'
const platforms=[
 ['X','x',true],['GitHub','github',true],['LinkedIn','linkedin',true],['Instagram','instagram',true],
 ['Reddit','reddit',true],['Threads','threads',true],['YouTube','youtube',true],['TikTok','tiktok',true],
 ['GitLab','gitlab',true],['Bluesky','bluesky',true],['Mastodon','mastodon',true],['DEV Community','devdotto',true]
]
const grid=document.querySelector('#platformGrid')
for(const [name,icon,available] of platforms){
 const item=document.createElement(available?'a':'div')
 item.className='platformTile'+(available?' available':' masked')
 if(available)item.href='/?create='+icon
 else item.setAttribute('aria-disabled','true')
 const img=document.createElement('img');img.src='/icons/'+icon+'.svg';img.alt=''
 const text=document.createElement('span'),title=document.createElement('strong'),status=document.createElement('small')
 title.textContent=name;status.textContent=available?'Create card':'Coming soon'
 text.append(title,status);item.append(img,text)
 const arrow=document.createElement('b');arrow.textContent=available?'↗':'·';arrow.setAttribute('aria-hidden','true');item.append(arrow);grid.append(item)
}
const studies=[
 ['Cristiano Ronaldo','ronaldo','Football'],['Lionel Messi','messi','Football'],['Taylor Swift','swift','Music'],
 ['Elon Musk','musk','Technology'],['MrBeast','mrbeast','Creators'],['Virat Kohli','kohli','Cricket']
]
const studyGrid=document.querySelector('#inspirationGrid'),dialog=document.querySelector('#studyDialog'),video=document.querySelector('#studyVideo')
let currentStudy=0
function playStudy(index){
 currentStudy=(index+studies.length)%studies.length
 const [name,slug]=studies[currentStudy]
 document.querySelector('#studyTitle').textContent=name
 const url=new URLSearchParams({create:'x',style:name})
 document.querySelector('#useStudy').href='/?'+url
 video.src='/art/films/'+slug+'.mp4'
 if(!dialog.open)dialog.showModal()
 video.play().catch(()=>{})
}
studies.forEach(([name,slug,category],index)=>{
 const button=document.createElement('button'),image=document.createElement('img'),shade=document.createElement('span'),meta=document.createElement('span'),title=document.createElement('strong'),tag=document.createElement('small'),play=document.createElement('span')
 button.type='button';button.className='studyTile'+(index===0?' featuredStudy':'');button.setAttribute('aria-label','Play '+name+' inspiration film')
 image.className='studyArt';image.src='/art/studies/'+slug+'.jpg';image.alt='';image.loading=index===0?'eager':'lazy';image.decoding='async'
 shade.className='studyShade';shade.setAttribute('aria-hidden','true')
 meta.className='studyMeta';title.textContent=name;tag.textContent=index===0?'Featured · '+category:category;meta.append(tag,title)
 play.className='studyPlay';play.textContent='▶';play.setAttribute('aria-hidden','true')
 button.append(image,shade,meta,play);button.onclick=()=>playStudy(index);studyGrid.append(button)
})
document.querySelector('#closeStudy').onclick=()=>dialog.close()
document.querySelector('#prevStudy').onclick=()=>playStudy(currentStudy-1)
document.querySelector('#nextStudy').onclick=()=>playStudy(currentStudy+1)
dialog.addEventListener('keydown',e=>{
 if(e.target===video)return
 if(e.key==='ArrowLeft'){e.preventDefault();playStudy(currentStudy-1)}
 if(e.key==='ArrowRight'){e.preventDefault();playStudy(currentStudy+1)}
})
dialog.addEventListener('close',()=>{video.pause();video.removeAttribute('src');video.load()})
const heroArt=document.querySelector('.heroArt')
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
 heroArt.addEventListener('pointermove',event=>{
  const r=heroArt.getBoundingClientRect()
  heroArt.style.setProperty('--tilt-y',((event.clientX-r.left)/r.width-.5)*12+'deg')
  heroArt.style.setProperty('--tilt-x',(.5-(event.clientY-r.top)/r.height)*10+'deg')
 })
 heroArt.addEventListener('pointerleave',()=>{
  heroArt.style.setProperty('--tilt-y','0deg');heroArt.style.setProperty('--tilt-x','0deg')
 })
}
const openHomeEnhance=async()=>{
 const mod=await import('./x-enhance.js')
 return mod.openEnhanceKit()
}
document.querySelector('#homeEnhanceX').onclick=openHomeEnhance
document.querySelector('#homeEnhanceNav').onclick=openHomeEnhance
startPresence()
const live=document.querySelector('#liveCount')
async function updateLive(){
 if(document.hidden)return
 try{
  const response=await fetch('/api/live-visitors',{signal:AbortSignal.timeout(10000)})
  if(!response.ok)throw Error()
  const data=await response.json()
  if(!Number.isInteger(data.active)||data.active<0)throw Error()
  live.textContent=data.active.toLocaleString()
  live.parentElement.classList.add('online')
 }catch{live.textContent='—';live.parentElement.classList.remove('online')}
}
updateLive();setInterval(updateLive,20000);document.addEventListener('visibilitychange',updateLive)
