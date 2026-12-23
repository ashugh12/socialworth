let lexicon=Object.create(null)
export const lexiconReady=import('./lexicon.js').then(mod=>{lexicon=mod.default;return lexicon})
const {sin,cos,PI,abs,pow,round}=Math,TAU=PI*2
const terms={
 sea:/ocean|beach|sea\b|surf|water|tidal|sailing|boat|ship|lake|river|wave|coral|atlantis|mermaid|aqua|reef/,
 peak:/mountain|alpine|cliff|summit|volcano|himalaya|valley|ridge|peak|everest/,
 woods:/forest|tree|jungle|woods|pine|nature|garden|enchanted|rainforest/,
 sand:/sand|desert|dune|sahara|egypt|pyramid/,
 space:/galax|space|nebula|star|moon|orbit|cosm|universe|planet|saturn|mars|astronaut/,
 frost:/snow|frost|glacier|ice\b|icy|frozen|blizzard|winter|arctic/,
 sun:/sun|summer|dawn|dusk|afterglow|morning|daylight/,
 city:/city|buildings|skyline|tokyo|paris|manhattan|urban|metropolis|new york|cyberpunk|london|dubai/,
 storm:/storm|rain\b|thunder|lightning|tornado|hurricane|monsoon/,
 flame:/fire|dragon|burn|hell|phoenix|lava|magma|inferno|ember|flame|volcano/,
 gem:/gem|glass|crystal|diamond|metal|chrome|jewel|royal|luxury|prism|crown|iceberg/,
 flower:/bloom|petal|flower|lotus|rose|flor|sakura|love|heart|romantic|tulip|butterfl/,
 neon:/neon|laser|future|tech|robot|matrix|digital|code|cyber|synth|gaming|hacker|electric/,
 music:/audio|rockstar|guitar|jazz|beat|music|bass|concert|piano|melody|dance|club|disco|sound/,
 arena:/football|sport|soccer|messi|ronaldo|cristiano|cr7|stadium|champion|world cup/,
 dream:/calm|dream|soft|slow|peace|ambient|gentle|zen|quiet/,
 night:/night|noir|dark|moon|midnight|shadow|twilight|eclipse/,
 fast:/speed|fast|hype|race|ferrari|f1\b|intense|explosive|velocity|racing|turbo/,
 wings:/bird|eagle|fly|wing|flight|hawk|raven|falcon|dove|angel|soar/,
 sky:/aurora|northern lights|rainbow|nebula|borealis|polar lights/,
 anime:/anime|manga|samurai|ghibli|japan|kyoto|ninja/,
 heart:/love|heart|romance|valentine/,
}
const colors={gold:41,orange:22,yellow:52,red:354,crimson:345,pink:326,magenta:309,purple:273,violet:261,indigo:243,blue:214,cyan:187,turquoise:177,teal:169,emerald:152,green:126,lime:81,peach:18,lavender:256,amber:34}
const hsv=(h,s,l,a=1)=>'hsla('+round(h)+','+s+'%,'+round(l)+'%,'+a+')'
export function compose(p,seed,rand){
 const flags=new Set(),words=p.match(/[\p{L}\p{N}]+/gu)||[]
 for(const [name,re] of Object.entries(terms))if(re.test(p))flags.add(name)
 for(const word of words){
 if(word.length<4||/^(with|soft|from|this|that|into|like|make|video|cinematic|style|scene|look|effect|cool|epic|very|moving|inspired|aesthetic|beautiful|background|inspiration|above|over|through|under|around|across|slow|fast|bright|sharp|dramatic|glowing)$/.test(word)||Object.hasOwn(colors,word)||Object.values(terms).some(re=>re.test(word)))continue
 const pair=lexicon[word]||lexicon[word.replace(/s$/,'')]
 if(pair&&pair[1]>39&&pair[1]-pair[3]>4)flags.add(pair[0])
 }
 const has=k=>flags.has(k)
 const paint=words.filter(w=>Object.hasOwn(colors,w)).map(w=>colors[w])
 const h=(has('sea')&&has('gem')&&paint.length===1)?198:paint[0]??(has('flame')?9:has('sea')?198:has('frost')?207:has('woods')?157:has('sand')?34:has('flower')?329:has('neon')?266:has('sky')?163:has('sun')?22:rand(77)*360)
 const h2=paint[1]??(has('sun')?32:has('sky')?267:has('flame')?47:has('sea')?173:h+40+rand(44)*107)
 const focus=has('heart')?'Heart':has('flower')?'Bloom':has('gem')?'Prism':has('music')?'Pulse':has('space')?'Planet':has('neon')?'Helix':has('flame')?'Solar flare':has('sky')?'Aurora':has('sea')?'Tide':has('peak')?'Summit':has('woods')?'Forest':has('sand')?'Dunes':'Sculpture'
 const mood=has('frost')?'Snow':has('storm')?'Rain':has('flame')?'Embers':has('wings')?'Flight':has('sky')?'Aurora':has('sun')?'Sunset':has('night')?'Moonlight':'Stardust'
 return {flags,has,h,h2,pigment:paint[0],metal:paint.length===1,focus,mood,rand,words,mono:/monochrome|noir|black and white|silver/.test(p),speed:has('fast')?1.53:has('dream')?.58:1,phase:rand(43)*TAU,seed}
}
function path(c,pts,fill){
 c.beginPath();for(const p of pts)c.lineTo(p[0],p[1]);c.closePath();c.fillStyle=fill;c.fill()
}
function halo(c,x,y,r,h,a){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hsv(h,100,80,a));g.addColorStop(1,hsv(h,100,55,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)
}
function orb(c,x,y,r,h,h2){
 const g=c.createRadialGradient(x-r*.38,y-r*.5,0,x,y,r)
 for(const [u,v] of [[0,'#fffde8'],[.3,hsv(h,98,78)],[.54,hsv(h,87,55)],[.89,hsv(h2,88,14)],[1,hsv(h2,97,73)]])g.addColorStop(u,v)
 c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=g;c.fill()
}
export function world(c,w,t,dx,dy){
 const {has,rand,h,h2,phase}=w,clock=t*TAU,night=has('night')
 const sky=c.createLinearGradient(0,0,0,970)
 sky.addColorStop(0,hsv(h+48,72,6));sky.addColorStop(.37,hsv(h,68,night?14:32));sky.addColorStop(.64,hsv(h2,86,night?35:68));sky.addColorStop(1,'#040713')
 c.fillStyle=sky;c.fillRect(-100,-120,920,1560)
 const sunX=360+180*sin(phase)+dx*12+cos(clock)*20
 if(has('sun')||has('night')||has('sea')||has('sand')||has('peak')||has('woods')){
 halo(c,sunX,423,295,h2,.87);c.fillStyle=night?'#d1e8ff':'#fff4cf';c.beginPath();c.arc(sunX,417+dy*18,80+rand(81)*86,0,TAU);c.fill()
 }
 if(has('space'))for(let j=0;j<5;j++)orb(c,rand(j)*720+dx*25,180+rand(j+17)*431,10+rand(64+j)*29,h2,h)
 if(has('sky')||has('dream')){
 c.save();c.globalCompositeOperation='screen'
 for(let j=0;j<65;j++){
 c.beginPath();for(let x=-60;x<810;x+=10)c.lineTo(x,310+sin(x/157+t*3+j*.015)*112+cos(x/66+phase)*33+j*2+dx*12)
 c.strokeStyle=hsv(h+(h2-h)*j/65,94,56,.06);c.lineWidth=3+sin(j*.08)*2;c.stroke()
 }c.restore()
 }
 const rough=has('sand')?6:has('peak')?155:has('sea')?13:has('woods')?65:39
 for(let layer=0;layer<5;layer++){
 const pts=[[-60,1200]],level=538+layer*55+dy*layer*4
 for(let j=-10;j<=84;j++){
 const x=j*10,u=x+(dx*12+t*65)*(layer+1)
 const y=level+sin(u/125+layer+phase)*rough*.67+cos(u/41+layer)*rough*.21+sin(u/15)*rough*.095
 pts.push([x,y])
 if(has('woods')&&layer>1){
 const height=rand(j+120*layer)*(layer*34)+15
 for(let n=0;n<3;n++){const r=height*(.11+n*.03);path(c,[[x-r,y-height*(.49-.25*n)],[x+r,y-height*(.49-.25*n)],[x,y-height*(1-.2*n)]],hsv(h+layer*4,52,26-layer*5))}
 }}
 pts.push([840,1200]);path(c,pts,hsv(h+layer*4,52,35-layer*6,.9))
 }
 if(has('sea')||has('sand')||has('neon')||has('fast')){
 const g=c.createLinearGradient(0,596,0,928);g.addColorStop(0,hsv(h,67,35));g.addColorStop(1,'#07091a')
 c.fillStyle=g;c.fillRect(-50,596,820,660)
 for(let j=0;j<86;j++){
 const z=((j/86+t*.31)%1)**2,y=596+440*z
 c.beginPath()
 for(let x=-50;x<=800;x+=10)c.lineTo(x,y+(has('neon')?0:sin(x/(22+z*34)+clock*2+j*.25)*z*21+sin(x/65+phase)*z*19))
 c.strokeStyle=hsv(h+j*.75,87,62,.15+z*.6);c.lineWidth=.7+z*2;c.stroke()
 if(has('sea')){c.fillStyle=hsv(h2,92,86,rand(j)*.76);c.fillRect(sunX+(rand(j+52)-.5)*z*372+sin(clock+j)*11,y,rand(j+233)*95+6,z*4+1)}
 }
 if(has('neon')||has('fast'))for(let j=-12;j<=12;j++)path(c,[[360+j*21,596],[360+j*194,1090],[364+j*194,1090]],hsv(h2,92,74,.67))
 }
}
// Project a changing 3D mesh into the same canvas used for preview and recording.
export function sculpture(c,w,t,dx,dy,small=false){
 const {has,h2,rand,phase}=w,h=w.pigment??w.h,clock=t*TAU
 const heart=has('heart'),bloom=has('flower'),gem=has('gem')&&!bloom,planet=has('space')&&!gem&&!bloom
 const n=3+Math.floor(rand(1)*7),m=2+Math.floor(rand(6)*4)
 const material=w.metal?(h===41?-14:22):((h2-h+540)%360)-180
 const x=360+dx*46+sin(phase+clock)*24,y=426+dy*32+sin(clock)*17
 const radius=(small?89:(bloom?138:gem?164:172)+rand(3)*23)*(1+.17*Math.exp(-t*15))
 const [rx,ry,rz]=[12*sin(clock)+dy*32,(heart?21*sin(clock):t*240)+dx*37,14*cos(phase+clock)].map(angle=>angle*PI/180)
 const [cx,cy,cz]=[cos(rx),cos(ry),cos(rz)], [sx,sy,sz]=[sin(rx),sin(ry),sin(rz)]
 const faces=[]
 function point(v){
 const [vx,vy,vz]=v
 const y1=cx*vy-sx*vz,z1=sx*vy+cx*vz
 const x2=cy*vx+sy*z1,z=-sy*vx+cy*z1
 const a=cz*x2-sz*y1,b=sz*x2+cz*y1,k=radius*4/(4-z)
 return [x+a*k,y+b*k,z]
 }
 function vertex(i,j){
 const u=TAU*i/cols,v=PI*(j/rows-.5)
 let a,b,d
 if(heart){
 const r=cos(v)
 a=sin(u)**3*r;b=-(13*cos(u)-5*cos(2*u)-2*cos(3*u)-cos(4*u))/16*r;d=sin(v)*.33
 }else{
 const r=gem?(j===0?.02:j===1?.99:j===2?.73:.46):1+(bloom?.39:.12+rand(13)*.18)*sin(n*u+sin(clock)*.7+v*m)*cos(v)**2+.08*sin(v*7+clock)
 a=r*cos(u)*(gem?1:cos(v));b=gem?[1.23,-.26,-.59,-.79][j]:sin(v)*(bloom?.45:1);d=r*sin(u)*(gem?1:cos(v))
 if(bloom){const temp=b;b=d;d=temp}
 }
 return point([a,b,d])
 }
 const cols=gem?6+Math.floor(rand(16)*6):36,rows=gem?3:17
 halo(c,x,y,radius*1.9,h,.72)
 if(w.focus==='Helix'){
 const nodes=[]
 for(let j=0;j<55;j++){
 const a=j*.19+clock*1.4
 const left=point([.71*cos(a),j/22-1.22,.71*sin(a)]),right=point([-.71*cos(a),j/22-1.22,-.71*sin(a)])
 nodes.push([left,h],[right,h2])
 if(j%4===0){c.beginPath();c.moveTo(left[0],left[1]);c.lineTo(right[0],right[1]);c.strokeStyle=hsv(h,85,82,.75);c.lineWidth=3;c.stroke()}
 }
 nodes.sort((a,b)=>a[0][2]-b[0][2])
 for(const [[px,py,z],color] of nodes)orb(c,px,py,13+z*5,color,color+40)
 return
 }
 if(planet)orb(c,x,y,radius,h,h2)
 else{
 let prev
 for(let j=0;j<=rows;j++){
 const row=Array.from({length:cols},(_,i)=>vertex(i,j))
 if(j)for(let i=0;i<cols;i++){
 const k=(i+1)%cols,pts=[prev[i],prev[k],row[k],row[i]],z=pts.reduce((v,p)=>v+p[2],0)*.25
 const a=pts[0],b=pts[1],d=pts[3],u=[b[0]-a[0],b[1]-a[1],(b[2]-a[2])*radius],v=[d[0]-a[0],d[1]-a[1],(d[2]-a[2])*radius]
 const nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0]
 const shine=abs((-.44*nx-.63*ny+.64*nz)/(Math.hypot(nx,ny,nz)||1))
 const l=16+50*shine+30*shine**10+7*sin(j*1.8+clock)
 faces.push({pts,z,color:hsv(h+material*(.5+.5*cos(i/cols*TAU+clock+phase)),88,l)})
 }
 prev=row
 }
 faces.sort((a,b)=>a.z-b.z)
 c.lineWidth=1;for(const f of faces){path(c,f.pts,f.color);c.strokeStyle=f.color;c.stroke()}
 }
 for(let j=0;j<(planet?3:2);j++){
 c.beginPath()
 for(let i=0;i<=120;i++){
 const u=i/120*TAU+clock
 const v=point([cos(u)*(1.32+.12*j),sin(u)*(.25+j*.16)+.13*sin(u*3+clock),sin(u)*1.31])
 if(v[2]<0)c.moveTo(v[0],v[1]);else c.lineTo(v[0],v[1])
 if(i%14===0&&v[2]>.16){c.fillStyle='#fffbe1';c.fillRect(v[0]-2,v[1]-2,4,4)}
 }
 c.strokeStyle=hsv(h2,99,87,.84);c.lineWidth=1.7+j;c.stroke()
 }
}
export function atmosphere(c,w,t,dx,dy){
 const {has,h,h2,rand,phase}=w
 if(has('sky')){
 c.save();c.globalCompositeOperation='screen'
 for(let i=0;i<34;i++){
 c.beginPath()
 for(let x=0;x<=730;x+=10)c.lineTo(x,218+61*sin(x/146+phase+t*5)+i*(2.9+sin(x/75+t*5)))
 c.strokeStyle=hsv(157+3*i,97,64,.095);c.lineWidth=4;c.stroke()
 }
 c.restore()
 }
 if(has('wings'))for(let i=0;i<12;i++){
 const x=((rand(i)*900+t*480)%900)-75,y=178+rand(70+i)*321+30*sin(t*6+i),r=7+rand(i+41)*18
 const flap=sin(i+t*29)*r*.66
 path(c,[[x-r,y+flap],[x,y],[x+r,y+flap],[x,y+6]],'#19172e')
 }
 if(has('music'))for(let i=0;i<75;i++){
 const r=8+rand(i)*93*(.22+.78*abs(sin(t*37+i*.12)))
 c.fillStyle=hsv(h2+i,95,79,.8);c.fillRect(8+i*9.5,707-r,5,r)
 }
 const rain=has('storm'),fire=has('flame'),snow=has('frost')
 for(let j=0;j<140;j++){
 const z=(rand(j+117)+t*.46)%1, k=.38+z*1.17
 const x=360+(rand(j+39)*930-465)*k+dx*z*65+sin(j+t*6)*16
 const y=(rand(j+1200)*1470+1470+t*(rain?2130:snow?516:fire?-782:-181)+dy*z*62)%1470-153
 const r=k*k*(snow?3:1.4)
 c.fillStyle=fire?hsv(18+rand(j)*35,100,67,.86):'rgba(255,255,255,'+(.18+z*.71)+')'
 if(rain)path(c,[[x,y],[x-8*k,y+40*k],[x-6*k,y+40*k]],'#d0eaff92')
 else{c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 }
 if(has('sky')||has('neon')||fire){
 c.save();c.globalCompositeOperation='screen'
 for(let j=0;j<3;j++)halo(c,360+332*sin(t*6+phase+j*3),440+212*cos(t*6+phase+j),193,j?h:h2,.42)
 c.restore()
 }
}
