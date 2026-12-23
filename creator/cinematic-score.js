// Original synthesized score. The only output is the recording's audio track.
export function cinematicScore(audio,destination,seconds,{seed=0,cardStart=0,cardSpan=seconds,socialSpan=0}={}){
 const start=audio.currentTime+.025,end=start+seconds
 const bpm=128+seed%9*2,beat=60/bpm,step=beat/2
 const master=audio.createGain(),limit=audio.createDynamicsCompressor()
 limit.threshold.value=-15;limit.knee.value=12;limit.ratio.value=5
 limit.attack.value=.004;limit.release.value=.16
 master.gain.setValueAtTime(.0001,start)
 master.gain.exponentialRampToValueAtTime(.72,start+.08)
 master.gain.setValueAtTime(.72,Math.max(start+.08,end-.55))
 master.gain.exponentialRampToValueAtTime(.0001,end)
 master.connect(limit).connect(destination)
 const noise=audio.createBuffer(1,audio.sampleRate,audio.sampleRate)
 const samples=noise.getChannelData(0)
 let state=(seed>>>0)||23791
 for(let i=0;i<samples.length;i++){state=(Math.imul(1664525,state)+1013904223)>>>0;samples[i]=(state/2147483648)-1}
 function voice(time,duration,volume,make,pan=0){
  const length=Math.min(duration,end-time-.015)
  if(length<.025||time<start)return
  const env=audio.createGain(),node=make(length)
  env.gain.setValueAtTime(.0001,time)
  env.gain.exponentialRampToValueAtTime(volume,time+Math.min(.012,length*.18))
  env.gain.exponentialRampToValueAtTime(.0001,time+length)
  node.output.connect(env)
  if(audio.createStereoPanner){const stereo=audio.createStereoPanner();stereo.pan.value=pan;env.connect(stereo).connect(master)}else env.connect(master)
  node.source.start(time);node.source.stop(time+length)
 }
 function synth(time,freq,target,duration,volume,type='sine',pan=0){
  voice(time,duration,volume,len=>{
   const o=audio.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,time)
   o.frequency.exponentialRampToValueAtTime(target,time+len*.65)
   return {source:o,output:o}
  },pan)
 }
 function hiss(time,duration,volume,low,high,pan=0,rise=false){
  voice(time,duration,volume,len=>{
   const source=audio.createBufferSource(),filter=audio.createBiquadFilter()
   source.buffer=noise;source.loop=true;filter.type='bandpass';filter.Q.value=.7
   filter.frequency.setValueAtTime(low,time)
   filter.frequency.exponentialRampToValueAtTime(high,time+len*.9)
   source.connect(filter)
   if(rise){
    const swell=audio.createGain();swell.gain.setValueAtTime(.05,time)
    swell.gain.exponentialRampToValueAtTime(1,time+len*.85)
    filter.connect(swell);return {source,output:swell}
   }
   return {source,output:filter}
  },pan)
 }
 const root=[110,123.47,130.81,98][seed%4],pattern=[0,7,12,15,12,7,19,15]
 const hz=n=>root*2**(n/12)
 for(let i=0;start+i*step<end-.06;i++){
  const t=start+i*step,bar=Math.floor(i/8),chord=[0,-5,3,-2][bar%4]
  if(i%4===0){synth(t,155,43,.27,.68);synth(t,root/2,root/2,.24,.28)}
  if(i%8===2||i%8===6){
   hiss(t,.15,.27,1700,850,.08);synth(t,210,110,.11,.13,'triangle')
  }
  hiss(t,i%2 ? .055 : .09,i%2 ? .075 : .11,6800,3600,i%2 ? .55 : -.45)
  const note=hz(chord+pattern[(i+seed%8)%8])
  synth(t,note,note,.19,.12,'triangle',i%2 ? .35 : -.35)
  if(i%8===0){
   for(const interval of [0,7,12])synth(t,hz(chord+interval)/2,hz(chord+interval)/2,beat*1.65,.055,'sine',interval===7 ? .4 : -.3)
  }
 }
 // Accent the same cuts used by the camera, including the reveal and close-up.
 const cuts=[0,.18,.35,.52,.67,.82].map(f=>cardStart+f*cardSpan+(f>.62?socialSpan:0))
 if(socialSpan)for(let s=0;s<socialSpan;s+=5)cuts.push(cardStart+.62*cardSpan+s)
 for(const cut of cuts){
  const hit=start+cut
  if(hit>=end-.12)continue
  if(cut>0)hiss(Math.max(start,hit-.34),.34,.17,500,5200,cut%2>1 ? .55 : -.55,true)
  synth(hit,95,34,.38,.42)
  hiss(hit,.22,.18,3200,700,.2)
 }
}
