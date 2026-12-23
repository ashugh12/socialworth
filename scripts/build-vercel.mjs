import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {build} from 'esbuild'
execFileSync(process.execPath,['scripts/build-worker.mjs','--creator','--vercel'],{stdio:'inherit'})
const out='.vercel/output'
await fs.rm(out,{recursive:true,force:true})
await fs.mkdir(out+'/functions/api.func',{recursive:true})
await fs.cp('dist-creator/client',out+'/static',{recursive:true})
const index=out+'/static/index.html'
await fs.writeFile(index,(await fs.readFile(index,'utf8')).replace('<head>','<head><script>globalThis.SOCIALWORTH_STATELESS=true</script>'))
await build({entryPoints:['scripts/vercel-handler.mjs'],bundle:true,platform:'node',target:'node22',format:'cjs',outfile:out+'/functions/api.func/index.js',external:['canvas']})
await fs.writeFile(out+'/functions/api.func/.vc-config.json',JSON.stringify({runtime:'nodejs22.x',handler:'index.js',launcherType:'Nodejs'}))
await fs.writeFile(out+'/config.json',JSON.stringify({version:3,routes:[{src:'^/my-analytics/?$',dest:'/api?__sw_page=my-analytics'},{src:'^/visitor-console/?$',dest:'/api?__sw_page=visitor-console'},{handle:'filesystem'},{src:'/api/.*',dest:'/api'},{src:'/mcp',dest:'/api'}]}))
