// Browser-only screen observation. No frames or OCR text are uploaded.
// FrameGate attribution: Copyright (c) 2026 Freefall contributors (MIT).
// License: ./licenses/freefall-MIT.txt
const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
const labels={impressions:'impressions',engagementRate:'engagement rate',interactions:'engagements',profileVisits:'profile visits',replies:'replies',likes:'likes',reposts:'reposts',bookmarks:'bookmarks',shares:'shares'}
export const requiredXMetrics=['impressions','interactions','likes','replies','reposts']
const required=requiredXMetrics
export function ocrWords(tsv){
 return String(tsv||'').split('\n').slice(1).map(line=>line.split('\t')).filter(c=>c[0]==='5'&&Number(c[10])>=40&&c[11]?.trim()).map(c=>({text:c[11].trim(),x:Number(c[6]),y:Number(c[7]),w:Number(c[8]),h:Number(c[9])})).filter(w=>w.w>0&&w.h>0)
}
function sameLine(a,b){return Math.abs((a.y+a.h/2)-(b.y+b.h/2))<=Math.max(a.h,b.h)*.55}
function nextWord(words,word){return words.filter(w=>w!==word&&sameLine(w,word)&&w.x>=word.x+word.w*.8&&w.x-(word.x+word.w)<word.h*3).sort((a,b)=>a.x-b.x)[0]}
function labelOf(words,label){
 const parts=label.split(' ')
 return words.filter(w=>w.text.toLowerCase()===parts[0]).filter(w=>parts.length===1||nextWord(words,w)?.text.toLowerCase()===parts[1])
}
function number(text,percent=false){
 const match=String(text).match(/^([\d,]+(?:\.\d+)?)\s*([KMB%]?)$/i)
 if(!match||(percent&&match[2]!=='%')||(!percent&&match[2]==='%'))return null
 const value=Number(match[1].replaceAll(',',''))*({K:1e3,M:1e6,B:1e9}[match[2].toUpperCase()]||1)
 return Number.isFinite(value)&&value>=0&&value<=1e12?value:null
}
function valueUnder(words,label,percent=false){
 if(!label)return null
 // Prefer the value below the label, allowing smaller type and responsive
 // spacing. Exclude percentage-change badges for non-percentage totals.
 const candidates=words.flatMap(w=>{
  let value=number(w.text,percent)
  if(value===null)return []
  const dy=w.y-label.y,dx=Math.abs(w.x-label.x)
  if(dy<label.h*.55||dy>label.h*8||dx>label.h*2.2||w.h<label.h*.55)return []
  return [{value,score:dy+dx*1.8-Math.min(w.h,label.h*2)*.35}]
 }).sort((a,b)=>a.score-b.score)
 return candidates[0]?.value??null
}
function dateRows(words){
 const dates=[]
 for(const word of words){
  const m=months.indexOf(word.text.toLowerCase());if(m<0)continue
  const next=nextWord(words,word),d=Number(next?.text)
  if(!Number.isInteger(d)||d<1||d>31)continue
  const year=new Date().getFullYear(),date=new Date(Date.UTC(year,m,d));if(date.getUTCMonth()!==m)continue
  const at=date.getTime()/86400000
  let row=dates.find(r=>sameLine(r.anchor,word));if(!row){row={anchor:word,days:[]};dates.push(row)}
  row.days.push({x:word.x,at})
 }
 return dates.map(r=>r.days.sort((a,b)=>a.x-b.x).map(d=>d.at))
}
function dayDifference(a,b){const year=new Date().getFullYear(),length=(Date.UTC(year+1,0,1)-Date.UTC(year,0,1))/86400000;return (b-a+length)%length}
function sevenDayChart(words){
 return dateRows(words).some(row=>{
  const days=[...new Set(row)];if(days.length!==7)return false
  return days.slice(1).every((d,i)=>dayDifference(days[i],d)===1)
 })
}
function explicitRange(words){
 const rows=[]
 for(const w of words){
  let row=rows.find(r=>sameLine(r[0],w))
  if(!row){row=[];rows.push(row)}row.push(w)
 }
 const month='(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)'
 const date='(?:\\d{1,2}[/.-]\\d{1,2}[/.-]\\d{4}|\\d{4}-\\d{2}-\\d{2}|'+month+'\\s+\\d{1,2}(?:,?\\s+\\d{4})?|\\d{1,2}\\s+'+month+'(?:\\s+\\d{4})?)'
 const pattern=new RegExp('('+date+')\\s*(?:–|—|\\s-\\s|\\bto\\b)\\s*('+date+')','i')
 for(const row of rows){
  const line=row.sort((a,b)=>a.x-b.x).map(w=>w.text).join(' '),match=line.match(pattern)
  if(!match)continue
  const year=new Date().getFullYear()
  const parse=s=>{
   const numeric=s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/)
   if(numeric)return Date.UTC(+numeric[3],+numeric[1]-1,+numeric[2])
   const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})$/)
   if(iso)return Date.UTC(+iso[1],+iso[2]-1,+iso[3])
   return Date.parse(s+(/\d{4}/.test(s)?'':' '+year)+' UTC')
  }
  const a=parse(match[1]);let b=parse(match[2])
  if(b<a&&!/\d{4}/.test(match[2])){
   const next=new Date(b);next.setUTCFullYear(next.getUTCFullYear()+1);b=+next
  }
  if(Number.isFinite(a)&&Number.isFinite(b)){
   const days=Math.abs(b-a)/86400000
   return days===6||days===7?'week':'other'
  }
 }
 return null
}
export function parseXHandle(input){
 const value=String(input||'').trim()
 const match=value.match(/^@?([a-z0-9_]{1,15})$/i)||value.match(/^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\/([a-z0-9_]{1,15})\/?(?:[?#].*)?$/i)
 return match?.[1]||null
}
export function inspectAnalyticsFrame(words,{fallbackHandle=null,continuation=false,confirmedWeek=false}={}){
 const names=new Set(words.map(w=>w.text.toLowerCase()))
 const overview=labelOf(words,'account overview').length>0||names.has('analytics')&&names.has('overview')
 const handles=[...new Set(words.map(w=>w.text.match(/^@([a-z0-9_]{1,15})$/i)?.[1]).filter(Boolean))]
 const matched=handles.find(h=>fallbackHandle&&h.toLowerCase()===fallbackHandle.toLowerCase())
 const handle=matched||(handles.length===1?handles[0]:handles.length===0?fallbackHandle:null)
 if(!overview&&!continuation)return null
 // X often labels only a subset of chart ticks. An explicit date range also
 // establishes the seven-day window.
 const range=overview?explicitRange(words):null
 const chartWeek=sevenDayChart(words)
 const otherChart=dateRows(words).some(row=>row.length>=4&&row.slice(1).some((day,i)=>dayDifference(row[i],day)>=7))
 const range7=overview&&(range==='week'||range!=='other'&&(chartWeek||confirmedWeek&&!otherChart))
 const rangeOther=overview&&!range7&&(range==='other'||otherChart)
 if(!handle)return overview?{handle:null,needsHandle:true,range7,rangeOther,metrics:null,overview}:null
 const result={windowDays:7}
 let found=0
 for(const [key,label] of Object.entries(labels)){
  const values=labelOf(words,label).map(w=>valueUnder(words,w,key==='engagementRate')).filter(v=>v!==null)
  result[key]=values.length===1?values[0]:null
  if(result[key]!==null)found++
 }
 if(!overview&&found<2)return null
 return {handle,range7,rangeOther,overview,metrics:found?result:null,complete:required.every(k=>result[k]!=null)}
}
export function mergeFrame(state,frame,expected){
 if(!frame||!frame.handle||expected&&frame.handle.toLowerCase()!==expected.toLowerCase()||state.handle&&frame.handle.toLowerCase()!==state.handle.toLowerCase())return state
 if(frame.rangeOther)return {handle:frame.handle,range7:false,metrics:{windowDays:7},frames:0}
 if(frame.range7&&(!state.range7||state.invalid))state={handle:frame.handle,range7:true,metrics:{windowDays:7},frames:0}
 if(!state.range7)return state
 if(frame.metrics){
  const metrics={...state.metrics};for(const [k,v] of Object.entries(frame.metrics)){if(v==null)continue;if(k!=='windowDays'&&metrics[k]!=null&&metrics[k]!==v)return {...state,invalid:true};metrics[k]=v}
  return {...state,metrics,frames:Math.min(10,state.frames+1),complete:required.every(k=>metrics[k]!=null)}
 }
 return state
}
// Adapted from Freefall's MIT-licensed ChangeGate: grayscale 96x60 mean
// absolute frame difference with a two-second heartbeat. Works on Canvas.
export class FrameGate{
 constructor(){this.canvas=document.createElement('canvas');this.canvas.width=96;this.canvas.height=60;this.previous=null;this.last=0}
 changed(frame,time=performance.now()){
  const ctx=this.canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(frame,0,0,96,60)
  const rgba=ctx.getImageData(0,0,96,60).data,gray=new Uint8Array(96*60)
  let difference=0;for(let i=0;i<gray.length;i++){gray[i]=Math.round(.299*rgba[i*4]+.587*rgba[i*4+1]+.114*rgba[i*4+2]);if(this.previous)difference+=Math.abs(gray[i]-this.previous[i])}
  if(!this.previous||difference/gray.length>=1.5||time-this.last>=2000){this.previous=gray;this.last=time;return true}return false
 }
}
