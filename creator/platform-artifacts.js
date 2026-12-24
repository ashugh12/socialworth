// Collectible marks inspired by each added platform. Drawn on the card, not uploaded.
export const ARTIFACT_PLATFORMS=['X','GitHub','GitLab','DEV Community','YouTube','Instagram','LinkedIn','Reddit','TikTok','Bluesky','Mastodon','Threads']

const palettes={
 X:{ink:'#f4f1ea',fill:'#16181c',glow:'#d7d3c8'},
 GitHub:{ink:'#d8ffe6',fill:'#12301c',glow:'#3fb950'},
 GitLab:{ink:'#ffe8d6',fill:'#2a140c',glow:'#fc6d26'},
 'DEV Community':{ink:'#f4f1ea',fill:'#111111',glow:'#ffffff'},
 YouTube:{ink:'#fff4f4',fill:'#2a0d0d',glow:'#ff4e45'},
 Instagram:{ink:'#fff4fb',fill:'#2a1020',glow:'#e1306c'},
 LinkedIn:{ink:'#eef6ff',fill:'#0c1c2c',glow:'#0a66c2'},
 Reddit:{ink:'#fff3ea',fill:'#2a140c',glow:'#ff4500'},
 TikTok:{ink:'#f4feff',fill:'#101418',glow:'#69c9d0'},
 Bluesky:{ink:'#eef7ff',fill:'#0c1c2c',glow:'#1185fe'},
 Mastodon:{ink:'#f3f0ff',fill:'#16122a',glow:'#6364ff'},
 Threads:{ink:'#f4f1ea',fill:'#161616',glow:'#ffffff'}
}

export function artifactsFor(platforms){
 const names=[...new Set((platforms||[]).filter(name=>ARTIFACT_PLATFORMS.includes(name)))]
 const source=names.length?names:['X','GitHub','YouTube']
 const items=[]
 for(const name of source){
  items.push({platform:name,kind:'chip'},{platform:name,kind:'relic'})
  if(items.length>=8)break
 }
 return items.slice(0,8)
}

function round(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function chip(c,item,logo,x,y,s){
 const tone=palettes[item.platform]||palettes.X
 c.save();c.shadowBlur=18;c.shadowColor=tone.glow+'88'
 round(c,x,y,s,s,s*.28,tone.fill)
 c.strokeStyle=tone.glow;c.lineWidth=1.8;c.beginPath();c.roundRect(x+.8,y+.8,s-1.6,s-1.6,s*.26);c.stroke()
 if(logo?.naturalWidth){
  c.save();c.filter=item.platform==='X'||item.platform==='GitHub'||item.platform==='DEV Community'||item.platform==='Threads'?'invert(1)':'none'
  c.drawImage(logo,x+s*.22,y+s*.22,s*.56,s*.56);c.restore()
 }
 c.restore()
}
function relic(c,item,x,y,s,t){
 const tone=palettes[item.platform]||palettes.X
 c.save();c.translate(x+s/2,y+s/2);c.rotate(Math.sin(t*6.2+x)*.08)
 c.shadowBlur=18;c.shadowColor=tone.glow+'55'
 round(c,-s/2,-s/2,s,s,s*.3,tone.fill)
 c.strokeStyle=tone.glow+'99';c.lineWidth=1.5;c.beginPath();c.roundRect(-s/2+.8,-s/2+.8,s-1.6,s-1.6,s*.28);c.stroke()
 c.fillStyle=tone.ink;c.strokeStyle=tone.ink;c.lineWidth=2.2;c.lineCap='round';c.lineJoin='round'
 drawMotif(c,item.platform,s*.28)
 c.restore()
}
function drawMotif(c,platform,u){
 if(platform==='X'){
  c.beginPath();c.moveTo(-u,-u*.15);c.quadraticCurveTo(0,-u*1.15,u,-u*.15);c.quadraticCurveTo(0,u*.2,-u,-u*.15);c.stroke()
  c.beginPath();c.moveTo(-u*.15,u*.15);c.lineTo(0,u*.95);c.lineTo(u*.55,u*.05);c.stroke()
  return
 }
 if(platform==='GitHub'||platform==='GitLab'){
  for(let i=0;i<9;i++){
   const col=i%3,row=Math.floor(i/3),on=(i*3+platform.length)%4
   c.globalAlpha=.45+on*.18
   round(c,-u+col*u*.72,-u+row*u*.72,u*.52,u*.52,2,platform==='GitHub'?'#3fb950':'#fc6d26')
  }
  c.globalAlpha=1
  return
 }
 if(platform==='YouTube'||platform==='TikTok'){
  c.beginPath();c.moveTo(-u*.35,-u*.7);c.lineTo(u*.75,0);c.lineTo(-u*.35,u*.7);c.closePath();c.fill()
  return
 }
 if(platform==='Instagram'){
  c.beginPath();c.roundRect(-u*.85,-u*.85,u*1.7,u*1.7,u*.38);c.stroke()
  c.beginPath();c.arc(0,0,u*.38,0,Math.PI*2);c.stroke()
  c.beginPath();c.arc(u*.48,-u*.48,u*.1,0,Math.PI*2);c.fill()
  return
 }
 if(platform==='LinkedIn'){
  round(c,-u*.85,-u*.2,u*.42,u*1.05,2,c.fillStyle)
  round(c,-u*.15,-u*.7,u*.42,u*1.55,2,c.fillStyle)
  round(c,u*.55,-u*.05,u*.42,u*.9,2,c.fillStyle)
  return
 }
 if(platform==='Reddit'){
  c.beginPath();c.arc(0,u*.1,u*.72,0,Math.PI*2);c.stroke()
  c.beginPath();c.arc(-u*.28,0,u*.12,0,Math.PI*2);c.arc(u*.28,0,u*.12,0,Math.PI*2);c.fill()
  c.beginPath();c.arc(0,u*.28,u*.28,.15,Math.PI-.15);c.stroke()
  return
 }
 if(platform==='Bluesky'){
  c.beginPath();c.moveTo(0,u*.7);c.bezierCurveTo(-u*1.2,-u*.1,-u*.7,-u*.95,0,-u*.2);c.bezierCurveTo(u*.7,-u*.95,u*1.2,-u*.1,0,u*.7);c.fill()
  return
 }
 if(platform==='Mastodon'){
  c.beginPath();c.roundRect(-u*.7,-u*.85,u*1.4,u*1.35,u*.4);c.stroke()
  c.beginPath();c.moveTo(-u*.35,u*.5);c.lineTo(0,u*.95);c.lineTo(u*.2,u*.45);c.stroke()
  return
 }
 if(platform==='Threads'||platform==='DEV Community'){
  c.font='700 '+(u*1.7)+'px Inter,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText(platform==='Threads'?'@':'DEV',0,1)
  return
 }
 c.beginPath();c.arc(0,0,u*.55,0,Math.PI*2);c.stroke()
}

export function drawPlatformArtifacts(c,platforms,logos,iconName,t,reverse){
 const items=artifactsFor(platforms)
 if(!items.length)return
 const spots=[
  [34,164],[628,172],[28,292],[630,308],[36,414],[626,424],[118,168],[544,180]
 ]
 c.save()
 c.globalAlpha=reverse?.28:.94
 items.forEach((item,i)=>{
  const [x,y]=spots[i%spots.length]
  const bob=Math.sin(t*6.28+i*.9)*7
  const size=item.kind==='chip'?58:66
  if(item.kind==='chip')chip(c,item,logos[iconName(item.platform)],x,y+bob,size)
  else relic(c,item,x,y+bob,size,t+i)
 })
 c.restore()
}
