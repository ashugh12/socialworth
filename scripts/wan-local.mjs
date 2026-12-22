import http from 'node:http'
import {spawn} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream,createWriteStream,existsSync,statSync} from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {collectX,connectorStatus,freefallProbe} from './agent-connectors.mjs'

const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..')
const client=path.join(project,'dist-creator','client')
const runtime=path.resolve(process.env.WAN_RUNTIME||path.join(project,'.wan'))
const python=path.join(runtime,'.venv','bin','python')
const source=path.join(runtime,'FastVideo')
const model=path.join(runtime,'FastMetal-5B-QAD')
const runner=path.join(source,'examples/inference/basic/mlx_wan22_generate.py')
const output=path.join(runtime,'clips')
const upstream='https://socialworth-cards.dotingferry32.chatgpt.site'
const hostname='127.0.0.1',port=Number(process.env.WAN_PORT||8789)
const demo=process.env.WAN_DEMO==='1'
const browserDemo=process.env.WAN_BROWSER_DEMO==='1'
const demoOrigin='https://ashutosh-huggingface-socialworth-wan22.hf.space'
const jobs=new Map()
const capture=process.env.SOCIALWORTH_X_SNAPSHOT?JSON.parse(await fs.readFile(process.env.SOCIALWORTH_X_SNAPSHOT,'utf8')):null
function capturedProfile(value){
 try{const url=new URL(value);return capture&&url.protocol==='https:'&&['x.com','twitter.com'].includes(url.hostname)&&url.pathname.replace(/\/$/,'').toLowerCase()==='/'+capture.card.id.toLowerCase()}catch{return false}
}
async function localProfile(profile){
 if(capturedProfile(profile.u))return capture.card
 if(profile.n==='X'){
  const evidence=await collectX(profile.u)
  if(evidence){if(process.env.FREEFALL_SCOPED_BROWSER==='1')evidence.card.visualVerification=await freefallProbe(profile.id);return evidence.card}
 }
 const response=await fetch(upstream+'/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:profile.u}),signal:AbortSignal.timeout(50000)})
 if(!response.ok)throw Error('Public profile unavailable')
 return response.json()
}
await fs.mkdir(output,{recursive:true})
const files=['mlx_dit.json','mlx_dit.safetensors','text_encoder/model-00001-of-00003.safetensors','text_encoder/model-00002-of-00003.safetensors','text_encoder/model-00003-of-00003.safetensors','vae/diffusion_pytorch_model.safetensors']
const modelReady=()=>existsSync(python)&&existsSync(runner)&&files.every(file=>existsSync(path.join(model,file)))

function json(res,status,value){
 res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(value))
}
function serve(req,res,file,type){
 if(!existsSync(file)||!statSync(file).isFile()){json(res,404,{error:'Not found'});return}
 const size=statSync(file).size,headers={'Content-Type':type,'Accept-Ranges':'bytes'}
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 if(match){
  const start=Number(match[1]),end=Math.min(match[2]?Number(match[2]):size-1,size-1)
  if(start>=size||start>end){res.writeHead(416,{'Content-Range':`bytes */${size}`});res.end();return}
  res.writeHead(206,{...headers,'Content-Range':`bytes ${start}-${end}/${size}`,'Content-Length':end-start+1})
  createReadStream(file,{start,end}).pipe(res)
 }else{res.writeHead(200,{...headers,'Content-Length':size});createReadStream(file).pipe(res)}
}
function view(job){return {id:job.id,state:job.state,error:job.error}}
function render(job,prompt){
 job.state='running'
 const temporary=path.join(output,job.id+'.part.mp4'),final=path.join(output,job.id+'.mp4')
 const log=createWriteStream(path.join(output,job.id+'.log'))
 const args=[runner,'--prompt',prompt,'--text-encoder-root',model,'--mlx-checkpoint',model,'--vae-root',path.join(model,'vae'),'--height','640','--width','352','--num-frames','49','--seed',String(job.seed),'--no-prompt-cache','--decode-backend','wan-vae','--output-path',temporary]
 const process=spawn(python,args,{cwd:source,env:{...globalThis.process.env,PYTHONPATH:source,HF_HUB_OFFLINE:'1'},stdio:['ignore','pipe','pipe']})
 process.stdout.pipe(log,{end:false});process.stderr.pipe(log,{end:false})
 process.on('error',()=>{job.state='failed';job.error='Unable to start the Wan runtime'})
 process.on('close',async code=>{
  log.end()
  try{
   if(code!==0||!existsSync(temporary)||statSync(temporary).size<1024)throw Error()
   await fs.rename(temporary,final);job.state='ready'
  }catch{job.state='failed';job.error='Wan inference failed. See the local job log.'}
 })
}

// Optional, explicitly enabled public demo for evaluation. The local model is the default.
async function renderDemo(job,prompt){
 job.state='running'
 try{
  const endpoint=demoOrigin+'/gradio_api/call/generate_video'
  const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[prompt,job.seed]}),signal:AbortSignal.timeout(30000)})
  if(!response.ok)throw Error('The public demo is currently unavailable')
  const {event_id:id}=await response.json()
  if(!/^[a-f0-9]+$/.test(id))throw Error('Invalid generation response')
  const events=await fetch(endpoint+'/'+id,{signal:AbortSignal.timeout(300000)})
  if(!events.ok)throw Error('The public demo could not complete generation')
  const result=await events.text()
  const complete=/event: complete\r?\ndata: (.+)/.exec(result)
  if(!complete)throw Error('The public demo did not generate a clip')
  const source=new URL(JSON.parse(complete[1])[0].video.url)
  if(source.origin!==demoOrigin||!source.pathname.startsWith('/gradio_api/file='))throw Error('Unexpected video source')
  const clip=await fetch(source,{signal:AbortSignal.timeout(60000)})
  if(!clip.ok)throw Error('Generated clip is unavailable')
  const bytes=Buffer.from(await clip.arrayBuffer())
  if(bytes.length<1024||bytes.length>100000000||bytes.subarray(4,8).toString()!=='ftyp')throw Error('Invalid generated MP4')
  await fs.writeFile(path.join(output,job.id+'.mp4'),bytes);job.state='ready'
 }catch(error){job.state='failed';job.error=error.message}
}

const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png','.woff2':'font/woff2','.wasm':'application/wasm','.txt':'text/plain','.gz':'application/gzip'}
const server=http.createServer(async(req,res)=>{
 try{
  // Loopback only. Reject cross-origin requests and DNS rebinding to protect the local GPU.
  if(req.headers.host!==`${hostname}:${port}`||req.headers.origin&&req.headers.origin!==`http://${hostname}:${port}`){json(res,403,{error:'Local origin required'});return}
  const url=new URL(req.url,`http://${hostname}:${port}`),route=url.pathname
  if(route==='/api/agent/connectors'&&req.method==='GET'){json(res,200,await connectorStatus());return}
  if((route==='/mcp'||route==='/api/agent/analyze')&&req.method==='POST'){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>16000){json(res,413,{error:'Request too large'});return}}
   const {handleMcp,analyzeLinks}=await import('../dist-creator/server/index.js')
   if(route==='/mcp'){
    const result=await handleMcp(new Request(url,{method:'POST',headers:{'Content-Type':'application/json'},body}),localProfile)
    res.writeHead(result.status,Object.fromEntries(result.headers));res.end(await result.text());return
   }
   json(res,200,await analyzeLinks(JSON.parse(body).urls,url.origin,localProfile));return
  }
  if(route==='/api/wan/status'&&req.method==='GET'){json(res,200,{ready:modelReady()||demo||browserDemo,model:'Wan2.2 TI2V 5B',backend:modelReady()?'local':browserDemo?'community':demo?'public-demo':'unavailable'});return}
  if(route==='/api/wan/jobs'&&req.method==='POST'){
   let body='';for await(const chunk of req){body+=chunk;if(body.length>4096){json(res,413,{error:'Prompt too long'});return}}
   const prompt=JSON.parse(body).prompt
   if(typeof prompt!=='string'||!prompt.trim()||prompt.length>800){json(res,400,{error:'Invalid prompt'});return}
   const id=createHash('sha256').update(prompt).digest('hex').slice(0,32)
   if(jobs.has(id)&&jobs.get(id).state!=='failed'){json(res,200,view(jobs.get(id)));return}
   if(existsSync(path.join(output,id+'.mp4'))){const job={id,state:'ready'};jobs.set(id,job);json(res,200,view(job));return}
   if(!modelReady()&&!demo){json(res,503,{error:'Open model files are still being installed'});return}
   if([...jobs.values()].some(job=>job.state==='running')){json(res,503,{error:'The local GPU is busy'});return}
   const job={id,state:'queued',seed:parseInt(id.slice(0,7),16)};jobs.set(id,job)
   if(modelReady())render(job,prompt);else renderDemo(job,prompt)
   json(res,202,view(job));return
  }
  const match=/^\/api\/wan\/jobs\/([a-f0-9]{32})(\/video)?$/.exec(route)
  if(match&&req.method==='GET'){
   const [,id,video]=match,job=jobs.get(id)
   if(!job){json(res,404,{error:'Job not found'});return}
   if(video){if(job.state==='ready')serve(req,res,path.join(output,id+'.mp4'),'video/mp4');else json(res,409,{error:'Job is not ready'});return}
   json(res,200,view(job));return
  }
  if(route==='/api/pulse'){json(res,200,{ok:true});return}
  if(['/api/card','/api/github-film','/api/social-film','/api/social-film-image'].includes(route)){
   let body; if(req.method==='POST'){let text='';for await(const chunk of req){text+=chunk;if(text.length>10000){json(res,413,{error:'Request too large'});return}}body=text}
   if(route==='/api/card'&&req.method==='POST'&&capturedProfile(JSON.parse(body).url)){json(res,200,capture.card);return}
   if(route==='/api/social-film'&&req.method==='GET'&&capturedProfile(url.searchParams.get('url'))){json(res,200,capture.film);return}
   if(route==='/api/card'&&req.method==='POST'&&process.env.AGENT_REACH_BIN){const evidence=await collectX(JSON.parse(body).url).catch(()=>null);if(evidence){if(process.env.FREEFALL_SCOPED_BROWSER==='1')evidence.card.visualVerification=await freefallProbe(evidence.card.id);json(res,200,evidence.card);return}}
   if(route==='/api/social-film'&&req.method==='GET'&&process.env.AGENT_REACH_BIN){const evidence=await collectX(url.searchParams.get('url')).catch(()=>null);if(evidence){json(res,200,evidence.film);return}}
   const response=await fetch(upstream+route+url.search,{method:req.method,body,headers:{'Content-Type':req.headers['content-type']||'application/json',origin:upstream},signal:AbortSignal.timeout(60000)})
   res.writeHead(response.status,{'Content-Type':response.headers.get('content-type')||'application/json'})
   res.end(Buffer.from(await response.arrayBuffer()));return
  }
  if(route.startsWith('/api/')){json(res,404,{error:'Route unavailable in local mode'});return}
  if(req.method!=='GET'){json(res,405,{error:'Method not allowed'});return}
  const file=path.resolve(client,'.'+(route==='/'?'/index.html':decodeURIComponent(route)))
  if(!file.startsWith(client+path.sep)){json(res,403,{error:'Invalid path'});return}
  serve(req,res,file,types[path.extname(file)]||'application/octet-stream')
 }catch{if(!res.headersSent)json(res,500,{error:'Local creator request failed'});else res.end()}
})
server.listen(port,hostname,()=>console.log('Socialworth local creator: http://'+hostname+':'+port))
