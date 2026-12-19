const looks=['Prism','Summit','Dune','Carbon','Pearl','Aurora']
const textures=new Map()
function texture(id){
if(textures.has(id))return textures.get(id)
const el=document.createElement('canvas');el.width=1680;el.height=1008
const b=el.getContext('2d');b.scale(3,3)
let seed=4732,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function gradient(g,colors){colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
const linear=(x,y,X,Y,...c)=>gradient(b.createLinearGradient(x,y,X,Y),c)
function flood(c){b.fillStyle=c;b.fillRect(0,0,560,336)}
function light(x,y,r,c){flood(gradient(b.createRadialGradient(x,y,0,x,y,r),[c,c.slice(0,7)+'00']))}
function disk(x,y,r,c){b.beginPath();b.arc(x,y,r,0,Math.PI*2);b.fillStyle=c;b.fill()}
function sheet(path,fill,edge,blur=0){
let p=new Path2D(path);p.lineTo(650,450);p.lineTo(-30,450);p.closePath()
b.save();b.fillStyle=fill;b.shadowBlur=blur;b.shadowColor=edge;b.fill(p);b.strokeStyle=edge;b.lineWidth=.6;b.stroke(p);b.restore()
}
if(id===0){
flood(linear(0,0,525,240,'#0e0e1e','#151136','#3031a5'))
light(555,10,250,'#936affbd');light(336,285,250,'#4234ffa8')
sheet('M-20 328 C370 230 297 42 590 -32',linear(310,60,450,205,'#171245','#4936bf','#bd73ff','#ffbaf0','#7639fc','#171357'),'#ffd9ff',32)
sheet('M-20 325 C267 280 384 99 590 -61',linear(305,90,465,243,'#1d1463','#815cf8','#f5d7ff','#748eff','#2d31d8','#0b0837'),'#eadcff',26)
sheet('M-20 306 C313 299 362 39 600 58',linear(311,113,445,284,'#15114e','#4b38e0','#908bff','#89eaff','#367aff','#2011ad','#0d0c39'),'#a0ecff',20)
sheet('M-30 304 C288 335 357 93 610 109',linear(402,130,530,290,'#100c40','#3923bd','#5f48ff','#baa7ff','#ffb4ec','#5d39db','#151238'),'#c2baff',22)
sheet('M-20 295 C290 375 370 124 610 178',linear(400,184,465,346,'#161043','#4c23c1','#8764ff','#6b6afa','#162896','#100b26'),'#c7acff',13)
sheet('M-20 285 C310 403 374 180 610 222',linear(480,220,510,340,'#1e144a','#5642de','#30328e','#131235'),'#9288ff',10)
flood(linear(0,160,442,235,'#0e0e1e','#0e0e20fa','#0e0d2066','#12113900'))
}
if(id===1||id===2){
let hot=id===2
flood(hot?linear(30,-30,275,345,'#591c21','#c95733','#ffab60','#ffe8b3'):linear(0,0,210,285,'#071932','#245595','#91c2f0','#ffd4bb'))
light(426,114,145,hot?'#ffbd64dc':'#fce5deab')
disk(426,114,hot?62:44,hot?'#fff2ba':'#fff9ec')
if(hot){
for(let i=0;i<7;i++){
let y=124+i*31,a=45*Math.sin(i*1.9)
sheet('M-20 '+y+' C210 '+(y-50)+' 360 '+(y+85+a)+' 620 '+(y-50+a),linear(400,y-30,415,y+85,['#ffc375','#ffa450','#fe8852','#e35a34','#ad392d','#842329','#531424'][i],['#d97236','#c14322','#9e3224','#772031','#531b29','#391627','#230f23'][i]),'#ffb87b85')
}
}else{
for(let j=0;j<6;j++){
let y=153+j*30,peak=[300,482,394,536,327,474][j],ridge=0
let p=new Path2D();p.moveTo(-5,360)
for(let k=-3;k<=568;k+=.8){
ridge=ridge*.95+(rand()-.5)*2.6
let Y=y+Math.min(76,Math.abs(k-peak)*.68)+ridge+7*Math.sin(k/13+j)+12*Math.cos(k/36+j)
p.lineTo(k,Y)
}
p.lineTo(568,360);b.fillStyle=linear(0,y,0,y+114,['#718bb4','#3961a0','#234d82','#153965','#0c2847','#08192f'][j],['#dfc5c5','#acb6d7','#6498c7','#467aa3','#31587b','#112448'][j]);b.fill(p)
}}
flood(linear(65,110,416,210,hot?'#370f20c9':'#02132d9c','#14071c00'))
}
if(id===3){
flood(linear(0,0,510,336,'#26272b','#08090b','#25262a'))
for(let i=0;i<165;i++){
let v=i/165
b.beginPath();b.moveTo(70+v*290,410);b.bezierCurveTo(340+v*200,260-v*270,360-v*200,95+v*205,620,-45+v*330)
b.strokeStyle=linear(220,72,506,322,'#111214','#6a6b70','#eeeeee','#69696e','#25262a','#9b9c9e','#16161a')
b.lineWidth=.85;b.globalAlpha=.36+.5*Math.pow(Math.cos(v*6),2);b.stroke()
}b.globalAlpha=1
}
if(id===4){
flood(linear(0,0,525,320,'#fdfaf7','#f4eef9','#ccdafa'))
for(let [x,y,r] of [[490,75,176],[371,271,99],[554,324,112]]){
disk(x,y,r,gradient(b.createRadialGradient(x-r*.27,y-r*.27,r*.04,x,y,r),['#ffffff','#fff9fa','#fde1eb','#dfccfd','#afa5e8','#92c4ff','#fff9f7']))
light(x+r*.53,y-r*.57,r*.59,'#ffffffdf')
light(x+r*.14,y+r*.73,r*.6,'#fef5a7a2')
}flood(linear(80,0,420,0,'#faf9ff','#f8f3fc00'))
}
if(id===5){
flood(linear(0,0,310,320,'#04141c','#083441','#095661'))
for(let i=0;i<440;i++)disk(rand()*560,rand()*277,rand()*.65,'#ffffff8a')
b.globalCompositeOperation='screen'
for(let x=0;x<570;x+=.75){
let y=170+55*Math.sin(x*.013)+22*Math.cos(x*.027)+rand()*2
b.strokeStyle=linear(x+50,-60,x,y,'#08297400','#115c9b44','#50ffc784','#5cffbd19')
b.lineWidth=1.6;b.beginPath();b.moveTo(x,y);b.lineTo(x+60,-60);b.stroke()
}
b.globalCompositeOperation='source-over'
flood(linear(0,150,360,150,'#031621ef','#07182500'))
for(let i=0;i<3;i++)sheet('M-12 '+(229+i*31)+' Q170 '+(305+i*26)+' 320 '+(235+i*32)+' T610 '+(218+i*43),['#0e454c','#0a303b','#061c27'][i],'#44a39733')
}
if(id!==4)flood(linear(0,222,0,336,'#09061200','#06071a75'))
let pixels=b.getImageData(0,0,1680,1008),d=pixels.data
for(let i=0;i<d.length;i+=4){let n=(rand()-.5)*(id===2?18:10);d[i]+=n;d[i+1]+=n;d[i+2]+=n}
b.putImageData(pixels,0,0);textures.set(id,el);return el
}
looks.push('Flare','Lagoon','Orchid','Custom')
const artwork=new Map()
async function getArt(i){
if(i<6)return texture(i)
if(!artwork.has(i))artwork.set(i,(async()=>{
let im=new Image(),src
if(i===9){
let data=await snapshotStore('get','my-card-art')
if(!data?.blob)throw Error('Choose your artwork again')
src=URL.createObjectURL(data.blob)
}else{
 const base=texture([0,2,5][i-6])
 const surface=document.createElement('canvas')
 surface.width=base.width
 surface.height=base.height
 const ctx=surface.getContext('2d')
 ctx.filter='hue-rotate('+[110,155,265][i-6]+'deg)'
 ctx.drawImage(base,0,0)
 return surface
}
try{im.src=src;await im.decode();return im}finally{if(i===9)URL.revokeObjectURL(src)}
})())
return artwork.get(i)
}
function paintArt(ctx,im,id,offset=50,zoom=100){
let W=560,H=336
ctx.fillStyle='#090a11';ctx.fillRect(0,0,W,H)
if(id<6){ctx.drawImage(im,0,0,W,H);return}
let custom=id===9,w=custom?316:W,x=W-w
let scale=Math.max(w/im.width,H/im.height)*zoom/100
let sw=w/scale,sh=H/scale
ctx.drawImage(im,(im.width-sw)*offset/100,(im.height-sh)*(custom?(state.cropY??38)/100:.5),sw,sh,x,0,w,H)
let fade=ctx.createLinearGradient(x,0,W,0)
fade.addColorStop(0,custom?'#090a11':'#00000015');fade.addColorStop(.48,custom?'#090a111a':'#0000002d');fade.addColorStop(.7,'#00000000')
ctx.fillStyle=fade;ctx.fillRect(x,0,w,H)
let base=ctx.createLinearGradient(0,214,0,H)
base.addColorStop(0,'transparent');base.addColorStop(1,'#000000b0')
ctx.fillStyle=base;ctx.fillRect(0,214,W,H-214)
}
function setupGallery(){
if(!Number.isInteger(state.finish)||state.finish<0||state.finish>=looks.length)state.finish=6
showGroup(state.finish>=6)
$('#ownArt').onchange=async e=>{
let file=e.target.files[0];e.target.value=''
if(!file)return
if(!['image/png','image/jpeg','image/webp','image/avif'].includes(file.type)){ $('#notice').textContent='Choose a PNG, JPEG, AVIF or WebP image.';return }
let src=URL.createObjectURL(file)
try{
let im=new Image();im.src=src;await im.decode()
let s=Math.min(1,2400/Math.max(im.width,im.height)),c=document.createElement('canvas')
c.width=Math.max(1,Math.round(s*im.width));c.height=Math.max(1,Math.round(s*im.height))
let b=c.getContext('2d');b.fillStyle='#090a11';b.fillRect(0,0,c.width,c.height);b.drawImage(im,0,0,c.width,c.height)
let blob=await new Promise(done=>c.toBlob(done,'image/jpeg',.94))
if(!blob)throw Error()
await snapshotStore('put','my-card-art',{blob})
artwork.delete(9);state.hasArt=true;state.cropX=50;state.cropY=38;state.zoom=100;showGroup(true);choose(9)
}catch{$('#notice').textContent='Unable to save this image. Try a smaller JPEG or PNG.'}
finally{URL.revokeObjectURL(src)}
}
}
function showGroup(fan){
$('#fan').setAttribute('aria-pressed',String(fan));$('#classic').setAttribute('aria-pressed',String(!fan))
$('#gallery').classList.toggle('fan',fan)
$('#artTools').hidden=!fan
let ids=fan?[6,7,8]:[0,1,2,3,4,5]
$('#gallery').innerHTML=ids.map(i=>'<button type="button" data-design="'+i+'" aria-pressed="'+(i===state.finish)+'" onclick="choose('+i+')" aria-label="'+looks[i]+'"><canvas width="'+(fan?240:270)+'" height="'+(fan?270:162)+'"></canvas>'+looks[i]+'</button>').join('')
document.querySelectorAll('#gallery canvas').forEach(async(c,j)=>{
let i=ids[j]
try{
let im=await getArt(i),b=c.getContext('2d')
if(fan){let sw=im.height*c.width/c.height;b.drawImage(im,Math.min(im.width-sw,im.width*.77-sw/2),0,sw,im.height,0,0,c.width,c.height)}
else b.drawImage(im,0,0,c.width,c.height)
}catch{c.closest('button').disabled=true}
})
updateSelection()
}
function updateSelection(){
document.querySelectorAll('#gallery button').forEach(button=>button.setAttribute('aria-pressed',+button.dataset.design===state.finish))
$('#custom').hidden=!state.hasArt
$('#custom').setAttribute('aria-pressed',state.finish===9)
$('#adjust').hidden=state.finish!==9
$('#uploadLabel').textContent=state.hasArt?'Replace image':'Use your own'
}
function adjustArt(){
let initial=[state.cropX??50,state.cropY??38,state.zoom??100]
modal('Position artwork','<canvas id="artPreview" width="800" height="1200"></canvas>'+['Horizontal','Vertical','Zoom'].map((label,i)=>'<label>'+label+'<input type="range" min="'+(i===2?100:0)+'" max="'+(i===2?230:100)+'" value="'+initial[i]+'"></label>').join('')+'<p>Saved only in this browser.</p>',()=>true,'Done')
let canvas=$('#artPreview'),inputs=Array.from(dialog.querySelectorAll('input')),committed=false
function preview(){
[state.cropX,state.cropY,state.zoom]=inputs.map(t=>+t.value)
card().then(()=>canvas.getContext('2d').drawImage($('#worth'),0,0,800,1200))
}
inputs.forEach(i=>i.oninput=preview)
dialog.querySelector('form').addEventListener('submit',()=>{committed=true})
dialog.addEventListener('close',()=>{if(!committed){[state.cropX,state.cropY,state.zoom]=initial;card()}},{once:true})
preview()
}
function choose(i){if(!Number.isInteger(i)||i<0||i>=looks.length)return;state.finish=i;localStorage.setItem('linkworth-v1',JSON.stringify(state));card()}
const glyphs=new Map()
function logo(n){
if(!Object.hasOwn(icons,n)||!icons[n])return Promise.resolve(null)
if(!glyphs.has(n))glyphs.set(n,new Promise(done=>{let im=new Image();im.onload=()=>done(im);im.onerror=()=>done(null);im.src='icons/'+icons[n]+'.svg'}))
return glyphs.get(n)
}
const CARD_WIDTH=400, CARD_HEIGHT=600, CARD_SCALE=3
let revision=0
function cardData(){
 const estimate=portfolio(),accounts=new Map()
 for(const x of state.items){
   const item=accounts.get(x.n)||{name:x.n,amount:0,available:false}
   if(!x.preview){
     item.available=true
     item.amount+=(estimate.q.find(q=>q.x===x)?.contribution||0)*(state.deals||1)
   }
   accounts.set(x.n,item)
 }
 const platforms=[...accounts.values()].sort((a,b)=>Number(b.available)-Number(a.available)||b.amount-a.amount)
 return {id:Number.isInteger(state.finish)&&state.finish>=0&&state.finish<looks.length?state.finish:0,
   currency:state.currency,name:state.name||'My profile',price:onlyPreview()||!state.items.length?'—':money(estimate.mid),
   shot:state.items.some(x=>x.shot||(x.n==='X'&&xSample(x))),partial:state.items.some(x=>x.reachOnly||x.preview),transparent:!!state.transparentCard,platforms,cropX:state.cropX??50,cropY:state.cropY??38,zoom:state.zoom||100,
   amounts:platforms.map(p=>p.available?money(p.amount):'—')}
}
let wordmarkImage
function brandMark(){
 if(!wordmarkImage)wordmarkImage=new Promise(resolve=>{
  const image=new Image()
  image.onload=()=>resolve(image)
  image.onerror=()=>resolve(null)
  image.src='brand/mark.svg'
 })
 return wordmarkImage
}
async function paintWorthCard(canvas,data){
 let bg
 try{bg=await getArt(data.id)}catch{bg=texture(0)}
 const [mark,icons]=await Promise.all([brandMark(),Promise.all(data.platforms.slice(0,3).map(p=>logo(p.name)))])
 const b=canvas.getContext('2d'),W=CARD_WIDTH,H=CARD_HEIGHT
 canvas.width=W*CARD_SCALE;canvas.height=H*CARD_SCALE
 b.setTransform(CARD_SCALE,0,0,CARD_SCALE,0,0)
 b.beginPath();b.roundRect(0,0,W,H,24);b.clip()
 const scale=Math.max(W/bg.width,410/bg.height)*(data.id===9?data.zoom/100:1)
 const sw=W/scale,sh=410/scale
 const cx=data.id===9?data.cropX/100:data.id>=6?.75:.65
 const cy=data.id===9?data.cropY/100:.28
 if(!data.transparent){b.fillStyle='#080808';b.fillRect(0,0,W,H)}
 b.drawImage(bg,(bg.width-sw)*cx,(bg.height-sh)*cy,sw,sh,0,0,W,410)
 const shade=b.createLinearGradient(0,0,0,460)
 shade.addColorStop(0,'#05050555');shade.addColorStop(.30,'#08080800')
 shade.addColorStop(.59,'#08080810');shade.addColorStop(.8,data.transparent?'#080808a0':'#080808d9');shade.addColorStop(1,data.transparent?'#08080870':'#080808')
 b.fillStyle=shade;b.fillRect(0,0,W,460)
 if(data.transparent){b.fillStyle='#08080870';b.fillRect(0,460,W,H-460)}
 const line=b.createLinearGradient(0,0,W,H)
 line.addColorStop(0,'#ffffffb0');line.addColorStop(.4,'#ffffff18');line.addColorStop(.8,'#d0d0d070');line.addColorStop(1,'#ffffff36')
 b.strokeStyle=line;b.lineWidth=1;b.beginPath();b.roundRect(5,5,W-10,H-10,22);b.stroke()
 function txt(str,x,y,size,weight=500,alpha=1,max=344,align='left'){
   b.save();b.globalAlpha=alpha;b.textAlign=align;b.font=weight+' '+size+'px Inter,system-ui,sans-serif';b.fillStyle='#fff';b.letterSpacing=(-size*.025)+'px'
   while(b.measureText(str).width>max&&size>9){size--;b.font=weight+' '+size+'px Inter,system-ui,sans-serif'}
   b.fillText(str,x,y,max);b.restore()
 }
 if(mark)b.drawImage(mark,20,18,30,30)
 else{
   b.fillStyle='#F2F2F2';b.beginPath();b.roundRect(20,18,30,30,8);b.fill()
   b.fillStyle='#A1A1A1';b.beginPath();b.roundRect(25,24,5,5,2);b.fill()
   b.fillStyle='#171717';b.beginPath();b.roundRect(25,35,5,7,2);b.roundRect(32,31,5,11,2);b.roundRect(39,24,5,18,2);b.fill()
 }
 txt('Socialworth',58,39,15,670)

 b.save();b.fillStyle='#0000002c';b.strokeStyle='#ffffffb0';b.lineWidth=1;b.beginPath();b.arc(359,34,16,0,Math.PI*2);b.fill();b.stroke();b.restore()
 txt(symbol(data.currency),359,39,15,650,1,25,'center')
 txt(data.name,25,397,27,650,1,350)
 txt('ESTIMATED MONTHLY WORTH',26,424,10,650,.62,248)
 if(data.partial)txt(data.shot?'SCREENSHOT EST.':'PARTIAL DATA',374,424,9,600,.57,110,'right')
 txt(data.price,23,484,61,690,1,354)
 b.fillStyle='#ffffff32';b.fillRect(26,504,348,1)
 const visible=data.platforms.slice(0,3);const gap=8,width=(348-gap*(visible.length-1))/Math.max(1,visible.length)
 visible.forEach((platform,i)=>{
   const x=26+i*(width+gap),y=518
   b.fillStyle='#ffffff0b';b.strokeStyle='#ffffff26';b.lineWidth=.8;b.beginPath();b.roundRect(x,y,width,49,9);b.fill();b.stroke()
   if(icons[i]){
     const layer=document.createElement('canvas');layer.width=51;layer.height=51
     const ctx=layer.getContext('2d');ctx.drawImage(icons[i],0,0,51,51);ctx.globalCompositeOperation='source-in';ctx.fillStyle='#fff';ctx.fillRect(0,0,51,51)
     b.drawImage(layer,x+9,y+9,15,15)
   }else txt(platform.name[0],x+9,y+20,12,650)
   txt(platform.name,x+29,y+19,10,500,.7,width-36)
   txt(data.amounts[i],x+9,y+39,16,640,1,width-18)
 })
 if(!visible.length)txt('ADD A PUBLIC PROFILE',26,547,11,600,.65)
 if(data.platforms.length>3)txt('+'+(data.platforms.length-3)+' more platforms',374,585,9,550,.62,160,'right')
}
async function card(){
 const current=++revision,data=cardData()
 updateSelection()
 const canvas=document.createElement('canvas')
 await paintWorthCard(canvas,data)
 if(current!==revision)return
 const el=$('#worth')
 el.width=canvas.width;el.height=canvas.height
 el.getContext('2d').drawImage(canvas,0,0)
 const caption=document.getElementById('cardCaption');if(caption)caption.textContent=state.demo?'Sample card':(data.shot?'Screenshot estimate':data.partial?'Partial public data':'Public activity estimate')
 el.setAttribute('aria-label',data.name+', estimated monthly worth '+data.price+' '+data.currency+', '+data.platforms.map(x=>x.name).join(', '))
}
async function exportWorth(){
 await document.fonts.ready
 const data=cardData(),canvas=document.createElement('canvas')
 await paintWorthCard(canvas,data)
 return {canvas,data}
}
function saveBlob(blob,name){
 const anchor=document.createElement('a'),url=URL.createObjectURL(blob)
 anchor.href=url;anchor.download=name;document.body.append(anchor);anchor.click();anchor.remove()
 setTimeout(()=>URL.revokeObjectURL(url),60000)
}
async function saveStill(){
 try{const {canvas,data}=await exportWorth();const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error();saveBlob(blob,'Socialworth-'+looks[data.id]+'.png')}
 catch{$('#notice').textContent='Card download failed. Try another style.'}
}
function autoUnit(){
let zone=Intl.DateTimeFormat().resolvedOptions().timeZone
if(['Asia/Calcutta','Asia/Kolkata'].includes(zone))return 'INR'
let region=new Intl.Locale(navigator.language).maximize().region
let table={US:'USD',IN:'INR',GB:'GBP',AU:'AUD',NZ:'NZD',BR:'BRL',CA:'CAD',CH:'CHF',LI:'CHF',CN:'CNY',CZ:'CZK',DK:'DKK',HK:'HKD',HU:'HUF',ID:'IDR',IL:'ILS',IS:'ISK',JP:'JPY',KR:'KRW',MX:'MXN',MY:'MYR',NO:'NOK',PH:'PHP',PL:'PLN',RO:'RON',SE:'SEK',SG:'SGD',TH:'THB',TR:'TRY',ZA:'ZAR'}
if('AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK MC AD SM VA'.split(' ').includes(region))return 'EUR'
if('BJ BF CI GW ML NE SN TG'.split(' ').includes(region))return 'XOF'
if('CM CF TD CG GQ GA'.split(' ').includes(region))return 'XAF'
let code=table[region]||Object.keys(fx.rates).find(c=>c.slice(0,2)===region)
return code&&fx.rates[code]?code:'USD'
}
function symbol(c){return new Intl.NumberFormat('en',{style:'currency',currency:c,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(x=>x.type==='currency').value}
function currency(){
let codes=[...new Set(['USD','EUR','INR','GBP',...Intl.supportedValuesOf('currency')])],names=new Intl.DisplayNames(['en'],{type:'currency'})
modal('Currency','<label>Show prices in<select name="code"><option value="auto">Automatic · '+autoUnit()+'</option>'+codes.map(c=>'<option value="'+c+'" '+(state.unitMode!=='auto'&&c===state.currency?'selected':'')+'>'+(symbol(c)===c?'':symbol(c)+' ')+c+' · '+names.of(c)+'</option>').join('')+'</select></label><p id="hint"></p><label id="rateBox">Units per US dollar<input name="rate" required type="number" step="any" min="0.0000001" max="100000000"></label>',d=>{
state.unitMode=d.code==='auto'?'auto':'fixed';state.currency=d.code==='auto'?autoUnit():d.code;state.manual=d.rate&&+d.rate!==fx.rates[state.currency]?+d.rate:null
},'Apply')
let s=$('dialog select'),input=$('[name=rate]')
s.onchange=()=>{let auto=s.value==='auto',c=auto?autoUnit():s.value,r=fx.rates[c]
$('#rateBox').hidden=input.disabled=auto||c==='USD'
input.value=(!auto&&state.currency===c&&state.manual)||r||''
$('#hint').textContent=auto?'Based on your browser region.':c==='USD'?'US dollar':r?'Frankfurter · '+rateDate(c):'Enter a conversion rate.'}
s.onchange()
}

const rateDates={}
function rateDate(c){return rateDates[c]||fx.date}
function mergeRates(list){
for(let {quote,rate,date,base} of list)if(base==='USD'&&/^[A-Z]{3}$/.test(quote)&&quote!=='USD'&&Number.isFinite(rate)&&rate>0&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&(!fx.rates[quote]||date>=rateDate(quote))){
fx.rates[quote]=rate;rateDates[quote]=date
}
}
function foil(){
 return '<defs><linearGradient id="foil"><stop stop-color="#d5d5d5" stop-opacity="0"/><stop offset=".42" stop-color="#eeeeee" stop-opacity=".09"/><stop offset=".54" stop-color="white" stop-opacity=".23"/><stop offset=".62" stop-color="#dddddd" stop-opacity=".09"/><stop offset="1" stop-color="#c8c8c8" stop-opacity="0"/></linearGradient></defs><g transform="skewX(-23)"><rect x="-390" width="345" height="600" fill="url(#foil)"><animateTransform attributeName="transform" type="translate" values="0 0;1100 0;1100 0" keyTimes="0;.68;1" dur="5s" repeatCount="indefinite"/></rect></g>'+Array.from({length:19},(_,i)=>'<circle cx="'+(18+i*139%364)+'" cy="'+(110+i*61%214)+'" r="'+(.55+i%4*.3)+'" fill="white" opacity="0"><animate attributeName="opacity" values="0;.8;0;0" dur="5s" begin="-'+(i*.73%5)+'s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="translate" from="0 0" to="12 -56" dur="5s" begin="-'+(i*.73%5)+'s" repeatCount="indefinite"/></circle>').join('')
}
async function downloadCard(){
 try{
   const {canvas,data}=await exportWorth(),image=canvas.toDataURL('image/png')
   const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1200" height="1800" viewBox="0 0 400 600"><title>Socialworth animated card</title><defs><clipPath id="cardClip"><rect width="400" height="600" rx="24"/></clipPath></defs><g clip-path="url(#cardClip)"><image width="400" height="600" xlink:href="'+image+'"/>'+foil()+'</g></svg>'
   saveBlob(new Blob([svg],{type:'image/svg+xml;charset=utf-8'}),'Socialworth-'+looks[data.id]+'-animated.svg')
 }catch{$('#notice').textContent='Animated download failed. Try Save PNG.'}
}

{
 const piece=document.getElementById('piece')
 piece.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 400 600">'+foil()+'</svg>')
 piece.onpointermove=e=>{
 if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
 let b=piece.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height
 piece.style.transform='perspective(950px) rotateY('+((x-.5)*12)+'deg) rotateX('+((.5-y)*10)+'deg) scale(1.018)'
 piece.style.setProperty('--spot',x*100+'% '+y*100+'%')
 }
 piece.onpointerleave=()=>piece.style.transform=''
}
