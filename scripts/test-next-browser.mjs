import {spawn} from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import assert from 'node:assert/strict'

const base=process.env.NEXT_TEST_URL||'http://localhost:3197'
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'sw-next-browser-'))
const chrome=spawn(process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless','--disable-gpu','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore'})
let ws
try{
 let port
 for(let i=0;i<100;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0]);break}catch{await new Promise(r=>setTimeout(r,150))}}
 if(!port)throw Error('Chrome did not start')
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(pages.find(p=>p.type==='page').webSocketDebuggerUrl)
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no})
 let seq=0;const pending=new Map(),errors=[]
 ws.onmessage=({data})=>{const m=JSON.parse(data);if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception?.description||m.params.exceptionDetails.text);if(pending.has(m.id)){const {ok,no}=pending.get(m.id);pending.delete(m.id);m.error?no(Error(m.error.message)):ok(m.result)}}
 const send=(method,params={})=>new Promise((ok,no)=>{const id=++seq;pending.set(id,{ok,no});ws.send(JSON.stringify({id,method,params}))})
 const evaluate=async expression=>{const r=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.text);return r.result.value}
 await send('Runtime.enable');await send('Page.enable')
 for(const [width,height] of [[1440,900],[390,844]]){
  await send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile:width<500})
  for(const [route,expected] of [['/','home'],['/?create=x','studio'],['/enhance','enhance']]){
   await send('Page.navigate',{url:base+route})
   await new Promise(r=>setTimeout(r,1400))
   const state=await evaluate(`(()=>({mode:document.body.className,width:document.documentElement.scrollWidth,viewport:innerWidth,hero:!!document.querySelector('.heroCopy'),homeVisible:!!document.querySelector('.homeShell')?.getClientRects().length,setupVisible:!!document.querySelector('#lookup')?.getClientRects().length,preview:!!document.querySelector('#preview'),enhance:!!document.querySelector('#enhancePreview'),editor:!!document.querySelector('#next-editor'),title:document.title}))()`)
   assert(state.mode.includes(expected),JSON.stringify({route,state,errors}))
   assert.equal(state.width,state.viewport,JSON.stringify({route,state}))
   assert(state.editor)
   if(expected==='home')assert(state.homeVisible&&!state.setupVisible,JSON.stringify(state))
   if(expected==='studio')assert(state.setupVisible&&!state.homeVisible,JSON.stringify(state))
   if(expected==='studio'){
    const dialog=await evaluate(`(()=>{document.querySelector('#browse').click();return document.querySelector('#catalog').open})()`)
    assert(dialog,'Studio catalog should open')
   }
   if(expected==='enhance'){
    const ready=await evaluate(`(async()=>{const blob=await fetch('/art/studies/musk.jpg').then(r=>r.blob());const file=new File([blob],'photo.jpg',{type:'image/jpeg'});const input=document.querySelector('#enhancePhoto');const transfer=new DataTransfer();transfer.items.add(file);input.files=transfer.files;input.dispatchEvent(new Event('change'));for(let i=0;i<50&&!/Ready|Add your X handle/.test(document.querySelector('#enhanceStatus').textContent);i++)await new Promise(r=>setTimeout(r,100));return document.querySelector('#enhanceStatus').textContent})()`)
    assert(/Ready|Add your X handle/.test(ready),ready)
   }
   console.log(route,width,state)
  }
 }
 assert.deepEqual(errors,[])
}finally{ws?.close();chrome.kill();await new Promise(r=>setTimeout(r,400));await fs.rm(profile,{recursive:true,force:true,maxRetries:5}).catch(()=>{})}
