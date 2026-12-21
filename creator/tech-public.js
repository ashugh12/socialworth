// Public GitHub REST fallback, used if the hosted request is rate limited.
async function techFetch(url){
 const response=await fetch(url,{headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(9000)})
 if(!response.ok)throw Error('Public GitHub data unavailable')
 return response.json()
}
const codeFile=/\.(m?js|tsx?|jsx|py|go|rs|java|kt|swift|c|cpp|cs|rb|vue|sh)$/i
async function publicSnippet(base,repo){
 const repoBase=base+'/repos/'+repo.owner.login+'/'+repo.name
 let files=await techFetch(repoBase+'/contents')
 const choose=items=>items.filter(f=>f.type==='file'&&codeFile.test(f.name)&&!/(secret|credential|token|password|config|\.env|lock|vendor|test)/i.test(f.path)&&f.size<100000)
 let candidates=choose(files)
 if(!candidates.length){
  const folder=files.find(f=>f.type==='dir'&&['src','server','scripts','app','lib','web'].includes(f.name))
  if(folder)candidates=choose(await techFetch(repoBase+'/contents/'+encodeURIComponent(folder.name)))
 }
 for(const f of candidates.slice(0,2)){
  const info=await techFetch(repoBase+'/contents/'+f.path.split('/').map(encodeURIComponent).join('/'))
  if(info.encoding!=='base64'||typeof info.content!=='string')continue
  const raw=Uint8Array.from(atob(info.content.replace(/\s/g,'')),ch=>ch.charCodeAt(0))
  const source=new TextDecoder().decode(raw)
  const lines=source.split(/\r?\n/).map(s=>s.trim()).filter(s=>s.length>=5&&s.length<=120&&/^(?:export\s+|async\s+|public\s+)*(?:import\b|from\b|function\b|def\b|class\b|interface\b|struct\b|func\b|fn\b|type\b|package\b|using\b)/.test(s)&&!/(token|secret|password|credential|key\s*=|https?:|\b[A-Z0-9]{24,}\b)/i.test(s)).slice(0,7)
  if(lines.length)return {repo:repo.name,path:f.path,lines,url:f.html_url}
 }
 return null
}

export async function getProjects(handle){
 const base='https://api.github.com'
 const repos=(await techFetch(base+'/users/'+encodeURIComponent(handle)+'/repos?sort=pushed&per_page=12')).filter(r=>!r.fork&&!r.private&&!r.archived&&r.owner?.login?.toLowerCase()===handle.toLowerCase())
 const projects=repos.slice(0,5).map(r=>({name:r.name,language:r.language,pushed:r.pushed_at,stars:r.stargazers_count,url:r.html_url}))
 let snippet=null
 for(const repo of repos.filter(r=>r.language).slice(0,2)){
  try{snippet=await publicSnippet(base,repo);if(snippet)break}catch{}
 }
 return {projects,snippet}
}
