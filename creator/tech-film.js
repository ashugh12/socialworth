// Motion graphics rendered from the public GitHub calendar and repository source.
// Calendar colors are GitHub's actual contribution levels, never simulated.
const W=720,H=1280
const ink='#f2f8f6',muted='#94a5a0',green='#69f4b6'
const ease=x=>1-Math.pow(1-Math.max(0,Math.min(1,x)),3)
function text(c,content,x,y,size=24,color=ink,weight=500,max=620,font='Inter'){
 c.fillStyle=color;c.font=weight+' '+size+'px '+font+', sans-serif';c.textAlign='left';c.textBaseline='middle'
 c.fillText(String(content),x,y,max)
}
function round(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function base(c,t,logo,caption){
 const g=c.createRadialGradient(430,160,0,360,500,860)
 g.addColorStop(0,'#18392d');g.addColorStop(.45,'#091b1d');g.addColorStop(1,'#04090c')
 c.fillStyle=g;c.fillRect(0,0,W,H)
 c.strokeStyle='#5b9a8022';c.lineWidth=1
 for(let i=0;i<17;i++){let x=i*48;c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}
 const y=(t*1550)%H
 const scan=c.createLinearGradient(0,y-100,0,y+60)
 scan.addColorStop(0,'#aaffdc00');scan.addColorStop(.65,'#8bffe514');scan.addColorStop(1,'#aaffdc00')
 c.fillStyle=scan;c.fillRect(0,y-100,W,160)
 if(logo?.naturalWidth){round(c,45,50,48,48,13,'#fff');c.drawImage(logo,55,60,28,28)}
 text(c,'GitHub',108,75,28,ink,700)
 text(c,caption,46,1202,21,muted,500)
}
function dayIndex(date){
 return Math.floor(Date.parse(date+'T00:00:00Z')/86400000)
}
function drawCalendar(c,calendar,t){
 if(!calendar?.days?.length){text(c,'Contribution calendar unavailable',47,420,32,muted,550);return}
 const days=calendar.days,start=dayIndex(days[0].date),end=dayIndex(days.at(-1).date)
 const sunday=start-(new Date(start*86400000).getUTCDay())
 const columns=Math.floor((end-sunday)/7)+1
 const cell=Math.min(10.5,Math.floor(620/columns*10)/10),gap=2,step=cell+gap
 const scale=Math.min(1,625/(columns*step)),side=step*scale
 const colors=['#192b28','#0e563b','#12814b','#29bd62','#72f89a']
 const gx=46,gy=478
 text(c,'CONTRIBUTION CALENDAR',46,407,22,muted,600)
 for(const d of days){
  const index=dayIndex(d.date)-sunday,col=Math.floor(index/7),row=index%7
  const x=gx+col*side,y=gy+row*side,delay=col/columns*.55
  const alpha=.20+.80*ease((t-delay)/.35)
  c.globalAlpha=alpha;round(c,x,y,cell*scale,cell*scale,1.5,colors[d.level]);c.globalAlpha=1
 }
 let last=''
 for(const d of days){
  const month=d.date.slice(0,7)
  if(month===last)continue
  last=month
  const col=Math.floor((dayIndex(d.date)-sunday)/7)
  // Draw every other month to keep the compact calendar legible.
  if(Number(month.slice(5))%2===0)text(c,new Date(d.date+'T12:00:00Z').toLocaleString('en-US',{month:'short',timeZone:'UTC'}),gx+col*side,452,16,muted,500,48)
 }
 const recent=days.slice(-7),complete=recent.every(d=>d.count!=null)
 const active=days.filter(d=>d.level>0).length
 const week=complete?recent.reduce((sum,d)=>sum+d.count,0):null
 const cards=[[active,'active days'],[week??'—','last 7 days']]
 cards.forEach(([v,l],i)=>{
  const x=46+i*322
  round(c,x,660,302,158,14,'#0e2120')
  text(c,v,x+20,712,60,green,700,255,'Display')
  text(c,l,x+20,784,22,muted,500)
 })
 text(c,calendar.start+'  —  '+calendar.end,46,605,19,muted,450)
}
function codeLine(c,line,y,t,i){
 const reveal=Math.floor(ease((t-i*.065)/.42)*line.length)
 const visible=line.slice(0,reveal)
 text(c,String(i+1).padStart(2,'0'),63,y,19,'#667f79',450,40,'monospace')
 const keyword=visible.match(/^(export|import|from|async|function|def|class|interface|type|package|using|struct|func|fn)\b/)
 if(keyword){
  text(c,keyword[0],110,y,22,'#7af3b3',550,550,'monospace')
  c.font='550 22px monospace';let w=c.measureText(keyword[0]).width
  text(c,visible.slice(keyword[0].length),110+w,y,22,'#e3ecec',450,550-w,'monospace')
 }else text(c,visible,110,y,22,'#e3ecec',450,550,'monospace')
}
function projectShot(c,data,x,t){
 const projects=data?.projects||[]
 text(c,'PUBLIC REPOSITORIES',46,135,22,muted,600)
 text(c,'Project activity',46,193,61,ink,720,628,'Display')
 text(c,'LAST PUSH (UTC)',520,239,15,muted,500,141,'monospace')
 const lines=projects.slice(0,3)
 for(let i=0;i<lines.length;i++){
  const p=lines[i],y=279+i*80
  c.globalAlpha=ease((t-i*.09)/.32)
  round(c,46,y-34,628,67,11,'#102321')
  text(c,p.name,63,y-9,24,ink,650,390)
  text(c,(p.language||'Repository')+' · '+(p.stars??0)+' stars',63,y+18,17,muted,500,380)
  text(c,p.pushed?.slice(0,10)||'—',520,y,19,green,500,140,'monospace')
  c.globalAlpha=1
 }
 if(!lines.length)text(c,'Public project data unavailable',46,290,25,muted)
 const snippet=data?.snippet
 const top=544
 round(c,46,top,628,327,16,'#07100f')
 for(let k=0;k<3;k++)round(c,65+k*20,top+18,11,11,5,['#e67874','#edc76d','#65c994'][k])
 text(c,snippet?snippet.repo+'/'+snippet.path:'PUBLIC SOURCE',138,top+24,17,muted,500,501,'monospace')
 if(snippet?.lines?.length)snippet.lines.slice(0,7).forEach((line,i)=>codeLine(c,line,top+62+i*36,t,i))
 else text(c,'Public source excerpt unavailable',67,top+99,23,muted)
 if(x?.id){
  text(c,'X  /  @'+x.id,46,932,28,ink,700,630)
  const items=[['posts',x.summary?.posts],['likes',x.summary?.likes],['replies',x.summary?.replies],['reposts',x.summary?.reposts],['views',x.summary?.views]]
   .filter(([,v])=>Number.isFinite(v))
  if(items.length){
   items.slice(0,5).forEach(([name,v],i)=>{
    const col=i%3,row=Math.floor(i/3),px=46+col*211,py=981+row*76
    text(c,v.toLocaleString('en-US'),px,py,35,green,700,198,'Display')
    text(c,name,px,py+30,18,muted)
   })
   text(c,'Visible recent posts · partial coverage',46,1163,18,muted)
  }else {
   text(c,'Recent post metrics unavailable',46,991,25,muted,550)
   if(Number.isFinite(x.worth))text(c,'Monthly estimate · $'+x.worth.toFixed(2),46,1033,25,green,650)
   text(c,'Profile included on the card',46,1080,20,muted)
  }
 }
}
export function developerShot(c,data,x,seconds,logo){
 const first=seconds<3.2,local=first?seconds/3.2:(seconds-3.2)/3.7
 c.save();base(c,local,logo,'PUBLIC PROFILE DATA')
 if(first){
  text(c,'@'+data.handle,46,145,30,muted,550,610)
  text(c,'Contributions',46,217,65,ink,750,628,'Display')
  text(c,data.calendar?.total!=null?data.calendar.total.toLocaleString('en-US'):'—',46,315,118,green,750,615,'Display')
  drawCalendar(c,data.calendar,local)
  text(c,'Every day counts.',46,1080,42,ink,650,620,'Display')
 }else projectShot(c,data,x,local)
 const fade=Math.min(1,seconds/.22,Math.max(0,(6.9-seconds)/.25))
 c.fillStyle='rgba(4,9,12,'+(1-fade)+')';c.fillRect(0,0,W,H);c.restore()
}
