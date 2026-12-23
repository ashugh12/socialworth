const $=s=>document.querySelector(s),esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),icon=n=>'<i data-lucide="'+n+'"></i>',draw=()=>lucide.createIcons(),dialog=$('dialog')
let state=JSON.parse(localStorage.getItem('linkworth-v1'))||{name:'Alex Morgan',demo:true,currency:'INR',price:1,items:[
['Instagram','instagram.com/alexmorgan',48500,3.8],['YouTube','youtube.com/@alexmorgan',32800,4.2],['X','x.com/alexmorgan',24600,3.5],['LinkedIn','linkedin.com/in/alexmorgan',18200,3.1],['GitHub','github.com/alexmorgan',8400,4],['GitLab','gitlab.com/alexmorgan',2200,3],['Threads','threads.net/@alexmorgan',4800,2.5]
].map(([n,u,a,e])=>({n,u:'https://'+u,a,e}))}
let fx=snapshot,sortKey='',dir=-1
const colors=['#315fff','#8b62ed','#13b9ae','#ffad42','#c2cbdf'],brand={Instagram:'linear-gradient(35deg,#ffb72d,#fa2157,#903ae5)',YouTube:'#ff0033',LinkedIn:'#0876c3',GitLab:'#fc6126',Facebook:'#1877f2',GitHub:'#171b24',X:'#090a0c',Threads:'#121212',TikTok:'#09090b',Reddit:'#f53',Discord:'#5865f2'}
const value=x=>(portfolio().q.find(y=>y.x===x)?.contribution||0)*(state.deals||1),sum=()=>portfolio().mid,money=(v,c=state.currency)=>{
let local=v*(state.manual&&c===state.currency?state.manual:fx.rates[c]||1)
return new Intl.NumberFormat(c==='INR'?'en-IN':'en-US',{style:'currency',currency:c,currencyDisplay:'narrowSymbol',minimumFractionDigits:0,maximumFractionDigits:Math.abs(local)<100?2:0}).format(local)
}
function render(){
remember();
localStorage.setItem('linkworth-v1',JSON.stringify(state))
let c=state.currency,t=sum()
$('#profile').textContent=state.name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()
$('#profile').title='Profile settings'
$('#intro').innerHTML=state.demo?'<button onclick="start()">Create yours</button>':''
$('#unit').innerHTML=icon('coins')+esc(c)+icon('chevron-down')
$('#count').textContent=state.items.length
card();panel();marketPanel();mediaPanel()

rows()
}
function search(){let f=$('#filter');f.hidden=!f.hidden;$('#filter input').value='';rows();if(!f.hidden)$('#filter input').focus()}
function sort(k){dir=k===sortKey?-dir:-1;sortKey=k;rows()}
function rows(){
let q=$('#filter input').value.toLowerCase(),data=state.items.map((x,i)=>({...x,i,v:value(x)})).filter(x=>(x.u+x.n).toLowerCase().includes(q))
if(sortKey){let metric=x=>sortKey==='e'&&x.live?x.events:x[sortKey];data.sort((x,y)=>dir*(metric(x)-metric(y)))}
let head='<div class="line heading"><span>Platform</span><span>Profile link</span>'+['Audience','Engagement','Monthly worth'].map((n,i)=>'<button onclick="sort(\''+'aev'[i]+'\')">'+n+icon(sortKey==='aev'[i]?(dir>0?'chevron-up':'chevron-down'):'chevrons-up-down')+'</button>').join('')+'</div>'
$('#list').innerHTML=head+(data.map(({n,u,a,e,i,v,live,events,preview,reachOnly})=>{
let url=new URL(u),h=url.pathname.split('/').filter(Boolean).pop()||url.hostname,logo=Object.hasOwn(icons,n)&&icons[n]
return '<div class="line"><div class="platform"><span class="icon" style="--bg:'+(brand[n]||'#465a92')+'">'+(logo?'<i style="--img:url(icons/'+logo+'.svg)"></i>':icon('link'))+'</span>'+esc(n)+'</div><a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer">'+esc(h.includes('.')||h.startsWith('@')?h:'@'+h)+icon('external-link')+'</a><span class="metric">'+(a==null?'—':a.toLocaleString('en-US'))+'</span><span class="metric">'+(state.items[i].shot?state.items[i].shot.days+'d screenshot':xSample(state.items[i])?(xSample(state.items[i]).hasActions?xSample(state.items[i]).events+' sampled':displayMetric(xSample(state.items[i]).views)+' views'):preview||reachOnly?'—':live?events.toLocaleString()+' in 7d':e+'%')+'</span><span class="amount">'+ (preview?'—':money(v))+'</span><button aria-label="Edit '+esc(n)+'" onclick="edit('+i+')">'+icon('ellipsis')+'</button></div>'
}).join('')||'<div class="empty">'+(q?'No matching platforms':'Add your first platform to calculate your monthly worth.')+'</div>');draw()
}
function modal(title,html,save,button='Save changes'){
dialog.innerHTML='<div class="row"><h2>'+title+'</h2><button aria-label="Close" onclick="dialog.close()">'+icon('x')+'</button></div><form>'+html+(save?'<button class="primary full">'+button+'</button>':'')+'</form>'
$('dialog form').onsubmit=e=>{e.preventDefault();if(save&&save(Object.fromEntries(new FormData(e.target)))!==false){dialog.close();render()}}
draw();if(!dialog.open)dialog.showModal()
}
function field(title,name,v,attr=''){return '<label>'+title+'<input required name="'+name+'" value="'+esc(v)+'" '+attr+'></label>'}
function start(){modal('Create your profile',field('Display name','person','','maxlength="44" pattern=".*\\S.*"')+'<p>Start with an empty dashboard. This replaces the sample accounts and any edits to them in this browser.</p>',d=>{state.name=d.person.trim();state.items=[];state.log={};state.demo=false;$('#filter input').value=''},'Create profile')}
function settings(){modal('Edit card',field('Display name','person',state.name,'maxlength="44" pattern=".*\\S.*"')+field('Sponsored packages per month','deals',state.deals||1,'type="number" min="1" max="30" step="1"')+'<p>One package includes all linked accounts.</p>' +(state.demo?'<p><button type="button" onclick="start()">Start with an empty profile</button></p>':''),d=>{state.name=d.person.trim();state.deals=+d.deals})}
function edit(i,prefill){
if(state.items[i]?.preview||state.items[i]?.reachOnly)return previewDetails(i)
if(state.items[i]?.live)return details(i)
let x=state.items[i]||prefill||{n:'Instagram',u:'',a:'',e:''},known=Object.hasOwn(icons,x.n)
modal(i!=null?'Edit platform':'Add platform',(prefill?'<p>Public sync is unavailable for this site. Enter your own figures below.</p>':'')+'<label>Platform<select name="platform">'+Object.keys(icons).sort().map(n=>'<option '+(n===(known?x.n:'Other')?'selected':'')+'>'+n+'</option>').join('')+'</select></label>'+field('Platform name','custom',known?'':x.n,'maxlength="25" pattern=".*\\S.*"')+field('Profile URL','url',x.u,'placeholder="https://..." maxlength="1000"')+field('Audience (followers or subscribers)','aud',x.a,'type="number" min="0" max="10000000000"')+field('Engagement rate (%)','eng',x.e,'type="number" min="0" max="100" step="any"')+(i!=null?'<p><button type="button" class="danger" onclick="removeItem('+i+')">Remove platform</button></p>':''),d=>{
let u;try{u=new URL(/^https?:\/\//i.test(d.url)?d.url:'https://'+d.url.trim());if(!u.hostname.includes('.')||u.username||u.password||!['http:','https:'].includes(u.protocol))throw Error()}catch{return invalid('Enter a valid profile URL.')}
if(d.platform==='X'||/^(www\.)?(x|twitter)\.com$/i.test(u.hostname)){
  return invalid('Paste your X profile link on Card to scan it automatically.')
}
if(state.demo&&i==null)fresh(u.pathname.split("/").filter(Boolean).pop()||u.hostname);if(state.items.some((y,j)=>j!==i&&y.u===u.href))return invalid('This link is already listed.')
state.items[i??state.items.length]={n:d.custom?.trim()||d.platform,u:u.href,a:+d.aud,e:+d.eng};$('#filter input').value=''
},i!=null?'Save changes':'Add platform')
let input=$('[name=url]');function invalid(msg){input.setCustomValidity(msg);input.reportValidity();return false}input.oninput=()=>input.setCustomValidity('')
let sel=$('select'),custom=$('[name=custom]');sel.onchange=()=>{custom.disabled=sel.value!=='Other';custom.parentElement.style.display=custom.disabled?'none':'block'};sel.onchange()
}
function removeItem(i){modal('Remove platform?','<p>Remove '+esc(state.items[i].n)+' from your dashboard and monthly estimate?</p>',()=>{forgetCapture(state.items[i].u);state.items.splice(i,1)},'Remove platform')}
function report(){
let c=state.currency,amounts=v=>[v,v*fx.rates.EUR,v*(state.manual||fx.rates[c])].map(n=>n.toFixed(2))
let csv=[['Profile',state.name,state.demo?'Sample':''],['Sponsored packages per month',state.deals||1],['Market source','Collabstr 2026 report'],['Monthly range USD',portfolio().low.toFixed(2),portfolio().high.toFixed(2)],['FX date',rateDate(c),state.manual?'Custom '+c+' rate':''],['Platform','URL','Audience','Engagement %','Monthly USD','Monthly EUR','Monthly '+c,'Observed interactions','Public views','X impressions','Reactions or likes','Comments or replies','Reposts','Net votes','Posts sampled','Data source','Last sync UTC','Period (days)'],...state.items.map(x=>[x.n,x.u,x.a??'',x.live||x.preview||x.reachOnly?'':x.e,...(x.preview?['','','']:amounts(value(x))),x.shot?shotSummary(x.shot).events??'':xSample(x)?.hasActions?xSample(x).events:x.events??'',x.shot?.views??xSample(x)?.views??'',x.shot?.impressions??'',x.shot?.likes??xSample(x)?.likes??x.metrics?.likes??'',x.shot?.replies??xSample(x)?.replies??x.metrics?.replies??'',x.shot?.reposts??xSample(x)?.reposts??x.metrics?.reposts??'',xSample(x)?.score??'',x.shot?.posts??xSample(x)?.posts??'',x.xSource||(x.live?'Public API':''),x.checked??'',x.shot?.days??(xSample(x)||x.live?7:'')]),['Total','','','',...(onlyPreview()?['','','']:amounts(sum()))]].map(r=>r.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Socialworth.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function days(){
let now=new Date()
return Array.from({length:7},(_,i)=>{let d=new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i),k=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
return {k,date:d.toLocaleDateString('en-US',{month:'short',day:'numeric'}),label:d.toLocaleDateString('en-US',{weekday:'short'}),n:daily(k)}})
}
if(!state.demo)for(const item of state.items){
 if(item.n==='X' && item.reachOnly && !item.shot && (item.xSource!=='Screenshot OCR' || !xSample(item))){
   Object.assign(item,{preview:true,reachOnly:false,xRows:[],a:null,scope:'Paste your X link to refresh this account.'})
 }
}
if(state.demo&&!state.log)state.log=Object.fromEntries(days().map(({k},i)=>[k,[1320,1940,1480,2680,2140,3460,2560][i]]))
let analysisAccount=state.items.find(x=>x.shot)?.u||'',analysisMeasure='actions'
function selectAnalysis(url){
 analysisAccount=url;analysisMeasure='actions';analytics()
}
function selectMeasure(measure){
 analysisMeasure=measure;analytics()
}
function statTile(label,value){
 return '<div class="statTile"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>'
}
function shortMetric(value){
 return Intl.NumberFormat('en',{notation:'compact',maximumFractionDigits:1}).format(value)
}
function analytics(){
 const list=days(),items=state.items
 const defaultItem=items.find(x=>x.shot)||items.find(x=>xSample(x))||items.find(x=>x.live)||items[0]
 let item=items.find(x=>x.u===analysisAccount)
 if(!item&&!state.demo){item=defaultItem;analysisAccount=item?.u||''}
 const picker=$('#analysisAccount')
 $('#analysisControls').hidden=state.demo||!items.length
 picker.innerHTML=(state.demo?'<option value="">All platforms</option>':'')+items.map(x=>'<option value="'+esc(x.u)+'" '+(x.u===analysisAccount?'selected':'')+'>'+esc(x.n+' · '+new URL(x.u).pathname.split('/').filter(Boolean).at(-1))+'</option>').join('')
 if(item)picker.value=item.u
 if(item?.shot)return shotInsights(item)
 const sample=item?xSample(item):null
 let stats=[],source='',countMap={},hasViews=false,viewMap={},available=false,chartLabel='Interactions'
 if(state.demo){
   stats=[['Interactions',displayMetric(list.reduce((total,d)=>total+(d.n||0),0))],['Platforms',String(items.length)]]
   countMap=Object.fromEntries(list.map(d=>[d.k,d.n]));source='Last 7 days · Sample data';available=true
 }else if(sample){
   const metrics=['views','likes','replies','reposts','score'].filter(k=>sample[k]!=null)
   stats=metrics.map(k=>[metricLabel(item.n,k),displayMetric(sample[k])])
   if(item.n==='X'&&sample.views>0)stats.push(['Engagement rate',(sample.events/sample.views*100).toFixed(1)+'%'])
   source='Last 7 days · '+sample.posts+' observed '+(item.n==='YouTube'?'videos':'posts')+' · Partial'
   if(item.n==='X')source='Automatic screenshot · '+sample.posts+' visible '+(sample.posts===1?'post':'posts')+' from the last 7 days'
   countMap=sample.counts;available=sample.hasActions
   hasViews=sample.views!=null
   for(const post of item.xRows||[]){
     if(!Number.isFinite(post.views)||Date.now()-post.at>=604800000)continue
     const key=dayKey(new Date(post.at));viewMap[key]=(viewMap[key]||0)+post.views
   }
   if(!available&&hasViews)analysisMeasure='views'
 }else if(item?.live){
   stats=[['Interactions',displayMetric(item.events)]]
   if(item.metrics)for(const key of ['likes','replies','reposts','quotes'])if(item.metrics[key]!=null)stats.push([metricLabel(item.n,key),displayMetric(item.metrics[key])])
   if(item.track?.kind==='code'){
     stats.push(['Repository stars',displayMetric(item.track.stars)],['Forks',displayMetric(item.track.forks)],['Active projects (90d)',displayMetric(item.track.active)])
   }
   countMap=item.counts||{};source='Last 7 days · Public API activity';available=true
 }else if(item){
   stats=[['Followers',displayMetric(item.a)]]
   if(item.lifetimeLikes!=null)stats.push(['Lifetime likes',displayMetric(item.lifetimeLikes)])
   source=item.scope|| (item.preview?'Public activity unavailable':'No visible posts within the last 7 days')
 }else source='Paste a profile to view public activity.'
 if(!sample?.views && sample?.views!==0)analysisMeasure='actions'
 if(analysisMeasure==='views'&&hasViews){countMap=viewMap;available=true;chartLabel=item.n==='X'?'Post views':'Public video views'}
 const hasActions=sample?sample.hasActions:available
 $('#chartControls').innerHTML=sample&&hasViews&&hasActions?'<div class="tabs chartTabs"><button type="button" aria-pressed="'+(analysisMeasure==='actions')+'" onclick="selectMeasure(&quot;actions&quot;)">Interactions</button><button type="button" aria-pressed="'+(analysisMeasure==='views')+'" onclick="selectMeasure(&quot;views&quot;)">'+('Views')+'</button></div>':'<span class="chartLabel">'+esc(chartLabel)+'</span>'
 $('#period').textContent=source
 $('#stats').innerHTML=stats.length?'<div class="metricTiles">'+stats.map(([label,value])=>statTile(label,value)).join('')+'</div>':''
 let bars=list.map(d=>({...d,n:countMap[d.k]})),peak=Math.max(1,...bars.map(d=>d.n||0))
 const chart=$('#graph')
 chart.classList.toggle('noChart',!available||!bars.some(d=>d.n!=null))
 if(chart.classList.contains('noChart')){
   chart.innerHTML='<div class="chartEmpty">No dated activity available</div>'
   $('#chartControls').innerHTML=''
 }else{
   chart.innerHTML=bars.map(({date,label,n})=>'<div class="chartDay" title="'+esc(date+' · '+(n??'No observed data'))+'"><div class="barTrack"><div class="chartBar '+(n==null?'missing':'')+'" style="height:'+Math.max(2,(n||0)/peak*78)+'%"><em>'+(n==null?'–':shortMetric(n))+'</em></div></div><small>'+label+'</small></div>').join('')
 }
 // Editing daily activity applies to the sample and manual accounts only.
 $('#pen').hidden=!(state.demo||item&&!item.live&&!item.preview&&!item.reachOnly)
}
function record(index){
let list=days()
modal('Daily engagement','<p>Enter interactions for manual accounts only. Synced public activity is counted automatically. Leave untracked days blank.'+(state.demo?' These entries belong to the sample profile.':'')+'</p><div class="daily">'+list.map(({date,k,n,label})=>field(label+', '+date,k,n??'','type="number" min="0" max="9999999999" placeholder="—"').replace('required','')).join('')+'</div>',d=>{state.log??={};for(let [k,v] of Object.entries(d)){if(v==='')delete state.log[k];else state.log[k]=+v}})
if(index!=null)document.getElementsByName(list[index].k)[0].focus()
}
if(!state.marketVersion){
state.previousHistory=state.history||[];state.history=[];state.marketVersion=1
}
mergeRates(extraRates)
if(!state.unitMode)state.unitMode=(state.manual||state.currency!=='INR')?'fixed':'auto'
if(state.unitMode==='auto')state.currency=autoUnit()
setupGallery();render();document.fonts.ready.then(card);boot()
fetch('https://api.frankfurter.dev/v2/rates?base=USD',{signal:AbortSignal.timeout(10000)}).then(r=>r.json()).then(x=>{const rows=Array.isArray(x)?x:Object.entries(x.rates||{}).map(([quote,rate])=>({quote,rate,date:x.date,base:x.base||'USD'}));mergeRates(rows.filter(r=>Intl.supportedValuesOf('currency').includes(r.quote)));render()}).catch(()=>{})
