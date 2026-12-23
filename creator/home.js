import {startPresence} from './presence.js'
const platforms=[
 ['X','x',true],['GitHub','github',true],['LinkedIn','linkedin'],['Instagram','instagram'],
 ['Reddit','reddit'],['Threads','threads'],['YouTube','youtube'],['TikTok','tiktok'],
 ['GitLab','gitlab'],['Bluesky','bluesky'],['Mastodon','mastodon'],['DEV Community','devdotto']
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
 ['Cristiano Ronaldo','ronaldo'],['Lionel Messi','messi'],['Taylor Swift','swift'],
 ['Elon Musk','musk'],['MrBeast','mrbeast'],['Virat Kohli','kohli']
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
studies.forEach(([name],index)=>{
 const button=document.createElement('button'),poster=document.createElement('span'),meta=document.createElement('span'),title=document.createElement('strong'),tag=document.createElement('small'),play=document.createElement('b')
 button.type='button';button.className='studyTile';button.setAttribute('aria-label','Play '+name+' inspiration film')
 poster.className='studyPoster';poster.style.backgroundPosition=(index%3)*50+'% '+Math.floor(index/3)*100+'%'
 play.textContent='▶';play.setAttribute('aria-hidden','true');poster.append(play)
 title.textContent=name;tag.textContent='X · Film study';meta.append(title,tag)
 button.append(poster,meta);button.onclick=()=>playStudy(index);studyGrid.append(button)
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
