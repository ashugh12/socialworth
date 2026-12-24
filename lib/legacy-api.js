import {Readable} from 'node:stream'
import handler from '../scripts/vercel-handler.mjs'

export async function dispatch(request, pathname) {
  const url=new URL(request.url)
  if(pathname)url.pathname=pathname
  const headers=Object.fromEntries(request.headers.entries())
  headers.host ||= url.host
  let bytes=Buffer.alloc(0)
  if(!['GET','HEAD'].includes(request.method)){
    const reader=request.body?.getReader()
    const chunks=[];let length=0
    if(reader)for(;;){
      const {done,value}=await reader.read()
      if(done)break
      length+=value.byteLength
      if(length>32768){await reader.cancel();return Response.json({error:'Request too large.'},{status:413})}
      chunks.push(Buffer.from(value))
    }
    bytes=Buffer.concat(chunks)
  }
  const req=Readable.from(bytes.length?[bytes]:[])
  req.method=request.method
  req.url=url.pathname+url.search
  req.headers=headers
  const responseHeaders=new Headers()
  let output=Buffer.alloc(0)
  const res={statusCode:200,setHeader:(key,value)=>responseHeaders.set(key,String(value)),
    end:(value)=>{if(value!=null)output=Buffer.isBuffer(value)?value:Buffer.from(String(value))}}
  await handler(req,res)
  return new Response(request.method==='HEAD'||[204,304].includes(res.statusCode)?null:output,{status:res.statusCode,headers:responseHeaders})
}
