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
