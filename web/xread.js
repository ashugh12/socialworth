async function readXRows(canvas,worker,handle){
 const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 if(w!==612)return []
 const px=ctx.getImageData(0,0,w,h).data,red=(x,y)=>px[(y*w+x)*4]
 const edges=[]
 for(let y=510;y<h;y++){
 let count=0
 for(let x=9;x<585;x+=10)if(red(x,y)>215&&red(x,y)<250)count++
 if(count>=57&&y-(edges.at(-1)||0)>3)edges.push(y)
 }
 const crop=async(x,y,width,height,scale=3)=>{
 let c=document.createElement('canvas');c.width=width*scale;c.height=height*scale
 let b=c.getContext('2d');b.filter='contrast(120%)';b.drawImage(canvas,x,y,width,height,0,0,c.width,c.height)
 return (await worker.recognize(c)).data.text.trim()
 }
 const rows=[]
 await worker.setParameters({tessedit_pageseg_mode:'7'})
 if(edges.length){
 const audienceLine=await crop(0,edges[0]-133,460,30,4)
 const match=audienceLine.match(/([0-9,]+(?:[.]\d+)?)\s*([KMB]?)\s*Followers\b/i)
 if(match)rows.audience=Math.round(Number(match[1].replaceAll(',',''))*({K:1000,M:1e6,B:1e9}[match[2].toUpperCase()]||1))
 }
 for(let i=1;i<edges.length&&i<20;i++){
 const top=edges[i-1],end=edges[i]
 if(end-top<80)continue
 // Retry only ambiguous headers. Never count a post just because its author looks similar.
 let age,stamp
 for(const scale of [4,2,3]){
  const head=await crop(55,top+11,475,21,scale)
  const author=head.toLowerCase().split('@').at(-1).trim()
  const suffix=author.slice(author.lastIndexOf(handle)+handle.length)
  if(!author.includes(handle)||/^\w/.test(suffix))continue
  const prefix=author.slice(0,author.lastIndexOf(handle))
  if(!/^[\s©@()·]*c{0,2}$/i.test(prefix.trim()))continue
  age=suffix.match(/\b(\d{1,2})\s*([smhd])\s*$/i)
  stamp=suffix.match(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})\s*$/i)
  if(age||stamp)break
 }
 if(!age&&!stamp)continue
 let now=new Date(),d=age?new Date(+now-age[1]*{s:1,m:60,h:3600,d:86400}[age[2].toLowerCase()]*1000):new Date(stamp[1]+' '+stamp[2]+', '+now.getFullYear())
 if(d>now)d.setFullYear(d.getFullYear()-1)
 if(now-d>=604800000)continue
 // Locate the four action icons and read only their adjacent counters.
 let ink=(x,width)=>{let n=0;for(let a=x;a<x+width;a++)for(let y=end-29;y<end-13;y++)if(red(a,y)<190)n++;return n}
 let origin=-1
 for(let x=40;x<75;x++)if(ink(x,1)>1){origin=x;break}
 if(origin<0)continue
 let nums=[]
 await worker.setParameters({tessedit_char_whitelist:'0123456789.,KMB'})
 for(let j=0;j<4;j++){
 let x=origin+Math.round(j*115.5)
 if(ink(x,17)<12){nums=[];break}
 if(ink(x+19,64)<3){nums.push(0);continue}
 let v=(await crop(x+18,end-31,65,20,5)).replaceAll(',','').match(/^(\d+(?:\.\d+)?)([KMB]?)$/)
 if(!v){nums=[];break}
 nums.push(Math.round(+v[1]*({K:1e3,M:1e6,B:1e9}[v[2]]||1)))
 }
 await worker.setParameters({tessedit_char_whitelist:''})
 if(nums.length===4){let [replies,reposts,likes,views]=nums;rows.push({at:+d,replies,reposts,likes,views})}
 }
 return rows
}
function xSample(x){
 const rows=x.xRows?.filter(r=>Date.now()-r.at<604800000)
 if(!rows?.length)return null
 const s={posts:rows.length,counts:{},events:0,platform:x.n}
 for(const key of ['likes','replies','reposts','views','score']){
  const observed=rows.filter(r=>Number.isFinite(r[key]))
  s[key]=observed.length?observed.reduce((sum,r)=>sum+r[key],0):null
 }
 for(const row of rows){
  const actions=[row.likes,row.replies,row.reposts,row.score].filter(Number.isFinite)
  if(actions.length){const key=dayKey(new Date(row.at)),n=actions.reduce((sum,v)=>sum+Math.max(0,v),0);s.counts[key]=(s.counts[key]||0)+n;s.events+=n}
 }
 s.hasActions=['likes','replies','reposts','score'].some(key=>s[key]!=null)
 return s
}
