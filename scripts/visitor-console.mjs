import {createHash,createHmac,randomBytes,timingSafeEqual} from 'node:crypto'
import {put,list} from '@vercel/blob'

const ttl=12*60*60
const cookieName='sw_owner'
const digest=value=>createHash('sha256').update(value).digest()
const equal=(a,b)=>timingSafeEqual(digest(a),digest(b))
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
const redirect=res=>{res.statusCode=303;res.setHeader('Location','/visitor-console');res.end()}
async function body(req){
 let raw=''
 for await(const chunk of req){raw+=chunk;if(raw.length>1024)throw Error('Too large')}
 return raw
}
const base=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Socialworth · Visitors</title>
<style>*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:#09090c;color:#f7f6fa;font:16px system-ui;text-align:center}main{width:min(900px,95vw);padding:30px}header{font-weight:700;color:#c6b2ff;letter-spacing:.08em}h1{font-size:clamp(24px,4vw,48px);font-weight:500;letter-spacing:-.04em}strong{display:block;font-size:clamp(70px,21vw,250px);letter-spacing:-.08em;line-height:1.2;font-variant-numeric:tabular-nums}p,small{color:#bdbac7}input,button{font:inherit;border:1px solid #45434e;border-radius:12px;padding:12px 18px;background:#19191f;color:white}button{cursor:pointer}form{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}footer{margin-top:24px}</style><main><header>SOCIALWORTH</header>`
const login=error=>base+`<h1>Private visitor console</h1><form method="post" action="/api/visitor-login"><input type="password" name="password" required autocomplete="current-password" aria-label="Console password" placeholder="Console password"><button>Sign in</button></form>${error?'<p>Incorrect password.</p>':''}</main></html>`
const dashboard=base+`<h1>Unique visitors</h1><strong id="total">—</strong><p id="today">Loading…</p><small id="updated">Distinct browsers</small><footer><button id="full">Full screen</button> <form style="display:inline" method="post" action="/api/visitor-logout"><button>Sign out</button></form></footer></main>
<script>
async function refresh(){try{const r=await fetch('/api/visitor-stats',{cache:'no-store'});if(r.status===401){location.href='/visitor-console';return}if(!r.ok)throw Error();const d=await r.json();document.querySelector('#total').textContent=d.total.toLocaleString();document.querySelector('#today').textContent=d.today.toLocaleString()+' new today';document.querySelector('#updated').textContent='Distinct browsers · Updated '+new Date().toLocaleTimeString()}catch{document.querySelector('#today').textContent='Unable to refresh. Retrying…'}}
document.querySelector('#full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
refresh();setInterval(refresh,60000)
</script></html>`
let cached=null
export async function visitorStats(){
 if(cached&&Date.now()-cached.at<60000)return cached.data
 const start=new Date();start.setUTCHours(0,0,0,0)
 let total=0,today=0,cursor
 do{
  const page=await list({prefix:'visitors/',limit:1000,...(cursor?{cursor}:{})})
  for(const item of page.blobs){if(!/^visitors\/[a-f0-9]{64}\.json$/.test(item.pathname))continue;total++;if(new Date(item.uploadedAt)>=start)today++}
  cursor=page.hasMore?page.cursor:undefined
  if(page.hasMore&&!cursor)throw Error('Missing cursor')
 }while(cursor)
 const data={total,today};cached={at:Date.now(),data};return data
}
export async function handleVisitors(req,res,path){
 if(!['/api/pulse','/visitor-console','/api/visitor-console','/api/visitor-login','/api/visitor-logout','/api/visitor-stats'].includes(path))return false
 headers(res)
 const origin='https://'+req.headers.host
 const same=()=>req.headers.origin===origin
 if(path==='/api/pulse'){
  if(req.method!=='POST'||!same()||!req.headers['content-type']?.startsWith('application/json')){json(res,403,{});return true}
  let data;try{data=JSON.parse(await body(req))}catch{json(res,400,{});return true}
  if(typeof data.browser!=='string'||! /^[a-f0-9]{32}$/.test(data.browser)){json(res,400,{});return true}
  const key=digest(data.browser).toString('hex')
  try{await put('visitors/'+key+'.json','{}',{access:'private',contentType:'application/json',addRandomSuffix:false})}
  catch(error){if(!/already exists|overwrite|pathname.*exists/i.test(error.message||''))throw error}
  cached=null;json(res,200,{ok:true});return true
 }
 if(!process.env.VISITOR_CONSOLE_SECRET){json(res,503,{});return true}
 if(path==='/api/visitor-login'||path==='/api/visitor-logout'){
  if(req.method!=='POST'||!same()){json(res,403,{});return true}
  if(path.endsWith('logout')){res.setHeader('Set-Cookie',cookie('',0));redirect(res);return true}
  const password=new URLSearchParams(await body(req)).get('password')||''
  if(!equal(password,process.env.VISITOR_CONSOLE_SECRET)){res.statusCode=401;res.setHeader('Content-Type','text/html;charset=utf-8');res.end(login(true));return true}
  res.setHeader('Set-Cookie',cookie(sessionToken(),ttl));redirect(res);return true
 }
 if(req.method!=='GET'){json(res,405,{});return true}
 if(path==='/api/visitor-stats'){
  if(!authenticated(req)){json(res,401,{});return true}
  json(res,200,await visitorStats());return true
 }
 res.setHeader('Content-Type','text/html;charset=utf-8')
 res.end(authenticated(req)?dashboard:login(false));return true
}
