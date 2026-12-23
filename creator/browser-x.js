// Browser-only screen observation. No frames or OCR text are uploaded.
// FrameGate attribution: Copyright (c) 2026 Freefall contributors (MIT).
// License: ./licenses/freefall-MIT.txt
const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec']
const labels={impressions:'impressions',engagementRate:'engagement rate',interactions:'engagements',profileVisits:'profile visits',replies:'replies',likes:'likes',reposts:'reposts',bookmarks:'bookmarks',shares:'shares'}
export const requiredXMetrics=['impressions','interactions','likes','replies','reposts']
const required=requiredXMetrics
export function ocrWords(tsv){
 return String(tsv||'').split('\n').slice(1).map(line=>line.split('\t')).filter(c=>c[0]==='5'&&Number(c[10])>=55&&c[11]?.trim()).map(c=>({text:c[11].trim(),x:Number(c[6]),y:Number(c[7]),w:Number(c[8]),h:Number(c[9])})).filter(w=>w.w>0&&w.h>0)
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
 // The total is the large, left-aligned number directly underneath its label.
 // Percent-change badges to the right and chart axis numbers are excluded.
 const candidates=words.filter(w=>w.y>label.y+label.h*.65&&w.y<label.y+label.h*4.7&&Math.abs(w.x-label.x)<label.h*1.8&&w.h>=label.h*.9&&number(w.text,percent)!==null).sort((a,b)=>a.y-b.y||Math.abs(a.x-label.x)-Math.abs(b.x-label.x))
 return candidates.length?number(candidates[0].text,percent):null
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
export function inspectAnalyticsFrame(words){
 const names=new Set(words.map(w=>w.text.toLowerCase()))
 if(!names.has('analytics')||!names.has('overview'))return null
 const handles=[...new Set(words.map(w=>w.text.match(/^@([a-z0-9_]{1,15})$/i)?.[1]).filter(Boolean))]
 if(handles.length!==1)return null
 const handle=handles[0],overview=labelOf(words,'account overview').length>0
 // Require seven explicit daily chart labels before treating values as seven-day totals.
 const range7=overview&&sevenDayChart(words)
 const rangeOther=overview&&!range7&&dateRows(words).some(row=>row.length>=4&&row.slice(1).some((day,i)=>dayDifference(row[i],day)>=7))
 const anchors=labelOf(words,'impressions')
 const anchor=anchors.find(a=>labelOf(words,'engagements').some(w=>sameLine(a,w))&&labelOf(words,'engagement rate').some(w=>sameLine(a,w)))
 if(!anchor)return {handle,range7,rangeOther,metrics:null}
 const result={windowDays:7}
 for(const [key,label] of Object.entries(labels)){
  const second=['likes','reposts','bookmarks','shares'].includes(key)
  const candidates=labelOf(words,label).filter(w=>second?w.y>anchor.y+anchor.h*3&&w.y<anchor.y+anchor.h*12:sameLine(anchor,w))
  result[key]=candidates.length===1?valueUnder(words,candidates[0],key==='engagementRate'):null
 }
 return {handle,range7,rangeOther,metrics:result,complete:required.every(k=>result[k]!=null)}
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
