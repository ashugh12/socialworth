// Original synthesized soundtracks, also used for the in-browser audition.
export const soundtracks={
 cinematic:{name:'Cinematic',bpm:128,root:110,progression:[0,-5,3,-2],melody:[0,7,12,15,12,7,19,15],wave:'triangle',kick:[0,4,6],cutoff:2200},
 neon:{name:'Neon synth',bpm:116,root:123.47,progression:[0,-3,-5,-2],melody:[12,7,12,19,15,12,7,10],wave:'sawtooth',kick:[0,4],cutoff:1450},
 club:{name:'Club energy',bpm:134,root:98,progression:[0,0,-5,-2],melody:[0,12,7,12,3,15,7,19],wave:'square',kick:[0,2,4,6],cutoff:1700},
 arcade:{name:'Arcade',bpm:148,root:130.81,progression:[0,3,-5,-2],melody:[0,4,7,12,19,12,7,4],wave:'square',kick:[0,3,4],cutoff:3200}
}
export function cinematicScore(audio,destination,seconds,{seed=0,cardStart=0,cardSpan=seconds,socialSpan=0,track='cinematic'}={}){
 const tune=soundtracks[track]||soundtracks.cinematic
 const start=audio.currentTime+.025,end=start+seconds
 const beat=60/tune.bpm,step=beat/2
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
 function voice(time,duration,volume,make,pan=0,attack=.012){
  const length=Math.min(duration,end-time-.015)
  if(length<.025||time<start)return
  const env=audio.createGain(),node=make(length)
  env.gain.setValueAtTime(.0001,time)
  env.gain.exponentialRampToValueAtTime(volume,time+Math.min(attack,length*.35))
  env.gain.exponentialRampToValueAtTime(.0001,time+length)
  node.output.connect(env)
  if(audio.createStereoPanner){const stereo=audio.createStereoPanner();stereo.pan.value=pan;env.connect(stereo).connect(master)}else env.connect(master)
  node.source.start(time);node.source.stop(time+length)
 }
 function synth(time,freq,target,duration,volume,type='sine',pan=0){
  voice(time,duration,volume,len=>{
   const o=audio.createOscillator();o.type=type;o.frequency.setValueAtTime(freq,time)
   o.frequency.exponentialRampToValueAtTime(target,time+len*.65)
   if(type==='sawtooth'||type==='square'){
    const filter=audio.createBiquadFilter();filter.type='lowpass';filter.frequency.value=tune.cutoff;filter.Q.value=.7
    o.connect(filter);return {source:o,output:filter}
   }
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
 const root=tune.root*2**(((seed%3)-1)/12),pattern=tune.melody
 const hz=n=>root*2**(n/12)
 function pad(time,freq,duration,pan){
  voice(time,duration,.045,len=>{
   const o=audio.createOscillator(),filter=audio.createBiquadFilter()
   o.type='sawtooth';o.frequency.value=freq;filter.type='lowpass';filter.frequency.value=650;filter.Q.value=.4
   o.connect(filter);return {source:o,output:filter}
  },pan,.18)
 }
 for(let i=0;start+i*step<end-.06;i++){
  const t=start+i*step,bar=Math.floor(i/8),chord=tune.progression[bar%4]
  if(tune.kick.includes(i%8)){synth(t,155,43,.27,.68);synth(t,hz(chord-12)/2,hz(chord-12)/2,.24,.28)}
  if(i%8===2||i%8===6){
   hiss(t,.15,.27,1700,850,.08);synth(t,210,110,.11,.13,'triangle')
  }
  hiss(t,i%2 ? .055 : .09,i%2 ? .075 : .11,6800,3600,i%2 ? .55 : -.45)
  if(i%4===3)hiss(t+step*.5,.04,.055,8500,5100,-.55)
  const note=hz(chord+pattern[(i+seed%8)%8])
  synth(t,note,note,step*.75,.14,tune.wave,i%2 ? .35 : -.35)
  // A quieter delayed octave adds a stereo echo to the melody.
  if(i%2===0)synth(t+step*.75,note*2,note*2,step*.65,.038,'sine',i%4 ? -.7 : .7)
  if(i%2===1)synth(t,hz(chord-12),hz(chord-12),step*.72,.13,'triangle')
  if(i%8===0){
   for(const interval of [0,7,12]){
    const f=hz(chord+interval)/2
    synth(t,f,f,beat*1.65,.055,'sine',interval===7 ? .4 : -.3)
    pad(t,f*2,beat*3.5,interval===7 ? .65 : -.55)
   }
   if(bar%4===0)hiss(t,.7,.09,8500,2600,.45)
  }
  if(i%16===15){hiss(t,.09,.16,2200,900,-.3);synth(t,310,130,.09,.1,'triangle')}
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
