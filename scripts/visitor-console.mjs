import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {put,list} from '@vercel/blob'

const ttl=30*24*60*60
const cookieName='sw_owner'
const digest=value=>createHash('sha256').update(value).digest()
const equal=(a,b)=>timingSafeEqual(digest(a),digest(b))
export const makeAccessKey=secret=>createHmac('sha256',secret).update('socialworth-private-access-v1').digest('base64url')
const sign=value=>createHmac('sha256',process.env.VISITOR_CONSOLE_SECRET).update('socialworth-console:'+value).digest('base64url')
export function sessionToken(now=Date.now()){
 const value=Math.floor(now/1000+ttl)+'.'+randomBytes(16).toString('hex')
 return value+'.'+sign(value)
}
export function validSession(token,now=Date.now()){
 if(!process.env.VISITOR_CONSOLE_SECRET||typeof token!=='string')return false
 const parts=token.split('.')
 if(parts.length!==3||!/^\d{10}$/.test(parts[0])||! /^[a-f0-9]{32}$/.test(parts[1]))return false
 const exp=Number(parts[0]),seconds=Math.floor(now/1000)
 return exp>seconds&&exp<=seconds+ttl&&equal(parts[2],sign(parts[0]+'.'+parts[1]))
}
function authenticated(req){
 const token=(req.headers.cookie||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName+'='))?.slice(cookieName.length+1)
 return validSession(token)
}
function headers(res){
 res.setHeader('Cache-Control','private,no-store')
 res.setHeader('X-Robots-Tag','noindex, nofollow')
 res.setHeader('X-Frame-Options','DENY')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
}
const cookie=(value,age)=>cookieName+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age
const json=(res,status,data)=>{res.statusCode=status;res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
const redirect=res=>{res.statusCode=303;res.setHeader('Location','/my-analytics');res.end()}
async function body(req){
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>1024)throw Error('Too large')}
 return raw
}
const base=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>My analytics · Socialworth</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#09090c;color:#f7f6fa;font:16px system-ui;text-align:center}main{width:min(900px,95vw);padding:30px}header{font-weight:700;color:#c6b2ff;letter-spacing:.08em}h1{font-size:clamp(24px,4vw,48px);font-weight:500;letter-spacing:-.04em}strong{display:block;font-size:clamp(70px,21vw,250px);letter-spacing:-.08em;line-height:1.2;font-variant-numeric:tabular-nums}p,small{color:#bdbac7}input,button{font:inherit;border:1px solid #45434e;border-radius:12px;padding:12px 18px;background:#19191f;color:white}button{cursor:pointer}form{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}footer{margin-top:24px}.eyebrow{color:#b9a1ff;font-size:12px;letter-spacing:.12em;text-transform:uppercase}#trend{margin:28px auto 0;max-width:580px;text-align:left}#trend h2{font-size:16px;font-weight:600;color:#c8c1d5}.bars{display:flex;align-items:end;gap:10px;height:120px}.day{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:end;gap:5px;height:100%;min-width:0}.bar{width:100%;max-width:54px;background:linear-gradient(#c5aaff,#6748b4);border-radius:7px 7px 2px 2px;min-height:2px}.day small{font-size:12px}.day span{font-size:13px;color:#e2d8ff}footer{display:flex;justify-content:center;align-items:center;gap:10px}</style><main><header>SOCIALWORTH</header>`
const login=()=>base+`<p class="eyebrow">Personal workspace</p><h1>My analytics</h1><p id="accessStatus">Open your private access link to sign in.</p></main>
<script>
(async()=>{
 const params=new URLSearchParams(location.hash.slice(1)),access=params.get('access')
 if(!access)return
 history.replaceState(null,'','/my-analytics')
 const status=document.querySelector('#accessStatus');status.textContent='Opening your workspace…'
 try{
  const response=await fetch('/api/visitor-access',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({access})})
  if(!response.ok)throw Error()
  location.replace('/my-analytics')
 }catch{status.textContent='This access link is invalid or expired. Open your current private link.'}
})()
</script></html>`
const dashboard=base+`<p class="eyebrow">Personal workspace</p><h1>Unique visitors</h1><strong id="total">—</strong><p id="today">Loading…</p><small id="updated">Distinct browsers</small><section id="trend" aria-label="New browsers over seven days"><h2>Last 7 days</h2><div class="bars" id="bars"></div></section><footer><button id="full">Full screen</button> <form style="display:inline" method="post" action="/api/visitor-logout"><button>Sign out</button></form></footer></main>
<script>
async function refresh(){try{const r=await fetch('/api/visitor-stats',{cache:'no-store'});if(r.status===401){location.href='/my-analytics';return}if(!r.ok)throw Error();const d=await r.json();document.querySelector('#total').textContent=d.total.toLocaleString();document.querySelector('#today').textContent=d.today.toLocaleString()+' new today';document.querySelector('#updated').textContent='Distinct browsers · UTC · Updated '+new Date().toLocaleTimeString();const bars=document.querySelector('#bars'),peak=Math.max(1,...d.daily.map(x=>x.count));bars.replaceChildren(...d.daily.map(x=>{const day=document.createElement('div'),value=document.createElement('span'),bar=document.createElement('div'),label=document.createElement('small');day.className='day';bar.className='bar';bar.style.height=Math.max(2,72*x.count/peak)+'px';value.textContent=x.count;label.textContent=x.date.slice(5);day.title=x.date+': '+x.count+' new browsers';day.append(value,bar,label);return day}))}catch{document.querySelector('#today').textContent='Unable to refresh. Retrying…'}}
document.querySelector('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
refresh();setInterval(refresh,60000)
</script></html>`
let cached=null
let liveCache=null
export function presenceBuckets(now=Date.now()){
 const minute=Math.floor(now/60000)
 return [minute,minute-1].map(n=>'presence/'+n+'/')
}
export function countPresence(pages){
 const ids=new Set()
 for(const page of pages)for(const item of page.blobs||[]){
  const match=item.pathname.match(/^presence\/\d+\/([a-f0-9]{64})\.json$/)
  if(match)ids.add(match[1])
 }
 return ids.size
}
async function liveVisitors(){
 if(liveCache&&Date.now()-liveCache.at<10000)return liveCache.count
 const pages=[]
 for(const prefix of presenceBuckets()){
  let cursor
  do{
   const page=await list({prefix,limit:1000,...(cursor?{cursor}:{})});pages.push(page)
   cursor=page.hasMore?page.cursor:undefined
   if(page.hasMore&&!cursor)throw Error('Missing cursor')
  }while(cursor)
 }
 const count=countPresence(pages);liveCache={at:Date.now(),count};return count
}
export async function visitorStats(){
 if(cached&&Date.now()-cached.at<60000)return cached.data
 const start=new Date();start.setUTCHours(0,0,0,0)
 const daily=Array.from({length:7},(_,i)=>({date:new Date(+start-(6-i)*86400000).toISOString().slice(0,10),count:0}))
 const byDate=new Map(daily.map(d=>[d.date,d]))
 let total=0,today=0,cursor
 do{
  const page=await list({prefix:'visitors/',limit:1000,...(cursor?{cursor}:{})})
  for(const item of page.blobs){if(!/^visitors\/[a-f0-9]{64}\.json$/.test(item.pathname))continue;total++;const uploaded=new Date(item.uploadedAt);if(uploaded>=start)today++;const day=byDate.get(uploaded.toISOString().slice(0,10));if(day)day.count++}
  cursor=page.hasMore?page.cursor:undefined
  if(page.hasMore&&!cursor)throw Error('Missing cursor')
 }while(cursor)
 const data={total,today,daily};cached={at:Date.now(),data};return data
}
export async function handleVisitors(req,res,path){
 if(path==='/api/live-visitors'){
  if(req.method!=='GET'){json(res,405,{});return true}
  res.setHeader('Cache-Control','public, s-maxage=10, stale-while-revalidate=10')
  json(res,200,{active:await liveVisitors(),window:'2 minutes'});return true
 }
 if(path==='/api/presence'){
  headers(res)
  if(req.method!=='POST'||req.headers.origin!==((/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host)?'http://':'https://')+req.headers.host)||!req.headers['content-type']?.startsWith('application/json')){json(res,403,{});return true}
  let data;try{data=JSON.parse(await body(req))}catch{json(res,400,{});return true}
  if(typeof data.browser!=='string'||! /^[a-f0-9]{32}$/.test(data.browser)){json(res,400,{});return true}
  const key=digest(data.browser).toString('hex')
  try{await put(presenceBuckets()[0]+key+'.json','{}',{access:'private',contentType:'application/json',addRandomSuffix:false,ttlDays:1})}
  catch(error){if(!/already exists|overwrite|pathname.*exists/i.test(error.message||''))throw error}
  json(res,200,{ok:true});return true
 }
 if(!['/api/pulse','/visitor-console','/my-analytics','/api/my-analytics','/api/visitor-console','/api/visitor-access','/api/visitor-logout','/api/visitor-stats'].includes(path))return false
 headers(res)
 const origin=(/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host)?'http://':'https://')+req.headers.host
 const same=()=>req.headers.origin===origin
 if(path==='/api/pulse'){
  if(req.method!=='POST'||!same()||!req.headers['content-type']?.startsWith('application/json')){json(res,403,{});return true}
  let data;try{data=JSON.parse(await body(req))}catch{json(res,400,{});return true}
  if(typeof data.browser!=='string'||! /^[a-f0-9]{32}$/.test(data.browser)){json(res,400,{});return true}
  const key=digest(data.browser).toString('hex')
  try{await put('visitors/'+key+'.json','{}',{access:'private',contentType:'application/json',addRandomSuffix:false,ttlDays:90})}
  catch(error){if(!/already exists|overwrite|pathname.*exists/i.test(error.message||''))throw error}
  cached=null;json(res,200,{ok:true});return true
 }
 if(!process.env.VISITOR_CONSOLE_SECRET){json(res,503,{});return true}
 if(path==='/api/visitor-access'||path==='/api/visitor-logout'){
  if(req.method!=='POST'||!same()){json(res,403,{});return true}
  if(path.endsWith('logout')){res.setHeader('Set-Cookie',cookie('',0));redirect(res);return true}
  if(!req.headers['content-type']?.startsWith('application/json')){json(res,400,{});return true}
  let access;try{access=JSON.parse(await body(req)).access}catch{json(res,400,{});return true}
  if(typeof access!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(access)||!equal(access,makeAccessKey(process.env.VISITOR_CONSOLE_SECRET))){json(res,401,{});return true}
  res.setHeader('Set-Cookie',cookie(sessionToken(),ttl));json(res,200,{ok:true});return true
 }
 if(req.method!=='GET'){json(res,405,{});return true}
 if(path==='/api/visitor-stats'){
  if(!authenticated(req)){json(res,401,{});return true}
  json(res,200,await visitorStats());return true
 }
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end(authenticated(req)?dashboard:login());return true
}
