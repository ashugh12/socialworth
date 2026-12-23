import {handleVisitors} from './visitor-console.mjs'
import worker,{cleanSnapshot} from '../dist-creator/server/index.js'

const reply=(res,status,value)=>{
 res.statusCode=status
 res.setHeader('Content-Type','application/json;charset=utf-8')
 res.setHeader('Cache-Control','no-store')
 res.end(JSON.stringify(value))
}
export default async function handler(req,res){
 try{
  const origin='https://'+req.headers.host
  const url=new URL(req.url,origin)
  if(url.pathname==='/api'){
   const page=url.searchParams.get('__sw_page')
   if(page==='my-analytics'||page==='visitor-console')url.pathname='/'+page
  }
  if(url.pathname==='/api/mcp')url.pathname='/mcp'
  const path=url.pathname
  if(await handleVisitors(req,res,path))return
  if(path==='/api/cards'&&req.method==='POST'){
   if(req.headers.origin!==origin)return reply(res,403,{})
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>8192)return reply(res,413,{})}
   const card=cleanSnapshot(JSON.parse(raw))
   const id='s'+Buffer.from(JSON.stringify(card)).toString('base64url')
   return reply(res,200,{id})
  }
  if(path.startsWith('/api/cards/')&&req.method==='GET'){
   const id=path.slice('/api/cards/'.length)
   if(!/^s[A-Za-z0-9_-]{10,16000}$/.test(id))return reply(res,404,{})
   return reply(res,200,cleanSnapshot(JSON.parse(Buffer.from(id.slice(1),'base64url').toString())))
  }
  const headers=new Headers()
  for(const [key,value] of Object.entries(req.headers))if(value!=null)headers.set(key,Array.isArray(value)?value.join(','):value)
  let body
  if(!['GET','HEAD'].includes(req.method)){
   const chunks=[];let length=0
   for await(const chunk of req){length+=chunk.length;if(length>32768)return reply(res,413,{});chunks.push(chunk)}
   body=Buffer.concat(chunks)
  }
  const request=new Request(url,{method:req.method,headers,...(body?{body}:{})})
  const response=await worker.fetch(request,{ASSETS:{fetch:()=>new Response(null,{status:404})}})
  res.statusCode=response.status
  response.headers.forEach((v,k)=>res.setHeader(k,v))
  res.end(Buffer.from(await response.arrayBuffer()))
 }catch{reply(res,400,{error:'Unable to complete this request.'})}
}
