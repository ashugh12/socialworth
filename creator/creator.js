import {compose,world,sculpture,atmosphere} from './world.js'
import { torus, transform, quatFromEuler, qrot } from './higgsfield.mjs'

const mesh = torus(1, 0.048, {segments: 64, sides: 8})
// Project a rotating chrome ring in two passes so the card can pass through it.
function orbit(angle, tilt, radius) {
  const {positions, normals, indices} = transform(mesh, {rotation:[tilt,angle,angle*.35],scale:radius})
  const triangles = []
  for(let i=0;i<indices.length;i+=3){
    const face = [indices[i]*3,indices[i+1]*3,indices[i+2]*3]
    const z = face.reduce((sum,j)=>sum+positions[j+2],0)/3
    const light = face.reduce((sum,j)=>sum+normals[j]*.38-normals[j+1]*.65+normals[j+2]*.65,0)/3
    const points = face.map(j=>{
      const zoom = 1500/(1500-positions[j+2])
      return [positions[j]*zoom,positions[j+1]*zoom]
    })
    triangles.push({points,z,light})
  }
  return triangles.sort((a,b)=>a.z-b.z)
}

function paintRing(ctx,faces,hue,front){
  for(const {points,z,light} of faces){
    if((z>0)!==front)continue
    ctx.fillStyle='hsl('+(hue+light*40)+' 85% '+(33+light*21+45*Math.pow(Math.abs(light),8))+'%)'
    ctx.beginPath()
    ctx.moveTo(...points[0])
    ctx.lineTo(...points[1])
    ctx.lineTo(...points[2])
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle=ctx.fillStyle
    ctx.stroke()
  }
}

const $=s=>document.querySelector(s), canvas=$('#preview'),ctx=canvas.getContext('2d')
const styles=['Orbit','Velocity','Scrapbook','Afterglow','Stadium','Anime','Neon city','Original']
const sessionSeed=crypto.getRandomValues(new Uint32Array(1))[0]
let seed=0,variation=0,speed=1,tint=''
const promptBox=$('#inspiration')
function hash(text){
 let h=2166136261
 for(const ch of text)h=Math.imul(h^ch.codePointAt(0),16777619)
 return h>>>0
}
function rand(i){const v=Math.sin(i*37.053+seed%93281)*17532.324;return v-Math.floor(v)}
function direct(){
 const p=promptBox.value.trim().toLowerCase()
 seed=hash(p+model.id+model.n+variation+sessionSeed)
 direction=compose(p,seed,rand)
 const has=direction.has
 style=!p&&!variation?0:has('arena')?4:has('anime')?5:has('city')?6:/scrap|photo|polaroid/.test(p)?2:/^velocity$/.test(p)?1:/^orbit$/.test(p)?0:/^afterglow$/.test(p)?3:7
 const colors={gold:'#ffb632',yellow:'#ffdf35',pink:'#ff48ae',red:'#ff3626',orange:'#ff7c33',purple:'#9b57ff',violet:'#9b57ff',blue:'#2284ff',green:'#55fa99',emerald:'#24ffc2',teal:'#13dbcf',cyan:'#00ecff',silver:'#c9d9ef',black:'#181421'}
 tint=Object.entries(colors).find(([key])=>p.includes(key))?.[1]||''
 speed=direction.speed
 shift=p||variation?Math.round(rand(9)*58-29):0
 const look=style===7?direction.focus:styles[style]
 $('#direction').textContent=[look,direction.mood===look?"Shimmer":direction.mood,speed>1?'Fast cuts':speed<1?'Slow drift':'3D motion'].join(' · ')
 restartPreviewLabel()
 restart()
}
let direction
const ideas=['Gold stadium in snow','Anime under the aurora','Crystal above a midnight ocean','Violet forest in the mist','Sunset dunes with birds','Pink lotus in a thunderstorm','Ruby heart over a neon city','Glacier at sunrise','Cosmic music festival','Rainy Tokyo skyline','Phoenix over an alpine lake','Diamond above a volcano']
let cursor=seed
function restartPreviewLabel(){
 for(const b of $('#styles').children)b.setAttribute('aria-pressed',b.textContent===promptBox.value)
}
function suggest(){
 const items=ideas.slice(cursor,cursor+3)
 $('#styles').replaceChildren(...items.map(text=>{
 const b=document.createElement('button');b.textContent=text
 b.onclick=()=>{promptBox.value=text;variation=0;direct()}
 return b
 }))
 cursor=(cursor+3)%ideas.length
}
promptBox.oninput=()=>{variation=0;direct()}
promptBox.onkeydown=e=>{if(e.key==='Enter'&&!busy&&!e.isComposing)$('#record').click()}
$('#random').onclick=()=>{variation++;suggest();direct()}
const screen=$('.screen')
let dx=0,dy=0
function tilt(x,y){
 dx=x;dy=y
 screen.style.setProperty('--rx',(-y*10)+'deg')
 screen.style.setProperty('--ry',(x*14)+'deg')
 screen.style.setProperty('--lx',(50+40*x)+'%')
 screen.style.setProperty('--ly',(50+40*y)+'%')
 screen.classList.toggle('tilted',!!(x||y))
 if(paused&&!session)draw(frozen/6000)
}
screen.onpointermove=e=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const r=screen.getBoundingClientRect()
 tilt(Math.max(-1,Math.min(1,2*(e.clientX-r.left)/r.width-1)),Math.max(-1,Math.min(1,2*(e.clientY-r.top)/r.height-1)))
}
screen.onpointerleave=screen.onpointercancel=()=>tilt(0,0)
screen.onpointerup=e=>{if(e.pointerType==='touch')tilt(0,0)}
$('#help').onclick=()=>$('#guide').showModal()
$('#closeGuide').onclick=()=>$('#guide').close()
$('#guide').onclick=e=>{if(e.target===$('#guide'))e.target.close()}

function polygon(c,points,color){
 c.beginPath();for(const [x,y] of points)c.lineTo(x,y)
 c.closePath();c.fillStyle=color;c.fill()
}
function light(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function stadium(c,t){
 c.fillStyle=grad(c,['#060c26','#134484','#081126','#031721']);c.fillRect(0,0,720,1280)
 for(const x of [50,670]){
 const dir=x<360?1:-1
 const target=360+Math.cos(t*6+x)*225
 polygon(c,[[x,249],[target-200,890],[target+155,890]],'#a2daff21')
 light(c,x,255,255,'#63c7ffcf')
 c.save();c.translate(x,250);c.rotate(dir*.25)
 for(let j=-4;j<=4;j++)for(let k=-1;k<=1;k++)rect(c,j*21,k*16,16,11,3,'#f5ffff')
 c.restore()
 }
 for(let j=0;j<4;j++){
 const y=490+j*63
 c.beginPath();c.moveTo(0,y-60);c.quadraticCurveTo(360,y+85,720,y-60);c.lineTo(720,810);c.lineTo(0,810);c.fillStyle='#0a1126';c.fill()
 c.lineWidth=4;c.strokeStyle=j%2?'#ffd580':'#5cbeff';c.stroke()
 for(let q=0;q<190;q++){
 const x=rand(j*200+q)*720
 c.fillStyle=q%7?'#9dd2fc79':'#ffd482'
 c.fillRect(x,y+20+rand(900+j*200+q)*46-73*((x-360)/360)**2,3,3)
 }}
 c.fillStyle=grad(c,['#158777','#10785d','#072122']);c.fillRect(0,743,720,540)
 for(let j=-3;j<4;j++)polygon(c,[[360+j*72,743],[396+j*72,743],[480+j*380,1090],[360+j*380,1090]],'#78f99726')
 c.save();c.translate(360,484+18*Math.sin(t*6))
 const r=176+20*rand(33)+130*Math.exp(-14*t)
 const faces=orbit(18+35*t,61+9*Math.sin(t*5),r*1.5)
 c.rotate(-.31);paintRing(c,faces,40,false)
 light(c,0,0,r*1.65,'#ffc64ef9')
 disc(c,0,0,r,['#fffde0','#ffdd74','#cb7421','#642508','#ffde71'])
 c.save();c.beginPath();c.arc(0,0,r,0,7);c.clip()
 const phi=(1+Math.sqrt(5))/2
 const rot=quatFromEuler([15+60*t,310*t+rand(8)*90,21])
 const verts=[]
 for(const a of [-1,1])for(const b of [-phi,phi])for(const v of [[0,a,b],[a,b,0],[b,0,a]])verts.push(qrot(rot,v))
 for(const v of verts){
 if(v[2]<-.5)continue
 const points=verts.filter(w=>Math.abs(Math.hypot(...w.map((n,i)=>n-v[i]))-2)<.01).map(w=>{
 const p=w.map((n,i)=>2*v[i]+n);return p.map(n=>r*n/Math.hypot(...p))})
 const [cx,cy]=[0,1].map(i=>points.reduce((s,p)=>s+p[i],0)/5)
 points.sort((p,q)=>Math.atan2(p[1]-cy,p[0]-cx)-Math.atan2(q[1]-cy,q[0]-cx))
 if(v[2]>.1)polygon(c,points,'#100f21')
 }
 light(c,-.45*r,-.54*r,.65*r,'#fff7b999');c.restore()
 paintRing(c,faces,42,true);c.restore()
 for(let i=0;i<85;i++){c.save();c.translate(rand(52+i)*720,(rand(68+i)*920+t*440)%940);c.rotate(i+t*5);c.fillStyle=i%2?'#ffdd75':'#f9f0dc';c.fillRect(0,0,3+3*Math.sin(t*10+i),11);c.restore()}
}
function anime(c,t){
 c.fillStyle=grad(c,['#231a55','#9c559a','#ff927e','#ffd2a4','#2a2456']);c.fillRect(0,0,720,1280)
 stars(c,t,65)
 const sun=390+rand(3)*120
 light(c,sun,382,291,'#ffae7eff');disc(c,sun,382,154,['#fffdeb','#ffebbf','#ffba89'])
 for(let j=0;j<18;j++){
 const x=(rand(j)*1000+t*55)%1000-170,y=210+rand(j+27)*290
 polygon(c,[[x-120,y],[x+10,y-5],[x+55,y-13],[x+140,y-4],[x+190,y]],'#ffe1ce61')
 }
 for(let j=0;j<4;j++){
 const points=[[0,1230]]
 for(let x=-5;x<=732;x+=7){
 const u=x+t*28*(j+1)
 points.push([x,493+j*94+Math.sin(u/104+j*3)*65+Math.sin(u/33)*13+rand(Math.floor(u/7))*8])}
 points.push([730,1280]);polygon(c,points,['#b0678a','#724374','#42275b','#191635'][j])
 }
 c.save();c.translate(205-60*t,650);c.fillStyle='#22112f';c.fillRect(-3,-354,6,367)
 for(let j=0;j<4;j++){
 const w=73+j*18,y=-255+j*81
 rect(c,-w*.56,y,w*1.12,95,0,'#2b1633')
 for(let k=-2;k<=2;k++)rect(c,k*w*.19-5,y+30,9,23,0,'#ffb569')
 c.beginPath();c.moveTo(0,y-57);c.quadraticCurveTo(w*.6,y+8,w,y-12);c.lineTo(w*.82,y+8);c.quadraticCurveTo(0,y+21,-w*.82,y+8);c.lineTo(-w,y-12);c.quadraticCurveTo(-w*.6,y+8,0,y-57);c.fillStyle='#150f2c';c.fill()
 }c.restore()
 for(let j=0;j<4;j++){
 const x=420+j*37+t*30,y=289+Math.sin(j*2)*38
 polygon(c,[[x-15,y-6],[x,y],[x+12,y-9],[x,y+5]],'#351639')
 }
 for(let i=0;i<111;i++){
 const x=(rand(i)*980+290*t)%980-85+Math.sin(i+t*6)*40,y=(rand(i+109)*990+t*490)%990
 c.save();c.translate(x,y);c.rotate(t*4+i);c.fillStyle=i%3?'#ffbcda':'#fff2ec';c.beginPath();c.ellipse(0,0,3+rand(i)*10,2+3*rand(i+6),0,0,7);c.fill();c.restore()
 }
}
function city(c,t){
 c.fillStyle=grad(c,['#090722','#611876','#fe468e','#161734','#050216']);c.fillRect(0,0,720,1280)
 stars(c,t);light(c,360,408,325,'#ff5399cc');disc(c,360,408,159,['#fff2bd','#ff9782','#ff4b88'])
 for(let j=0;j<11;j++)rect(c,169,410+j*15,380,j*.8,0,'#942579')
 for(let l=0;l<3;l++)for(let n=0;n<18;n++){
 const x=n*57-60-t*72*l,y=535+110*l-220*Math.abs(x-360)/360+rand(n+l*19)*166
 rect(c,x,y,56,690,0,['#5b2965','#281444','#0d102b'][l])
 rect(c,x,y,2,422,0,n%2?'#ff47ce':'#52faff')
 for(let i=0;i<42;i++)if(rand(i+n*42)>.46)rect(c,x+8+i%4*11,y+18+Math.floor(i/4)*17,5,9,0,n%2?'#ffb877':'#84dcff')
 }
 for(let i=0;i<110;i++){const x=rand(i)*795,y=(rand(i+4)*1050+t*1760)%1050;polygon(c,[[x,y],[x-7,y+31],[x-5,y+31]],'#b8eaff67')}
}

const palettes=[['#110933','#7538fa','#fc81da'],['#0c1009','#beff37','#f7ffae'],['#fa9c65','#ffe5c4','#f64826'],['#0b193f','#1571fe','#ff704b']]
let model={id:'midnight',n:'Instagram',worth:1280,scope:'Sample'},style=0,shift=0
let paused=matchMedia('(prefers-reduced-motion: reduce)').matches,clock=performance.now(),frozen=2900
const logos={}
for(const name of ['x','instagram','github','gitlab','devdotto','linkedin','youtube','bluesky','mastodon','threads','tiktok','reddit']){
 const img=new Image();img.src='icons/'+name+'.svg';logos[name]=img
}
function label(c,str,x,y,size,color='white',font='Display',max=620,weight=750){
 c.fillStyle=color;c.font=weight+' '+size+'px '+font+',sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(str,x,y,max)
}
function rect(c,x,y,w,h,r,fill){
 c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function grad(c,colors,height=1280){
 const g=c.createLinearGradient(0,0,0,height)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function stars(c,t,count=90){
 for(let i=0;i<count;i++){
 const x=(i*397.7)%720,y=(i*701+1280-t*150)%1280
 const s=i%12===0?8:1.7
 c.fillStyle='rgba(255,255,255,'+(.54+.4*Math.sin(i+t*6))+')'
 c.fillRect(x-s,y-1,s*2,2);c.fillRect(x-1,y-s,2,2*s)
 }
}
function disc(c,x,y,r,colors){
 const g=c.createRadialGradient(x-r*.33,y-r*.42,1,x,y,r)
 colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
 c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,7);c.fill()
}
function landscape(c,t,a,b,d){
 c.fillStyle=grad(c,[a,b,d,'#ffb083',a]);c.fillRect(0,0,720,1280)
 stars(c,t)
 const y=514+25*Math.cos(t*6.28)
 disc(c,360,y,205,['#fffde9','#ffeda4',d])
 for(let i=0;i<12;i++){
 c.beginPath();c.moveTo(-5,1280)
 for(let x=-5;x<=730;x+=6){
 const h=575+i*41+82*Math.sin(x/181+i*.58+t*4)+34*Math.cos(x/85+.6*i+t*3)+8*Math.sin(x/18+i)
 c.lineTo(x,h)}
 c.lineTo(730,1280);c.fillStyle=grad(c,[d,b,a,'#080814'],1150-i*23);c.fill()
 c.strokeStyle='#ffffff48';c.stroke()
 }
}
function scene(c,i,t,hue,mod,thumb=false){
 const [a,b,d]=palettes[i%4],beat=t*12,step=Math.floor(beat)%12,u=beat%1,kick=(1-u)**4,phase=t*Math.PI*2
 const title=mod.worth==null?'@'+mod.id:'$'+mod.worth.toLocaleString('en-US',{maximumFractionDigits:mod.worth<100?2:0})
 c.save()
 const time=t*speed
 const vx=c===ctx?dx:0,vy=c===ctx?dy:0
 const drift=Math.sin(time*6.28+direction.phase)
 const camX=vx+.35*drift,camY=vy+.2*Math.cos(time*6.28+direction.phase)
 if(direction.mono)c.filter='grayscale(1)'
 if(!thumb){
 const zoom=1.06+.21*Math.exp(-t*11)+(.04+.08*rand(99))*Math.sin(time*3.14)**2
 c.translate(360+(rand(711)-.5)*50*Math.sin(time*6.28)+vx*13,495+vy*10)
 c.scale(zoom,zoom);c.translate(-360,-495)
 }else if(i>=4)c.translate(0,120)
 if(i===7){
 world(c,direction,time,camX,camY)
 const natural=['Summit','Forest','Tide','Dunes','Aurora'].includes(direction.focus)
 if(!natural||direction.has('neon'))sculpture(c,direction,time,camX,camY)
 }else if(i===4)stadium(c,time)
 else if(i===5)anime(c,time)
 else if(i===6)city(c,time)
 else
 if(i===0){
 c.fillStyle=grad(c,[a,'#311675',b,d,a,'#070511']);c.fillRect(0,0,720,1280)
 stars(c,t)
 c.save();c.translate(360,thumb?635:475)
 const faces=orbit(phase*57.296,58+14*Math.cos(phase),thumb?316:292)
 c.rotate(-.48);c.lineWidth=1.5;paintRing(c,faces,255,false)
 const r=(thumb?228:200)+6*kick
 disc(c,0,0,r,['#fffaff','#ffb5de','#f259ce','#6e26fc','#150642','#d7baff'])
 c.save();c.rotate(.48);c.beginPath();c.arc(0,0,r-2,0,7);c.clip()
 {c.rotate(-.55);for(let n=0;n<38;n++){c.strokeStyle='rgba(255,255,255,'+(.09+n*.006)+')';c.beginPath();c.ellipse(0,Math.sin(n*.12+phase)*r,r*1.02,r*.24,n*.009,0,7);c.stroke()}}
 c.restore();paintRing(c,faces,303,true);c.restore()
 }else if(i===1){
 c.fillStyle=a;c.fillRect(0,0,720,1280)
 c.save();c.translate(360,590);c.rotate(-.17)
 for(let j=-6;j<7;j++){
 const x=(t*1400%700-350)*(j%2?1:-1)
 for(let q=-1;q<=1;q++)label(c,j%2?'WORTH':'SOCIAL',x+q*700,j*138,163,j%3?'#25331c':b,'Display',670)
 }
 c.restore()
 c.save();c.translate(360,485);c.rotate((step%2?1:-1)*(.045+kick*.08));c.scale(1+.08*kick,1+.08*kick)
 {c.fillStyle=b;c.beginPath();for(let j=0;j<32;j++){let r=j%2?164:295;c.lineTo(r*Math.cos(j*Math.PI/16+phase),r*Math.sin(j*Math.PI/16+phase))}c.closePath();c.fill();label(c,thumb?'✳':step<3?['MY','SOCIAL','WORTH'][step]:'$',0,9,step<3?92:235,a,'Display',355)}
 c.restore()
 }else if(i===2){
 c.fillStyle='#e9cccc';c.fillRect(0,0,720,1280)
 for(let j=0;j<2700;j++){c.fillStyle=j%2?'#8d392523':'#ffffff44';c.fillRect(j*317%720,j*431%1280,3,3)}
 for(let j=-1;j<=1;j++){
 c.save();c.translate(360+j*129,(thumb?635:488)+Math.abs(j)*53+Math.sin(phase+j)*12);c.rotate(j*.31-.08+.045*Math.sin(phase));c.shadowColor='#55221265';c.shadowBlur=32;rect(c,-219,-253,438,537,2,'#fffcf3');c.shadowBlur=0
 {c.save();c.translate(-199,-233);c.beginPath();c.rect(0,0,398,408);c.clip();c.scale(.554,.47);landscape(c,t+j*.2,...palettes[j+2]);c.restore()}
 label(c,'@'+mod.id,0,226,43,'#231718','SerifArt',385,400);c.restore()
 }
 c.save();c.translate(360,thumb?650:497);c.rotate(.05-.025*Math.cos(phase))
 rect(c,-218,-256,436,531,3,'#fffaf2')
 {c.save();c.translate(-198,-236);c.beginPath();c.rect(0,0,396,410);c.clip();c.scale(.55,.46);landscape(c,t,'#382287','#ff6857','#ffd76f');c.restore()}
 label(c,'@'+mod.id,0,223,49,'#231718','SerifArt',378,400)
 rect(c,-95,-277,190,56,1,'#f6d271bc');c.restore()
 }else{
 landscape(c,t,a,b,d)
 }
 c.restore()
 if(thumb)return
 if(i===6&&(direction.has('gem')||direction.has('heart')||direction.has('space')))sculpture(c,direction,time,camX,camY,true)
 atmosphere(c,direction,time,camX,camY)
 if(i!==7&&(tint||hue)){
 c.save();c.globalCompositeOperation='overlay';c.globalAlpha=tint?.69:.3
 c.fillStyle=tint||'hsl('+(220+hue*4)+' 77% 56%)';c.fillRect(0,0,720,1280);c.restore()
 }
 if(i<4){
 c.save();c.translate(360,470);c.rotate(time*2+rand(5)*6)
 for(let j=0;j<36;j++){
 const r=230+rand(j)*150
 c.fillStyle='#ffffff7a';c.fillRect(Math.cos(j)*r,Math.sin(j)*r,2,5+12*rand(j+5))
 }
 c.restore()
 }
 c.save()
 c.fillStyle=grad(c,['#0006','#0000','#0000','#07060bea','#060509']);c.fillRect(0,0,720,1280)
 c.translate(-vx*8,-vy*6)
 const icon=logos[mod.n==='DEV Community'?'devdotto':mod.n.toLowerCase()]
 rect(c,56,68,62,62,18,'#fff')
 if(icon?.naturalWidth)c.drawImage(icon,69,81,36,36)
 label(c,'Socialworth',221,100,34,'white','Display',184)
 if(mod.scope==='Sample')label(c,'PREVIEW',588,101,22,'#fff','Inter',140)
 const reveal=c===ctx?1:Math.min(1,t*5)
 c.translate(0,34*(1-reveal)**3)
 if(mod.worth!=null)label(c,'@'+mod.id,360,821,38,'#fff','Display',595,600)
 const shown=mod.worth==null?title:'$'+(mod.worth*(1-(1-reveal)**4)).toLocaleString('en-US',{maximumFractionDigits:mod.worth<100?2:0})
 label(c,shown,360,943,mod.worth==null?88:154,'white','Display',615)
 label(c,mod.worth==null?mod.n+'  /  PROFILE':mod.scope==='Sample'?'SAMPLE  /  MONTHLY ESTIMATE':mod.scope==='Audience only'?'MONTHLY EST.  /  AUDIENCE ONLY':'MONTHLY EST.  /  '+mod.scope.toUpperCase(),360,1056,23,'#ded8f7','Inter',600,550)
 label(c,'Your social worth is your networth.',360,1140,47,'#fff','SerifArt',590,400)
 c.restore()
}
function draw(t){scene(ctx,style,t,shift,model)}
function restart(){clock=performance.now();frozen=2900;draw(.48)}
function state(){ $('#pause').textContent=paused?'▶':'Ⅱ';$('#pause').setAttribute('aria-label',paused?'Play preview':'Pause preview')}
$('#pause').onclick=()=>{if(paused)clock=performance.now()-frozen;else frozen=(performance.now()-clock)%6000;paused=!paused;state()}
function load(src){return new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=err;document.head.append(s)})}
let tools
async function screenshot(m){
 $('#message').textContent='Checking visible X posts…'
 const res=await fetch('https://image.thum.io/get/width/1200/fullpage/maxAge/1/noanimate/'+m.u,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(24000)})
 if(!res.ok)return
 tools??=Promise.all([load('/ocr/tesseract.min.js'),load('/ocr-read.js')])
 await tools
 const page=await readWindow(await res.blob(),m)
 if(page.blocked||(!page.xRows?.length&&!(page.audience>0)))return
 const x={...m,a:page.audience,xRows:page.xRows,reachOnly:true,e:0}
 const value=quote(x).raw
 if(Number.isFinite(value)){m.worth=value;m.scope=x.xRows.length?'Visible X posts':'Audience only'}
}
let busy=false,auto
const msg=$('#message'),link=$('#link')
link.oninput=e=>{
 clearTimeout(auto)
 if(!busy&&/^[^ ]+\.[a-z]+\/[^ ]+/i.test(link.value.trim()))auto=setTimeout(()=>{if(!busy)$('#lookup').requestSubmit()},e.inputType==='insertFromPaste'?50:950)
}

$('#lookup').onsubmit=async e=>{
 e.preventDefault();clearTimeout(auto);if(busy)return
 busy=true;link.readOnly=true;$('#record').disabled=$('#saveImage').disabled=true
 msg.textContent='Reading public activity…'
 try{
 const raw=link.value.trim(),url=/^https?:/i.test(raw)?raw:'https://'+raw
 const response=await fetch('/api/card',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url}),signal:AbortSignal.timeout(36000)})
 const next=await response.json()
 if(next.error){msg.textContent=next.error;return}
 if(!next.n||!next.id)throw Error()
 if(next.n==='X'&&next.worth==null)await screenshot(next).catch(()=>{})
 model=next;canvas.setAttribute("aria-label","@"+model.id+" on "+model.n+(model.worth==null?"":" · Estimated monthly value $"+model.worth.toFixed(2)))
 msg.textContent='@'+model.id+' · '+(model.worth==null?'Metrics unavailable. Handle card ready.':model.scope+' · Estimated monthly value in USD')
 direct()
 if(document.activeElement!==promptBox&&matchMedia('(max-width:830px)').matches)$('.stage').scrollIntoView({block:'center',behavior:'smooth'})
 }catch{msg.textContent='Couldn’t read the link. Check the URL and try again.'}
 finally{busy=false;link.readOnly=false;$('#record').disabled=$('#saveImage').disabled=false}
}
const dialog=$('#film'),player=$('#player'),hint=$('#hint'),progress=$('#progress')
let session,videoURL
function download(file,name){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
$('#saveImage').onclick=()=>{draw(.52);canvas.toBlob(file=>{if(file)download(file,'Socialworth-'+model.id+'.png')})}
function beat(audio,dest){
 const notes=[[220,330,440,554,660],[110,147,165,220,294],[196,247,294,370,440],[165,247,330,392,494],[110,165,220,330,440],[196,220,294,330,392],[130,196,247,294,392]][style===7?seed%7:style]
 function note(time,freq,end,len,vol,type='sine'){
 const o=audio.createOscillator(),g=audio.createGain()
 o.type=type;o.frequency.setValueAtTime(freq,time);o.frequency.exponentialRampToValueAtTime(end,time+len*.64)
 g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(vol,time+.008);g.gain.exponentialRampToValueAtTime(.0001,time+len)
 o.connect(g).connect(dest);o.start(time);o.stop(time+len)
 }
 const start=audio.currentTime+.02
 for(let j=0;j<24;j++){
 const time=start+j*.25,n=notes[[0,2,1,4,3,1,2,3][(j+style+seed%8)%8]]
 if(j%2===0)note(time,152,43,.25,.38)
 if(j%4===2)note(time,380,136,.115,.12,'triangle')
 if(j%3!==1||style===1)note(time,n,n,Math.min(5.92-j*.25,.48),.145,'triangle')
 if(j%4===0)note(time,n/4,n/4,.79,.18)
 }
}
function stop(s){
 if(!s)return
 cancelAnimationFrame(s.raf);clearTimeout(s.timer)
 if(s.rec?.state==='recording')s.rec.stop()
 s.stream?.getTracks().forEach(t=>t.stop())
 if(s.audio&&s.audio.state!=='closed')s.audio.close().catch(()=>{})
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{const prev=session;session=null;stop(prev);player.replaceChildren();if(videoURL)URL.revokeObjectURL(videoURL);$('#save').onclick=$('#share').onclick=null;restart()}
$('#record').onclick=async()=>{
 const s=session={};$('#ready').hidden=true;progress.textContent='Exporting…';hint.textContent='Keep this tab open for six seconds.'
 const out=document.createElement('canvas');out.width=720;out.height=1280;player.replaceChildren(out)
 dialog.showModal()
 try{
 s.stream=out.captureStream(30)
 if($('#sound').checked){
 try{s.audio=new AudioContext();await s.audio.resume()
 if(session!==s)return
 s.dest=s.audio.createMediaStreamDestination();s.stream.addTrack(s.dest.stream.getAudioTracks()[0])}catch{s.dest=null}
 }
 const type=['video/mp4;codecs=avc1.42E01F,mp4a.40.2','video/mp4','video/webm;codecs=vp8,opus','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
 if(!type)throw Error()
 const rec=s.rec=new MediaRecorder(s.stream,{mimeType:type,videoBitsPerSecond:6000000}),parts=[]
 const result=new Promise((ok,fail)=>{
 rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data)}
 rec.onerror=fail;rec.onstop=()=>parts.length?ok():fail()
 })
 const g=out.getContext('2d')
 scene(g,style,0,shift,model)
 rec.start();const start=performance.now()
 if(s.dest)beat(s.audio,s.dest)
 function tick(){
 if(session!==s||rec.state!=='recording')return
 const t=Math.min(1,(performance.now()-start)/6000)
 scene(g,style,t,shift,model);progress.textContent='Exporting · '+Math.floor(t*100)+'%'
 if(t<1)s.raf=requestAnimationFrame(tick)
 else rec.stop()
 }
 s.timer=setTimeout(()=>{if(rec.state==='recording')rec.stop()},6100)
 tick();await result
 if(session!==s)return
 const mime=rec.mimeType.split(';')[0],file=new File(parts,'Socialworth-'+model.id+'-'+styles[style]+(mime==='video/mp4'?'.mp4':'.webm'),{type:mime})
 const video=document.createElement('video');video.src=videoURL=URL.createObjectURL(file);video.playsInline=video.controls=video.loop=true;video.muted=true
 player.replaceChildren(video);video.play().catch(()=>{})
 progress.textContent='Your video is ready'
 $('#save').onclick=()=>download(file,file.name)
 const share=$('#share');share.hidden=!navigator.canShare?.({files:[file]})
 share.onclick=async()=>{try{await navigator.share({files:[file],title:'My Socialworth card'})}catch(e){if(e.name!=='AbortError')hint.textContent='Download to share from your device.'}}
 $('#ready').hidden=false
 hint.textContent=(s.dest?'Unmute to hear the beat. ':'Silent video. ')+(share.hidden?'Download to share from your device.':'')
 }catch{if(session===s){progress.textContent='Video unavailable';hint.textContent='Try Chrome or Safari, or save an image instead.'}}
 finally{stop(s)}
}
let last=0
function preview(now){
 if(!session&&!paused&&now-last>40){last=now;draw(((now-clock)%6000)/6000)}
 requestAnimationFrame(preview)
}
state();suggest();direct();draw(.48);document.fonts.ready.then(()=>draw(.48));requestAnimationFrame(preview)
