import fs from 'node:fs/promises'
import path from 'node:path'
import {createRequire} from 'node:module'
import {build} from 'esbuild'
const root=process.cwd()
const cards=process.argv.includes('--creator')
const dest=cards?'dist-creator':'dist'
const file=async name=>fs.readFile(path.join(root,cards&&['socialpublic.js','xpublic.js'].includes(name)?'creator':'web',name),'utf8')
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
 await fs.readFile(path.join(root,cards?'creator/worker.js':'server/ranking.js'),'utf8')
].join('\n')+(cards&&process.argv.includes('--vercel')?'\nexport {cleanSnapshot,priceSnapshot};':cards&&process.argv.includes('--local-metrics')?'\nexport {rankMetric,xSample,filmItems,analyzeLinks,handleMcp,analyzeProfile};':'')
await fs.mkdir(dest+'/server',{recursive:true})
await fs.mkdir(dest+'/client',{recursive:true})
if(cards)await fs.writeFile(dest+'/client/freefall-market.js',"export {estimateFreefall} from './x-worth.js'\n")
if(cards){
 const files='brand/mark.svg inter.woff2 font-license.txt fonts icons LICENSE.md higgsfield.mjs HIGGSFIELD-LICENSE.txt ocr word2vec-license.txt'.split(' ')
 for(const f of files)await fs.cp('web/'+f,dest+'/client/'+f,{recursive:true})
 for(const f of ['artwork.js','tech-film.js','tech-public.js','social-film.js','cinema-camera.js','cinematic-score.js','presence.js','home.js','home.css','wan-film.js','agent-insights.js','freefall-card.js','x-worth.js','draft-cache.js','mp4-export.js','mp4-worker.js','mp4-mux.js','fast-export.js','x-profile-kit.js','x-enhance.js','enhance-page.js','enhance.css','enhance.html','browser-x.js','personal-photo.js','platform-artifacts.js','credits.txt','ronin.jpg','nova.jpg','og.jpg','creator.js','world.js','recover.js','lexicon.js','creator.css','ocr-read.js','index.html','robots.txt'])await fs.copyFile('creator/'+f,dest+'/client/'+f)
}else await fs.cp('web',dest+'/client',{recursive:true})
await build({stdin:{contents:sources,resolveDir:root,sourcefile:'ranking-entry.js'},bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:dest+'/server/index.js',external:['canvas'],minify:true,define:{'process.env.NODE_ENV':'"production"'}})

if(cards){
 const require=createRequire(import.meta.url),coreDir=path.dirname(require.resolve('@ffmpeg/core'))
 await fs.mkdir(dest+'/client/ffmpeg',{recursive:true})
 for(const name of ['ffmpeg-core.js','ffmpeg-core.wasm'])await fs.copyFile(path.join(coreDir,name),dest+'/client/ffmpeg/'+name)
 for(const name of ['art','licenses'])await fs.cp('creator/'+name,dest+'/client/'+name,{recursive:true})
 await build({entryPoints:['creator/generator-source.js'],bundle:true,format:'esm',platform:'browser',minify:true,outfile:dest+'/client/generator.js'})
}

if(cards){
const filmServer=await fs.readFile(path.join(root,'creator','worker.js'),'utf8')
const filmBrowser=[
 'function dayKey(d){return d.toISOString().slice(0,10)};',
 topics,slice(market,'const reportLink','function portfolio'),slice(xread,'function xSample(x)'),
 xpublic,socialpublic,
 slice(filmServer,'function excerpt(', 'async function redditPublicJson'),
 slice(filmServer,'async function enrichPublicPost(', 'async function socialFilmData'),
 'export async function recoverFilm(account){const item={...account,id:account.id.toLowerCase()};if(item.n===\'Reddit\'){const result=await redditArchive(item);return {posts:result.filmPosts,comments:result.comments,summary:{},source:result.source}}const page=await readPublicSocial(item);const posts=filmItems(page.filmPosts||[],item.n);if(posts[0])try{const info=await enrichPublicPost(item,posts[0]);if(info)posts[0]={...posts[0],...info}}catch{};return {posts,comments:[],summary:{audience:page.audience??null},valuation:filmValuation(item,page)}}'
].join('\n')
await fs.writeFile(dest+'/client/social-recover.js',filmBrowser)

}
