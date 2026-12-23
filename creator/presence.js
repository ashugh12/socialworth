// A random browser identifier is used only for visitor counts.
export function startPresence(){
 let sending=false
 async function pulse(){
  if(document.hidden||sending)return
  try{
   let browser=localStorage.getItem('sw-visitor')
   if(!browser){browser=crypto.randomUUID().replaceAll('-','');localStorage.setItem('sw-visitor',browser)}
   sending=true
   const post=path=>fetch(path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({browser})})
   if(localStorage.getItem('sw-visitor-registered')!==browser){
    const response=await post('/api/pulse')
    if(response.ok)localStorage.setItem('sw-visitor-registered',browser)
   }
   await post('/api/presence')
  }catch{}finally{sending=false}
 }
 pulse()
 const timer=setInterval(pulse,45000)
 document.addEventListener('visibilitychange',pulse)
 return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',pulse)}
}
