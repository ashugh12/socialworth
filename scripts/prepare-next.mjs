import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'

// Build the existing browser editor and shared server logic for Next.js.
execFileSync(process.execPath,['scripts/build-worker.mjs','--creator','--vercel'],{stdio:'inherit'})
await fs.mkdir('public',{recursive:true})
await fs.cp('dist-creator/client','public',{recursive:true})
await fs.copyFile('public/index.html','public/home.html')
// A static index.html can take precedence over the Next.js root route on Vercel.
await fs.unlink('public/index.html')
await fs.copyFile('creator/socialworth-preview-c67e14169fe6.png','public/socialworth-preview-c67e14169fe6.png')

// The original editor styles target direct children of body. Preserve those
// rules inside the server-rendered Next.js editor container.
for(const [file,scope] of [['home.css','home'],['enhance.css','enhance']]){
  const css=await fs.readFile('public/'+file,'utf8')
  await fs.writeFile('public/'+file,css.replaceAll('body.'+scope+'>',':is(body.'+scope+',body.'+scope+' #next-editor)>'))
}
