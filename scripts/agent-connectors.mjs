import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {createInterface} from 'node:readline'
const run=promisify(execFile)
const reach=process.env.AGENT_REACH_BIN
const freefall=process.env.FREEFALL_BIN
const cache=new Map()
let reachQueue=Promise.resolve()

// Both desktop connectors run only in an explicitly configured, loopback-only environment.
export async function collectX(url){
 const target=new URL(url),handle=target.pathname.replace(/^\//,'').replace(/\/$/,'')
 if(!reach||target.protocol!=='https:'||!['x.com','twitter.com'].includes(target.hostname)||!/^[a-z0-9_]{1,15}$/i.test(handle))return null
 const key=handle.toLowerCase(),existing=cache.get(key)
 if(existing&&existing.expires>Date.now())return existing.task
 const task=reachQueue.then(async()=>{
  const argv=['twitter','profile',handle,'--timeout','45']
  const profile=JSON.parse((await run(reach,argv,{timeout:55000,maxBuffer:1000000})).stdout)
  if(!profile.ok||profile.items?.[0]?.raw?.screen_name?.toLowerCase()!==key)throw Error('Agent Reach profile could not be verified')
  const timeline=JSON.parse((await run(reach,['twitter','tweets',handle,'--limit','80','--timeout','90'],{timeout:100000,maxBuffer:3000000})).stdout)
  const {normalizeReach}=await import('./reach-capture.mjs')
  return normalizeReach(profile,timeline)
 }).catch(()=>null)
 reachQueue=task.then(()=>{})
 cache.set(key,{task,expires:Date.now()+120000})
 return task
}

// Freefall's MCP is local and only the tool inventory is exposed to the creator.
// A user may scope Freefall to a dedicated browser and explicitly enable a read-only decision.
export async function freefallProbe(handle=null){
 if(!freefall)return {status:'not configured',tools:[]}
 const child=spawn(freefall,['mcp'],{stdio:['pipe','pipe','ignore']})
 const lineReader=createInterface({input:child.stdout})
 const pending=new Map();let sequence=0
 lineReader.on('line',line=>{try{const data=JSON.parse(line),resolve=pending.get(data.id);if(resolve){pending.delete(data.id);resolve(data)}}catch{}})
 function call(method,params={}){
  const id=++sequence
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{pending.delete(id);reject(Error('Freefall MCP timeout'))},8000)
   pending.set(id,value=>{clearTimeout(timer);if(value.error)reject(Error(value.error.message));else resolve(value.result)})
   child.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')
  })
 }
 child.on('error',()=>{})
 try{
  await call('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'Socialworth',version:'1'}})
  child.stdin.write(JSON.stringify({jsonrpc:'2.0',method:'notifications/initialized'})+'\n')
  const list=await call('tools/list'),tools=list.tools.map(tool=>tool.name)
  const result={status:'connected',tools,screen:'not observed'}
  if(handle&&process.env.FREEFALL_SCOPED_BROWSER==='1'&&/^[a-z0-9_]{1,15}$/i.test(handle)){
   const checked=await call('tools/call',{name:'freefall_decide',arguments:{questions:[{name:'profile',kind:'predicate',instructions:`Is the currently scoped X profile page visibly headed by @${handle}? Answer using only the visible page.`}]}})
   result.screen=checked.isError?'unavailable':'decision returned';result.decision=checked.content?.filter(b=>b.type==='text').map(b=>b.text).join('\n')||''
  }
  return result
 }catch{return {status:'unavailable',tools:[]}}
 finally{lineReader.close();child.stdin.end();child.kill()}
}
export async function connectorStatus(){return {agentReach:reach?'configured locally':'not configured',freefall:await freefallProbe()}}
