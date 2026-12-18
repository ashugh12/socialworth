import fs from 'node:fs/promises'
import path from 'node:path'
import {build} from 'esbuild'
const root=process.cwd()
const file=async name=>fs.readFile(path.join(root,'web',name),'utf8')
const slice=(text,start,end)=>{const a=text.indexOf(start),b=end?text.indexOf(end,a):text.length;if(a<0||b<0)throw Error('Shared source not found');return text.slice(a,b)}
const [market,sync,topics,xread,xpublic,socialpublic]=await Promise.all(['market.js','sync.js','topics.js','xread.js','xpublic.js','socialpublic.js'].map(file))
const sources=[
 "import {parseHTML} from 'linkedom';\nconst {document}=parseHTML('<html><head></head><body></body></html>');",
 "function imageList(...urls){return urls.flat(Infinity).filter(x=>typeof x==='string')}\nfunction days(){const now=new Date();return Array.from({length:7},(_,i)=>({k:dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i))}))}",
 topics,
 slice(market,'const reportLink','function portfolio'),
 slice(sync,'async function get(url)','function fresh').replace("credentials:'omit',cache:'no-cache'","credentials:'omit',cache:'no-cache',headers:{'User-Agent':'Socialworth public profile ranking'}"),
 slice(xread,'function xSample(x)'),
 xpublic,
 socialpublic,
 await fs.readFile(path.join(root,'server','ranking.js'),'utf8')
].join('\n')
await fs.mkdir('dist/server',{recursive:true})
await fs.mkdir('dist/client',{recursive:true})
await fs.cp('web','dist/client',{recursive:true})
await build({stdin:{contents:sources,resolveDir:root,sourcefile:'ranking-entry.js'},bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'dist/server/index.js',external:['canvas'],minify:false,define:{'process.env.NODE_ENV':'"production"'}})
