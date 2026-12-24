import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import {createServer} from 'node:http'
import {cleanSnapshot} from '../dist-creator/server/index.js'
import handler from './vercel-handler.mjs'
import {sharedPreview,previewHome} from './social-preview.mjs'

const id='s'+Buffer.from(JSON.stringify({accounts:[{id:'alexbuilds',n:'X',u:'https://x.com/alexbuilds',worth:1234}]})).toString('base64url')
const preview=sharedPreview(id,cleanSnapshot)
assert.equal(preview.handle,'alexbuilds')
assert.equal(preview.worth,1234)
assert.equal(sharedPreview('sINVALID',cleanSnapshot),null)
const home=await fs.readFile('creator/index.html','utf8')
assert.match(home,/og:image" content="https:\/\/socialworth-six\.vercel\.app\/socialworth-preview-c67e14169fe6\.png/)
const html=previewHome(home,preview)
assert.match(html,/<title>@alexbuilds · Socialworth<\/title>/)
assert.match(html,/twitter:card" content="summary_large_image"/)
assert.match(html,/api\/og-card\?id=/)
assert.equal((html.match(/property="og:image"/g)||[]).length,1)
const server=createServer((req,res)=>{
 if(req.url==='/home.html'){res.setHeader('Content-Type','text/html');return res.end(home)}
 return handler(req,res)
})
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
try{
 const base='http://127.0.0.1:'+server.address().port
 const page=await fetch(base+'/?c='+id,{headers:{'User-Agent':'Twitterbot/1.0'}})
 assert.equal(page.status,200)
 assert.match(await page.text(),/api\/og-card\?id=/)
 const image=await fetch(base+'/api/og-card?id='+id,{headers:{'User-Agent':'Twitterbot/1.0'}})
 assert.equal(image.status,200)
 assert.equal(image.headers.get('content-type'),'image/png')
 const bytes=Buffer.from(await image.arrayBuffer())
 assert.equal(bytes.subarray(0,8).toString('hex'),'89504e470d0a1a0a')
 assert.equal(bytes.readUInt32BE(16),1200)
 assert.equal(bytes.readUInt32BE(20),630)
 assert.equal((await fetch(base+'/api/og-card?id=invalid')).status,404)
 console.log('Social preview routes and PNG dimensions verified.')
}finally{await new Promise(resolve=>server.close(resolve))}
