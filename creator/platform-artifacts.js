// Collectible marks for every platform the creator added. Drawn on the card and in the film.
export const ARTIFACT_PLATFORMS=['X','GitHub','GitLab','DEV Community','YouTube','Instagram','LinkedIn','Reddit','TikTok','Bluesky','Mastodon','Threads']

const palettes={
 X:{ink:'#f4f1ea',fill:'#16181c',glow:'#d7d3c8'},
 GitHub:{ink:'#d8ffe6',fill:'#0f2416',glow:'#3fb950'},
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
 const items=[]
 for(const name of names){
  items.push({platform:name,kind:'chip'})
  if(names.length<=4)items.push({platform:name,kind:'relic'})
 }
 return items
}

function round(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function invertLogo(platform){
 return platform==='X'||platform==='GitHub'||platform==='DEV Community'||platform==='Threads'
}
function drawLogo(c,logo,platform,x,y,s){
 if(!logo?.naturalWidth)return
 c.save()
 if(invertLogo(platform))c.filter='invert(1)'
 c.drawImage(logo,x,y,s,s)
 c.restore()
}
function chip(c,item,logo,x,y,s){
 const tone=palettes[item.platform]||palettes.X
 c.save();c.shadowBlur=16;c.shadowColor=tone.glow+'99'
 round(c,x,y,s,s,s*.28,tone.fill)
 c.strokeStyle=tone.glow;c.lineWidth=2;c.beginPath();c.roundRect(x+1,y+1,s-2,s-2,s*.26);c.stroke()
 drawLogo(c,logo,item.platform,x+s*.2,y+s*.2,s*.6)
 c.restore()
}
function relic(c,item,logo,x,y,s,t){
 const tone=palettes[item.platform]||palettes.X
 c.save();c.translate(x+s/2,y+s/2);c.rotate(Math.sin(t*6.2+x)*.06)
 c.shadowBlur=16;c.shadowColor=tone.glow+'66'
 round(c,-s/2,-s/2,s,s,s*.3,tone.fill)
 c.strokeStyle=tone.glow;c.lineWidth=2;c.beginPath();c.roundRect(-s/2+1,-s/2+1,s-2,s-2,s*.28);c.stroke()
 if(logo?.naturalWidth)drawLogo(c,logo,item.platform,-s*.28,-s*.28,s*.56)
 else{
  c.fillStyle=tone.ink;c.strokeStyle=tone.ink;c.lineWidth=2.2;c.lineCap='round';c.lineJoin='round'
  drawMotif(c,item.platform,s*.28)
 }
 c.restore()
}
function drawMotif(c,platform,u){
 if(platform==='X'){
  c.beginPath();c.moveTo(-u,-u*.15);c.quadraticCurveTo(0,-u*1.15,u,-u*.15);c.quadraticCurveTo(0,u*.2,-u,-u*.15);c.stroke()
  c.beginPath();c.moveTo(-u*.15,u*.15);c.lineTo(0,u*.95);c.lineTo(u*.55,u*.05);c.stroke()
  return
 }
 c.beginPath();c.arc(0,0,u*.55,0,Math.PI*2);c.stroke()
}
export function drawPlatformArtifacts(c,platforms,logos,iconName,t,reverse){
 const names=[...new Set((platforms||[]).filter(name=>ARTIFACT_PLATFORMS.includes(name)))]
 if(!names.length)return
 const size=names.length>6?46:names.length>4?52:60
 const gap=names.length>6?8:12
 const split=names.length>4
 c.save()
 c.globalAlpha=reverse?.72:.98
 names.forEach((name,i)=>{
  const bob=Math.sin(t*6.28+i*.9)*5
  const logo=logos[iconName(name)]
  if(split){
   const col=i%2,row=Math.floor(i/2)
   chip(c,{platform:name,kind:'chip'},logo,col?628:36,156+row*(size+gap)+bob,size)
  }else{
   const y=156+i*(size+gap)+bob
   chip(c,{platform:name,kind:'chip'},logo,36,y,size)
   relic(c,{platform:name,kind:'relic'},logo,624,y,size+4,t+i)
  }
 })
 c.restore()
}

export function drawPlatformFilmMarks(c,platforms,logos,iconName){
 const names=[...new Set((platforms||[]).filter(name=>ARTIFACT_PLATFORMS.includes(name)))]
 if(!names.length)return
 const size=names.length>8?28:32
 const gap=8
 const width=names.length*size+(names.length-1)*gap
 let x=360-width/2
 const y=1244
 c.save()
 names.forEach(name=>{
  chip(c,{platform:name,kind:'chip'},logos[iconName(name)],x,y,size)
  x+=size+gap
 })
 c.restore()
}
