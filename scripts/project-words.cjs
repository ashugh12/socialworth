// Generate a compact semantic index from word2vec-wordlist 1.0.13 (Apache-2.0).
const list=require(process.argv[2])
const groups={
 sea:'ocean sea beach water wave lake marine coast ship boat island sailing shore swimming waves river underwater surf',
 peak:'mountain mountains cliff rocky hills rocks valley hiking highland alpine volcano climbing',
 woods:'jungle garden forest woods trees nature tree wildlife tropical parks plant grass green wild',
 sand:'desert sand hot dry egypt arabian dust stone dunes',
 space:'space planet moon galaxy planets universe star science stars rocket astronomy solar cosmic nasa earth satellite',
 frost:'winter frozen ice glacier arctic snow cold ski skiing alaska north polar',
 sun:'sunset sunrise dawn morning summer sunny warm evening yellow orange daylight',
 city:'building road architecture modern buildings town downtown street skyscraper tower york london urban industrial city',
 storm:'weather storm rain thunder lightning wind hurricane flood clouds rainy sky',
 flame:'war fire heat burning burn explosion energy blood hell red',
 gem:'diamond diamonds rich luxury gold silver jewelry glass ring crystal precious royal king queen metal',
 flower:'flowers flower rose love beautiful pink pretty cute romantic beauty wedding heart romance',
 neon:'digital technology computers computer software computing gaming data electronic network games internet tech science future',
 music:'music song rock band jazz audio guitar musical concert dance piano album sound rhythm singing',
 arena:'football soccer sports basketball sport team champion goal match players player stadium league tournament championship',
 dream:'dream dreams soft quiet calm peace peaceful slow sleep relaxing silence',
 night:'midnight night dark black shadow evening darkness horror death scary',
 fast:'fast speed race cars racing running running car engine motor driving drive rapid power speed',
 wings:'flying flight wings sky bird birds eagle fly plane air aircraft aviation'
}
const normal=a=>{let m=Math.hypot(...a)||1;return Array.from(a,v=>v/m)}
let words={}
for(const [word,str] of Object.entries(list)){
 const b=Buffer.from(str,'hex')
 if(b.length===1200&&/^[a-z]{3,}$/i.test(word))words[word.toLowerCase()]=normal(new Float32Array(b.buffer,b.byteOffset,300))
}
const centers=Object.entries(groups).map(([k,terms])=>{
 const vs=terms.split(' ').map(w=>words[w]).filter(Boolean)
 return [k,normal(Array.from({length:300},(_,j)=>vs.reduce((n,v)=>n+v[j],0)))]
})
const index={}
for(const [w,v] of Object.entries(words)){
 const scores=centers.map(([k,u])=>[k,Math.round(u.reduce((s,val,j)=>s+val*v[j],0)*100)]).sort((a,b)=>b[1]-a[1])
 if(scores[0][1]>=24)index[w]=scores.slice(0,2).flat()
}
require('fs').writeFileSync('creator/lexicon.js','// Derived from word2vec-wordlist 1.0.13 (Apache 2.0), see word2vec-license.txt.\nexport default '+JSON.stringify(index)+'\n')
console.log(Object.keys(index).length, "word projections")
