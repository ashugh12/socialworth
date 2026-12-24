// Continuous promo camera. Each beat eases in and out, and every shot
// starts where the previous one ended so the card never jumps.
const shots=[
 {end:.24,name:'Portrait',from:[-18,-7,-2,.86,-8,14],to:[-4,-1,0,.95,0,0]},
 {end:.42,name:'Hold',from:[-4,-1,0,.95,0,0],to:[12,2,1,.96,4,-2]},
 {end:.60,name:'Turn',from:[12,2,1,.96,4,-2],to:[172,2,-1,.93,0,0]},
 {end:.74,name:'Profiles',from:[172,2,-1,.93,0,0],to:[198,-2,1,.94,-2,0]},
 {end:.90,name:'Hero',from:[198,-2,1,.94,-2,0],to:[360,0,0,.95,0,0]},
 {end:1,name:'Close',from:[360,0,0,.95,0,0],to:[360,0,0,.95,0,0]}
]
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>{const t=clamp(x);return t*t*t*(t*(t*6-15)+10)}
export function cameraShot(time){
 const t=clamp(time),index=shots.findIndex(s=>t<=s.end),shot=shots[index<0?shots.length-1:index]
 const i=index<0?shots.length-1:index,start=i?shots[i-1].end:0
 const u=clamp((t-start)/(shot.end-start)),ease=smooth(u)
 const [yaw,pitch,roll,scale,x,y]=shot.from.map((v,k)=>v+(shot.to[k]-v)*ease)
 return {index:i,name:shot.name,progress:u,yaw,pitch,roll,scale,x,y,detail:!!shot.detail}
}
const radians=d=>d*Math.PI/180
export function projectPoint(point,shot,scale=shot.scale){
 const [x,y,z]=point,ay=radians(shot.yaw),ax=radians(shot.pitch),az=radians(shot.roll)
 const x1=Math.cos(ay)*x+Math.sin(ay)*z,z1=-Math.sin(ay)*x+Math.cos(ay)*z
 const y2=Math.cos(ax)*y-Math.sin(ax)*z1,z2=Math.sin(ax)*y+Math.cos(ax)*z1
 const x3=Math.cos(az)*x1-Math.sin(az)*y2,y3=Math.sin(az)*x1+Math.cos(az)*y2
 const f=2200/(2200-z2*scale)
 return [360+shot.x+x3*scale*f,640+shot.y+y3*scale*f,z2*scale]
}
// Map a pointer back onto the same projected mesh used to draw the card.
export function cinemaCoordinates(shot,x,y){
 const side=shot.reverse?-1:1
 const vertex=(u,v)=>projectPoint([side*(u-360),v-640,side*12],shot,shot.scale)
 function hit(src,dst){
  const [[ax,ay],[bx,by],[cx,cy]]=dst
  const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy)
  if(Math.abs(den)<.01)return null
  const a=((by-cy)*(x-cx)+(cx-bx)*(y-cy))/den
  const b=((cy-ay)*(x-cx)+(ax-cx)*(y-cy))/den,c=1-a-b
  if(a<0||b<0||c<0)return null
  return [a*src[0][0]+b*src[1][0]+c*src[2][0],a*src[0][1]+b*src[1][1]+c*src[2][1]]
 }
 for(let j=0;j<8;j++)for(let i=0;i<5;i++){
  const u=i*144,v=j*160,src=[[u,v],[u+144,v],[u+144,v+160],[u,v+160]],dst=src.map(p=>vertex(...p))
  const found=hit([src[0],src[1],src[2]],[dst[0],dst[1],dst[2]])||hit([src[0],src[2],src[3]],[dst[0],dst[2],dst[3]])
  if(found)return found
 }
 return null
}
function fittedScale(shot){
 if(shot.detail)return shot.scale
 let scale=shot.scale
 for(let i=0;i<12;i++){
  const pts=[[-360,-640,8],[360,-640,8],[360,640,8],[-360,640,8]].map(p=>projectPoint(p,shot,scale))
  if(pts.every(([x,y])=>x>=28&&x<=692&&y>=36&&y<=1104))return scale
  scale*=.97
 }
 return scale
}
function polygon(c,points,fill){
 c.beginPath();c.moveTo(points[0][0],points[0][1])
 for(const p of points.slice(1))c.lineTo(p[0],p[1])
 c.closePath();c.fillStyle=fill;c.fill()
}
function triangle(c,image,src,dst){
 const [[u0,v0],[u1,v1],[u2,v2]]=src,[[x0,y0],[x1,y1],[x2,y2]]=dst
 const den=(u1-u0)*(v2-v0)-(u2-u0)*(v1-v0)
 const area=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0)
 if(Math.abs(area)<.35||!den)return
 const a=((x1-x0)*(v2-v0)-(x2-x0)*(v1-v0))/den
 const b=((y1-y0)*(v2-v0)-(y2-y0)*(v1-v0))/den
 const d=((y2-y0)*(u1-u0)-(y1-y0)*(u2-u0))/den
 const e=((x2-x0)*(u1-u0)-(x1-x0)*(u2-u0))/den
 const tx=x0-a*u0-e*v0,ty=y0-b*u0-d*v0
 // A small overlap prevents antialiased seams between projected triangles.
 const cx=(x0+x1+x2)/3,cy=(y0+y1+y2)/3
 c.save();c.beginPath()
 dst.forEach(([x,y],i)=>{
  const len=Math.hypot(x-cx,y-cy)||1,xx=x+(x-cx)/len*.9,yy=y+(y-cy)/len*.9
  if(i)c.lineTo(xx,yy);else c.moveTo(xx,yy)
 })
 c.closePath();c.clip();c.transform(a,b,e,d,tx,ty);c.drawImage(image,0,0);c.restore()
}
function lightStage(c,shot,hue){
 const p=shot.progress
 c.save()
 const floor=c.createLinearGradient(0,860,0,1280)
 floor.addColorStop(0,'#07071100');floor.addColorStop(.5,'#080a1966');floor.addColorStop(1,'#03050cb8')
 c.fillStyle=floor;c.fillRect(0,860,720,420)
 const glow=c.createRadialGradient(360,430,40,360,520,520)
 glow.addColorStop(0,'hsla('+hue+',70%,72%,.16)');glow.addColorStop(1,'#00000000')
 c.fillStyle=glow;c.fillRect(0,0,720,1280)
 const x=360+Math.sin((shot.index+p)*Math.PI)*86
 const beam=c.createLinearGradient(x-160,0,x+160,0)
 beam.addColorStop(0,'#b8a5ff00');beam.addColorStop(.5,'hsla('+hue+',80%,82%,.08)');beam.addColorStop(1,'#b8a5ff00')
 c.fillStyle=beam;c.fillRect(x-180,0,360,1280)
 for(let i=0;i<18;i++){
  const depth=(i%5+1)/5,travel=p*(18+depth*36)
  const px=((i*197.3+travel)%780+780)%780-30,py=(i*131.7+depth*53)%1180+40
  c.fillStyle='hsla('+hue+',70%,86%,'+(.05+depth*.1)+')'
  c.beginPath();c.arc(px,py,1.1+depth*1.4,0,Math.PI*2);c.fill()
 }
 c.restore()
}
export function drawCinemaCard(c,time,{texture,paintFace,paintBackdrop,hue=260}){
 const shot=cameraShot(time),scale=fittedScale(shot)
 paintBackdrop(c,time)
 lightStage(c,shot,Math.round(hue))
 const reverse=Math.cos(radians(shot.yaw))*Math.cos(radians(shot.pitch))<0
 const painter=texture.getContext('2d')
 painter.clearRect(0,0,720,1280);painter.save()
 painter.beginPath();painter.roundRect(0,0,720,1280,48);painter.clip()
 paintFace(painter,time,reverse)
 const sweep=-280+1280*shot.progress
 const reflection=painter.createLinearGradient(sweep-160,0,sweep+160,0)
 reflection.addColorStop(0,'#ffffff00');reflection.addColorStop(.42,'#d0e9ff00')
 reflection.addColorStop(.5,'#e8edff14');reflection.addColorStop(.58,'#d0e9ff00');reflection.addColorStop(1,'#ffffff00')
 painter.globalCompositeOperation='screen'
 painter.transform(1,0,-.18,1,120,0);painter.fillStyle=reflection;painter.fillRect(-400,0,1520,1280)
 painter.restore()
 const project=p=>projectPoint(p,shot,scale)
 const outline=[]
 for(const [cx,cy,angle] of [[-312,-592,Math.PI],[312,-592,1.5*Math.PI],[312,592,0],[-312,592,.5*Math.PI]]){
  for(let i=0;i<=6;i++){const a=angle+i*Math.PI/12;outline.push([cx+48*Math.cos(a),cy+48*Math.sin(a)])}
 }
 const front=outline.map(([x,y])=>project([x,y,12])),back=outline.map(([x,y])=>project([x,y,-12]))
 c.save();c.shadowColor='#000b';c.shadowBlur=34;c.shadowOffsetY=22
 polygon(c,reverse?back:front,'#06081380');c.restore()
 const metal=c.createLinearGradient(100,0,620,1280)
 metal.addColorStop(0,'#e5d7ff');metal.addColorStop(.32,'#8c7ca8');metal.addColorStop(.7,'#4a4161');metal.addColorStop(1,'#c0acd9')
 for(let i=0;i<outline.length;i++){const j=(i+1)%outline.length;polygon(c,[front[i],front[j],back[j],back[i]],metal)}
 const side=reverse?-1:1,cols=5,rows=8
 const vertex=(u,v)=>project([side*(u-360),v-640,side*12])
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
  const u0=i*720/cols,u1=(i+1)*720/cols,v0=j*1280/rows,v1=(j+1)*1280/rows
  const src=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],dst=src.map(([u,v])=>vertex(u,v))
  triangle(c,texture,[src[0],src[1],src[2]],[dst[0],dst[1],dst[2]])
  triangle(c,texture,[src[0],src[2],src[3]],[dst[0],dst[2],dst[3]])
 }
 const vignette=c.createRadialGradient(360,610,320,360,640,840)
 vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#02020b5c')
 c.fillStyle=vignette;c.fillRect(0,0,720,1280)
 return {...shot,scale,reverse}
}
