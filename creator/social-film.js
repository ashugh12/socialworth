// The card is always visible. Genuine public post evidence sits below it, with short excerpts and measured counters.
const W=720,H=1280
const theme={X:['#a3c7ff','#101927'],LinkedIn:['#74b8ff','#0a2745'],Instagram:['#ff9ac9','#321329'],Reddit:['#ff9a71','#321c15']}
const tween=(t)=>{const a=Math.max(0,Math.min(1,t));return a*a*(3-2*a)}
function box(c,x,y,w,h,r,color){c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
function type(c,value,x,y,size,color,weight=500,max=620,font='Inter'){
 c.textAlign='left';c.textBaseline='middle';c.font=weight+' '+size+'px '+font+', sans-serif';c.fillStyle=color;c.fillText(String(value),x,y,max)
}
function wrap(c,text,x,y,width,size,lines,color){
 c.font='500 '+size+'px Inter,sans-serif'
 const words=String(text||'').replace(/https?:\/\/[^\s]+/g,'').split(/\s+/),rows=[];let line=''
 for(const word of words){
  if(c.measureText((line?line+' ':'')+word).width>width&&line){rows.push(line);line=word}
  else line+=(line?' ':'')+word
 }
 if(line)rows.push(line)
 rows.slice(0,lines).forEach((row,i)=>type(c,row+(i===lines-1&&rows.length>lines?'…':''),x,y+i*(size+8),size,color,500,width))
 return Math.min(rows.length,lines)*(size+8)
}
function cover(c,img,x,y,w,h,contain=false){
 const iw=img.width||img.naturalWidth,ih=img.height||img.naturalHeight
 if(!iw||!ih)return
 c.save();c.beginPath();c.roundRect(x,y,w,h,14);c.clip()
 const scale=contain?Math.min(w/iw,h/ih):Math.max(w/iw,h/ih)
 c.drawImage(img,x+(w-iw*scale)/2,y+(h-ih*scale)/2,iw*scale,ih*scale)
 c.restore()
}
function dataItems(account,data,post){
 const p=post||{},s=post?p:{...data.summary,...Object.fromEntries(Object.entries(account.summary||{}).filter(([,v])=>v!=null))}
 const keys=[['posts','Posts'],['likes',account.n==='LinkedIn'?'Reactions':'Likes'],['replies',account.n==='X'?'Replies':'Comments'],['reposts','Reposts'],['views','Views'],['score','Net votes'],['audience','Followers']]
 const items=keys.filter(([key])=>Number.isFinite(s[key])).map(([key,label])=>[label,s[key]])
 if(items.length)return items.slice(0,5)
 return Number.isFinite(account.worth)?[['Monthly estimate','$'+account.worth.toFixed(2)]]:[]
}
export function drawSocialFrame(c,card,stage,local,logo){
 const {account,data}=stage
 const [accent,bg]=theme[account.n]||theme.X
 const g=c.createRadialGradient(410,240,0,360,640,970)
 g.addColorStop(0,bg);g.addColorStop(1,'#08080c');c.fillStyle=g;c.fillRect(0,0,W,H)
 // Camera easing scales the card itself, so the evidence acts like a cinematic lower-third.
 const p=tween(local/.19),fade=tween((1-local)/.13),progress=Math.min(p,fade)
 const scale=.92-.30*progress,cardW=W*scale,cardH=H*scale
 const centerY=640-215*progress
 c.save()
 const left=(W-cardW)/2,top=centerY-cardH/2
 c.shadowBlur=60;c.shadowColor=accent+'44'
 c.beginPath();c.roundRect(left,top,cardW,cardH,28);c.clip()
 c.drawImage(card,left,top,cardW,cardH);c.restore()
 if(progress<.01)return
 // When X exposes no post, keep the card visible and show only measured metrics.
 const hasEvidence=!!(stage.capture||data.posts?.some(p=>p.text||p.bitmap)||data.comments?.some(p=>p.text))
 if(account.n==='X'&&!hasEvidence&&data.summary?.windowDays!==7){
  const metrics={...data.summary,...Object.fromEntries(Object.entries(account.summary||{}).filter(([,v])=>v!=null))}
  const values=[['Likes',metrics.likes],['Replies',metrics.replies],['Reposts',metrics.reposts],['Views',metrics.views]].filter(([,v])=>Number.isFinite(v))
  if(!values.length)return
  c.save();c.globalAlpha=progress;c.translate(0,28*(1-progress))
  box(c,36,855,648,180,25,'#111118f2')
  type(c,'X  /  @'+account.id,56,891,25,'#f9f5ff',650,600)
  values.forEach(([name,value],i)=>{
   const step=606/values.length,x=56+i*step
   type(c,value.toLocaleString('en-US'),x,952,31,accent,700,step-10,'Display')
   type(c,name,x,989,17,'#c2bacb',500,step-10)
  })
  c.restore();return
 }
 c.save();c.globalAlpha=progress;c.translate(0,28*(1-progress))
 const y=855
 box(c,36,y,648,388,25,'#111118f2')
 box(c,54,y+18,47,47,13,'#fff')
 if(logo?.naturalWidth)c.drawImage(logo,64,y+28,27,27)
 type(c,account.n+'  /  @'+account.id,116,y+41,27,'#f9f5ff',650,545)
 if(data.summary?.windowDays===7&&local>.57){
  type(c,'Last 7 days · observed public activity',56,y+88,22,accent,650,610)
  const totals=dataItems(account,data,null)
  totals.forEach(([name,value],i)=>{
   const column=i%3,row=Math.floor(i/3),x=56+column*202,top=y+125+row*100
   box(c,x,top,188,86,13,'#222b3a')
   type(c,value.toLocaleString('en-US'),x+12,top+29,34,accent,700,164,'Display')
   type(c,name,x+12,top+68,17,'#d5cfea',550,164)
  })
  const timestamp=Number.isFinite(data.summary.observed)?new Date(data.summary.observed).toISOString().slice(0,10):''
  type(c,'Public post views · '+(data.summary.source||'Captured activity')+(timestamp?' · '+timestamp:''),56,y+367,15,'#aaa3b3',500,606)
  c.restore();return
 }
 const posts=data.posts||[],comments=data.comments||[]
 // Rotate between the first public post and a verified comment, if both are available.
 const attached=posts[0]?.comment?{text:posts[0].comment,commentAuthor:posts[0].commentAuthor,at:null}:null
 const comment=local>.56?(comments[0]||attached):null
 const post=comment?null:posts[local>.56&&posts.length>1?1:0]||null
 const visual=comment?null:post?.bitmap||stage.capture
 const content=comment?.text||post?.text||''
 const archived=(comment||post)?.archived===true
 const caption=archived?(comment?'Archived comment':'Archived post'):comment?'Public comment':post?'Public post':stage.capture?(account.n==='X'?'Visible post screenshot · excerpt':'Public profile view'):'Public activity'
 type(c,caption+(comment?.commentAuthor?' · '+comment.commentAuthor:''),56,y+88,19,accent,600,405)
 if(post?.at||comment?.at){
 const date=new Date(post?.at||comment?.at)
 if(Number.isFinite(+date))type(c,date.toISOString().slice(0,10),500,y+88,18,'#b4aebc',500,160)
 }
 const subcomment=post?.comment
 if(visual){
  const width=content?222:610,height=content?139:145
  box(c,56,y+109,width,height,13,'#272735')
  cover(c,visual,56,y+109,width,height,!content&&visual===post?.bitmap)
  if(content)wrap(c,content,294,y+125,365,23,4,'#f4f0f8')
 }else if(content)wrap(c,content,56,y+127,606,25,4,'#f4f0f8')
 if(subcomment&&!comment&&!visual&&local>.45){
  type(c,'Comment'+(post.commentAuthor?' · '+post.commentAuthor:''),56,y+222,17,accent,650,610)
  wrap(c,subcomment,56,y+249,600,19,2,'#e3dce6')
 }
 const items=comment?(Number.isFinite(comment.score)?[['Net votes',comment.score]]:[]):dataItems(account,data,post)
 const cols=Math.max(1,items.length),step=606/cols
 if(items.length){
  items.forEach(([name,value],i)=>{
   type(c,typeof value==='number'?value.toLocaleString('en-US'):value,56+i*step,y+303,33,accent,700,step-11,'Display')
   type(c,name,56+i*step,y+339,16,'#c2bacb',500,step-12)
  })
 }else if(!comment)type(c,'Engagement data unavailable',56,y+329,22,'#b8aebf',500)
 const captureDate=(comment||post)?.observed
 const footer=archived?(Number.isFinite(captureDate)?'Archive snapshot · '+new Date(captureDate).toISOString().slice(0,10):'Historical archive · capture date unavailable'):'Displayed public content · partial coverage'
 type(c,footer,56,y+367,15,'#aaa3b3',500,606)
 c.restore()
}
