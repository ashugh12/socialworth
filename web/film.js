import { torus, transform } from './higgsfield.mjs'

const filmDialog = document.querySelector('#filmDialog')
const screen = document.querySelector('#filmScreen')
const status = document.querySelector('#filmStatus')
const ready = document.querySelector('#filmReady')
const mesh = torus(1, 0.048, {segments: 64, sides: 8})
const duration = 6000
let revisionId = 0
let recording
let videoUrl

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

function frame(ctx,card,hue,t){
  const phase=2*Math.PI*t
  const reveal=1-Math.pow(1-Math.min(1,t*4),4)
  ctx.save()
  ctx.translate(360,640)
  const glow=ctx.createRadialGradient(0,0,80,0,0,740)
  glow.addColorStop(0,'hsl('+hue+' 86% 44%)')
  glow.addColorStop(1,'#07070e')
  ctx.fillStyle=glow
  ctx.fillRect(-360,-640,720,1280)
  for(let i=1;i<82;i++){
    const x=((i*317)%720)-360
    const y=((i*541+1280-t*1280)%1280)-640
    ctx.fillStyle='rgba(255,255,255,'+(.43+.37*Math.sin(i+phase))+')'
    ctx.fillRect(x,y,1+i%3,1+i%3)
  }
  const faces=orbit(phase*15-40,35+15*Math.sin(phase),460)
  ctx.lineWidth=1.2
  paintRing(ctx,faces,hue,false)
  ctx.save()
  ctx.translate(0,90*(1-reveal)+10*Math.sin(phase))
  ctx.rotate((1-reveal)*-.32+.023*Math.sin(phase))
  const scale=.38+.62*reveal
  ctx.scale(scale,scale)
  ctx.shadowColor='#000b'
  ctx.shadowBlur=48
  ctx.drawImage(card,-290,-435,580,870)
  ctx.shadowBlur=0
  ctx.beginPath()
  ctx.roundRect(-290,-435,580,870,40)
  ctx.clip()
  const x=1800*t-680
  const sheen=ctx.createLinearGradient(x-150,0,x+100,-80)
  sheen.addColorStop(0,'#ffffff00')
  sheen.addColorStop(.5,'#ffffff38')
  sheen.addColorStop(1,'#ffffff00')
  ctx.fillStyle=sheen
  ctx.fillRect(-290,-435,580,870)
  ctx.restore()
  if(t<.26){
    ctx.globalAlpha=Math.min(1,(.26-t)*10)
    paintRing(ctx,faces,hue,true)
    ctx.globalAlpha=1
  }
  ctx.textAlign='center'
  ctx.fillStyle='#ffffff'
  ctx.font='bold 36px Inter,sans-serif'
  ctx.fillText('Socialworth',0,-512)
  ctx.font='italic 46px Instrument,Georgia,serif'
  ctx.fillText('Your social worth is your networth.',0,533,650)
  ctx.restore()
}

function recordFilm(canvas,card,hue,job){
  const mimeType=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp9','video/webm'].find(type=>MediaRecorder.isTypeSupported(type))
  if(!mimeType)throw Error('Unsupported format')
  const stream=canvas.captureStream(30)
  const ctx=canvas.getContext('2d')
  return new Promise((resolve,reject)=>{
    const chunks=[]
    let animation
    const recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5500000})
    recording=recorder
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    recorder.onerror=()=>reject(Error('Recording failed'))
    recorder.onstop=()=>{
      cancelAnimationFrame(animation)
      const type=recorder.mimeType.split(';')[0]
      if(!chunks.length)return reject(Error('Empty video'))
      resolve(new File(chunks,'Socialworth.'+(type==='video/mp4'?'mp4':'webm'),{type}))
    }
    const start=performance.now()
    recorder.start()
    function tick(){
      if(recorder.state==='inactive'||job!==revisionId)return
      const t=Math.min(1,(performance.now()-start)/duration)
      frame(ctx,card,hue,t)
      status.textContent='Creating your video · '+Math.round(t*100)+'%'
      if(t<1)animation=requestAnimationFrame(tick)
      else recorder.stop()
    }
    tick()
  }).finally(()=>stream.getTracks().forEach(track=>track.stop()))
}

document.querySelector('#closeFilm').onclick=()=>filmDialog.close()
filmDialog.onclose=()=>{
  revisionId++
  if(recording?.state==='recording')recording.stop()
  if(videoUrl)URL.revokeObjectURL(videoUrl)
  screen.replaceChildren()
  ready.hidden=true
  document.querySelector('#downloadFilm').onclick=null
  document.querySelector('#shareFilm').onclick=null
}
document.querySelector('#makeFilm').onclick=async()=>{
  const job=++revisionId
  const canvas=document.createElement('canvas')
  canvas.width=720
  canvas.height=1280
  screen.replaceChildren(canvas)
  status.textContent='Preparing your card…'
  filmDialog.showModal()
  try{
    await document.fonts.ready
    const data=cardData()
    // Use abstract artwork for the sports edition in motion exports.
    const card=document.createElement('canvas')
    await paintWorthCard(card,data)
    if(job!==revisionId)return
    const hue=Array.from(data.name).reduce((h,c)=>(h*31+c.codePointAt(0))%360,data.id*23)
    const file=await recordFilm(canvas,card,hue,job)
    if(job!==revisionId)return
    const video=document.createElement('video')
    videoUrl=URL.createObjectURL(file)
    video.src=videoUrl
    video.muted=true
    video.loop=true
    video.playsInline=true
    video.controls=true
    screen.replaceChildren(video)
    video.play().catch(()=>{})
    status.textContent='Ready · 6 seconds · 720 × 1280'
    document.querySelector('#downloadFilm').onclick=()=>saveBlob(file,file.name)
    const share=document.querySelector('#shareFilm')
    share.hidden=!navigator.canShare?.({files:[file]})
    share.onclick=async()=>{
      try{await navigator.share({files:[file],title:'My Socialworth card'})}
      catch(error){if(error.name!=='AbortError')status.textContent='Save the video to share it from your device.'}
    }
    ready.hidden=false
  }catch{
    if(job===revisionId)status.textContent='Video recording unavailable here. Open Studio to save an animated card.'
  }
}
