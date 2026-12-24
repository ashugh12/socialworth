import {sharedPreview,previewHome} from './social-preview.mjs'
import {handleVisitors} from './visitor-console.mjs'
import worker,{cleanSnapshot,priceSnapshot} from '../dist-creator/server/index.js'

const pricedCards=new Map()
async function pricedShare(id,raw){
 const hit=pricedCards.get(id)
 if(hit&&Date.now()-hit.at<120000)return hit.card
 const card=await priceSnapshot(cleanSnapshot(raw))
 pricedCards.set(id,{at:Date.now(),card})
 if(pricedCards.size>200)pricedCards.delete(pricedCards.keys().next().value)
 return card
}
const reply=(res,status,value,cache='no-store')=>{
 res.statusCode=status
 res.setHeader('Content-Type','application/json;charset=utf-8')
 res.setHeader('Cache-Control',cache)
 res.end(JSON.stringify(value))
}
async function sendAsset(req,res,file,type,cache,transform){
 if(!['GET','HEAD'].includes(req.method))return reply(res,405,{})
 const host=req.headers.host
 const proto=/^(localhost|127\.0\.0\.1)(:|$)/.test(host)?'http':'https'
 const response=await fetch(proto+'://'+host+file,{headers:{'User-Agent':'Socialworth share preview'}})
 if(!response.ok){res.statusCode=404;res.end('missing');return}
 const raw=Buffer.from(await response.arrayBuffer())
 const buf=transform?Buffer.from(transform(raw.toString('utf8'))):raw
 res.statusCode=200
 res.setHeader('Content-Type',type)
 res.setHeader('Cache-Control',cache)
 res.setHeader('Content-Length',String(buf.length))
 if(req.method==='HEAD')return res.end()
 res.end(buf)
}
export default async function handler(req,res){
 try{
  const origin=(/^(localhost|127\.0\.0\.1)(:|$)/.test(req.headers.host)?'http://':'https://')+req.headers.host
  const url=new URL(req.url,origin)
  if(url.pathname==='/api'){
   const page=url.searchParams.get('__sw_page')
   if(page==='my-analytics'||page==='visitor-console')url.pathname='/'+page
  }
  if(url.pathname==='/api/mcp')url.pathname='/mcp'
  const aliases={'/api/wan-status':'/api/wan/status','/api/wan-jobs':'/api/wan/jobs','/api/agent-analyze':'/api/agent/analyze','/api/agent-connectors':'/api/agent/connectors'}
  if(aliases[url.pathname])url.pathname=aliases[url.pathname]
  const path=url.pathname
  if(path==='/api/home'||path==='/'){
   const preview=sharedPreview(url.searchParams.get('c'),cleanSnapshot)
   return sendAsset(req,res,'/home.html','text/html; charset=utf-8',preview?'private, max-age=0, must-revalidate':'public, max-age=0, must-revalidate',preview?html=>previewHome(html,preview):null)
  }
  if(path==='/api/og-card'){
   if(!['GET','HEAD'].includes(req.method))return reply(res,405,{})
   const preview=sharedPreview(url.searchParams.get('id'),cleanSnapshot)
   if(!preview)return reply(res,404,{})
   const {renderCardPreview}=await import('./social-preview.mjs')
   const png=await renderCardPreview(preview)
   res.statusCode=200;res.setHeader('Content-Type','image/png')
   res.setHeader('Cache-Control','public, max-age=3600, s-maxage=86400')
   res.setHeader('Content-Length',String(png.length))
   return res.end(req.method==='HEAD'?undefined:png)
  }
  if(path==='/api/og'||path==='/opengraph-image')return sendAsset(req,res,'/og.jpg','image/jpeg','public, max-age=0, must-revalidate')
  if(await handleVisitors(req,res,path))return
  if(path==='/api/cards'&&req.method==='POST'){
   if(req.headers.origin!==origin)return reply(res,403,{})
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>8192)return reply(res,413,{})}
   const card=await priceSnapshot(cleanSnapshot(JSON.parse(raw)))
   const id='s'+Buffer.from(JSON.stringify(card)).toString('base64url')
   pricedCards.set(id,{at:Date.now(),card})
   return reply(res,200,{id})
  }
  const shareId=path==='/api/cards'&&req.method==='GET'?url.searchParams.get('id')||'':path.startsWith('/api/cards/')&&req.method==='GET'?path.slice('/api/cards/'.length):null
  if(shareId!==null){
   if(!/^s[A-Za-z0-9_-]{10,16000}$/.test(shareId))return reply(res,404,{})
   return reply(res,200,await pricedShare(shareId,JSON.parse(Buffer.from(shareId.slice(1),'base64url').toString())),'private,max-age=30')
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
