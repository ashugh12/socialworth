const pages=['card','leaderboard','insights','platforms','studio']
let currentPage='card'
function routePage(){
 const next=location.hash.slice(1)
 currentPage=pages.includes(next)?next:'card'
 document.body.dataset.page=currentPage
 document.querySelectorAll('[data-views]').forEach(el=>{el.hidden=!el.dataset.views.split(' ').includes(currentPage)})
 document.querySelectorAll('[data-page]').forEach(el=>{if(el.dataset.page===currentPage)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')})
 if(currentPage==='card'){renderStyleRail();loadHomeRanks()}
 if(currentPage==='studio')$('#transparentCard').checked=!!state.transparentCard
 if(currentPage==='insights')panel()
 window.scrollTo({top:0,behavior:'instant'})
}
window.addEventListener('hashchange',routePage)
function setCardTransparency(value){state.transparentCard=value;document.querySelector('.railGlass')?.setAttribute('aria-pressed',String(value));localStorage.setItem('linkworth-v1',JSON.stringify(state));card()}
const boardOrigin='/leaderboard.html'
let railRevision=0
function styleIds(){return [6,7,8,0,1,2,3,4,5,...(state.hasArt?[9]:[])]}
function cycleStyle(direction){
 const ids=styleIds(),position=Math.max(0,ids.indexOf(state.finish))
 choose(ids[(position+direction+ids.length)%ids.length]);renderStyleRail()
}
function toggleGlassFromRail(){setCardTransparency(!state.transparentCard);renderStyleRail()}
async function renderStyleRail(){
 const generation=++railRevision,ids=styleIds(),position=Math.max(0,ids.indexOf(state.finish))
 const picks=[ids[(position-1+ids.length)%ids.length],ids[position],ids[(position+1)%ids.length]]
 $('#railItems').innerHTML=picks.map((id,i)=>'<button class="railThumb '+(i===1?'selected':'')+'" type="button" aria-label="'+esc(looks[id])+'" aria-pressed="'+(i===1)+'" onclick="selectRailStyle('+id+')"><canvas width="110" height="150"></canvas><span>'+esc(looks[id])+'</span></button>').join('')
 document.querySelector('.railGlass')?.setAttribute('aria-pressed',String(!!state.transparentCard))
 await Promise.all([...$('#railItems').querySelectorAll('canvas')].map(async(canvas,i)=>{
  try{const image=await getArt(picks[i]);if(generation!==railRevision)return;const scale=Math.max(110/image.width,150/image.height),w=110/scale,h=150/scale;canvas.getContext('2d').drawImage(image,(image.width-w)*.7,(image.height-h)*.35,w,h,0,0,110,150)}catch{}
 }))
}
function selectRailStyle(id){choose(id);renderStyleRail()}
let wheelAt=0
$('#styleRail').addEventListener('wheel',event=>{if(Math.abs(event.deltaY)<15)return;event.preventDefault();if(Date.now()-wheelAt>220){wheelAt=Date.now();cycleStyle(event.deltaY>0?1:-1)}},{passive:false})
let homePlatform=''
let homeRequest=0
function renderHomeRank(row){
 const mark=icons[row.platform],name=row.username||row.handle,link=boardOrigin+'?u='+encodeURIComponent(name)
 return '<a class="homeMiniRank" href="'+esc(link)+'"><div><span class="homeRankIcon">'+(mark?'<img src="icons/'+mark+'.svg" alt="">':esc(row.platform[0]))+'</span><b>#'+row.rank+'</b></div><strong>@'+esc(name)+'</strong><small>'+esc(!homePlatform&&row.accounts>1?row.accounts+' platforms':row.platform)+'</small><p>'+new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:row.worth<100?2:0}).format(row.worth)+'</p></a>'
}
let homeRankTime=0
async function loadHomeRanks(){
 if(Date.now()-homeRankTime<30000)return
 homeRankTime=Date.now()
 const request=++homeRequest
 try{
  const response=await fetch('/api/leaderboard?platform='+encodeURIComponent(homePlatform),{cache:'no-store'});if(!response.ok)throw Error()
  const {rows,platforms}=await response.json()
  if(request!==homeRequest)return
  const filters=$('#homeFilters')
  if(!filters.children.length){
    for(const name of ['',...(platforms||[])]){
      const button=document.createElement('button')
      button.textContent=name||'Global'
      button.dataset.platform=name
      button.onclick=()=>{
        homePlatform=name
        homeRankTime=0
        loadHomeRanks()
      }
      filters.append(button)
    }
  }
  for(const button of filters.children)button.setAttribute('aria-pressed',String(button.dataset.platform===homePlatform))
  $('.homeJoin').href=boardOrigin+'?platform='+encodeURIComponent(homePlatform)
  $('#homeRankRows').innerHTML=rows.length?'<div class="homeRankGrid">'+rows.slice(0,3).map(renderHomeRank).join('')+'</div>':'<div class="homeRankEmpty">Be the first to rank '+(homePlatform?'on '+esc(homePlatform):'globally')+'. <a href="'+boardOrigin+'">Submit your profile</a></div>'
 }catch{if(request!==homeRequest)return;$('#homeRankRows').innerHTML='<div class="homeRankEmpty">Explore the public leaderboard and claim your rank. <a href="'+boardOrigin+'">View leaderboard</a></div>'}
}
routePage()
