const shotLabels = {
  impressions: 'Impressions', views: 'Post views', likes: 'Likes',
  replies: 'Replies', reposts: 'Reposts', posts: 'Posts'
}

function shotNumber(text) {
  const match = text.trim().match(/^(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*([KMB]?)$/i)
  if (!match || (match[2] && !match[3])) return null
  const value = Number(match[1].replaceAll(',', '') + (match[2] || ''))
  const count = Math.round(value * ({K:1000, M:1e6, B:1e9}[match[3].toUpperCase()] || 1))
  return count <= 1e12 ? count : null
}

// Only pair labels with nearby numbers. Keep missing metrics empty.
function parseShot(lines) {
  const values = {}
  const labels = /\b(impressions?|post views?|views?|likes?|replies|reposts?|retweets?|posts?)\b/gi
  for (const [index,line] of lines.entries()) {
    for (const match of line.text.matchAll(labels)) {
      const label = match[0].toLowerCase()
      const key = label.includes('view') ? 'views' : label.startsWith('retweet') ? 'reposts' :
        label.endsWith('s') ? label : label + 's'
      const before = line.text.slice(0,match.index)
      if (/\b(video|profile|media|link|new|top)\s*$/i.test(before)) continue
      const after = line.text.slice(match.index + label.length)
      const inline = after.match(/^\s*[:·]?\s*(\d[\d,.]*\s*[kmb]?)\s*(?=$|[+−↑↓]|\s)/i)
      let count = shotNumber(inline?.[1] || '')
      if (count == null && !after.trim()) {
        const candidates = lines.filter(other =>
          other.y >= line.bottom - 3 && other.y - line.bottom < 4 * line.height &&
          Math.abs(other.x - line.x) < 3 * line.height)
        candidates.sort((a,b) => a.y - b.y || Math.abs(a.x-line.x) - Math.abs(b.x-line.x))
        const next = candidates[0] || lines[index+1]
        if (next && Math.abs(next.x-line.x) < 3*line.height && next.y >= line.y && next.y-line.y < 5*line.height)
          count = shotNumber(next.text.split(/\s+[+−↑↓]/)[0])
      }
      if (count != null) values[key] ??= count
    }
  }
  const text = lines.map(line=>line.text).join('\n')
  const periods = [...new Set(Array.from(text.matchAll(/\b(7|14|28|30|90)\s*d(?:ays?)?\b/gi),m=>Number(m[1])))]
  return {values, days:periods.length===1 ? periods[0] : null,
    handle:text.match(/(?:^|\s)@(\w{1,15})\b/)?.[1] || ''}
}

async function readAnalyticsImage(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type) || file.size > 12*1024*1024)
    throw Error('Choose a PNG, JPG or WebP under 12 MB.')
  const bitmap = await createImageBitmap(file)
  const canvas = document.createElement('canvas')
  const scale = Math.min(2, 2200/bitmap.width, 3200/bitmap.height)
  canvas.width = Math.round(bitmap.width*scale)
  canvas.height = Math.round(bitmap.height*scale)
  const ctx = canvas.getContext('2d')
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
  bitmap.close()
  const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data
  let dark = 0
  for (let i=0;i<pixels.length;i+=404) if (pixels[i+1]<120) dark++
  if (dark>pixels.length/808) {
    ctx.filter='invert(100%)'
    ctx.drawImage(canvas,0,0)
  }
  const worker = await screenshotWorker()
  try {
    await worker.setParameters({tessedit_pageseg_mode:'11'})
    const {data} = await worker.recognize(canvas, {}, {blocks:true,text:true})
    const lines = (data.blocks || []).flatMap(block=>block.paragraphs.flatMap(p=>p.lines))
      .map(({text,bbox})=>({text:text.trim(),x:bbox.x0,y:bbox.y0,bottom:bbox.y1,height:bbox.y1-bbox.y0}))
    return parseShot(lines)
  } finally {
    await worker.terminate()
  }
}

function shotDetails(shot) {
  const summary = shotSummary(shot)
  const tiles = Object.entries(shotLabels).filter(([key])=>key!=='views' || shot.views!=null)
    .filter(([key])=>key!=='posts' || shot.posts!=null)
    .map(([key,label])=>statTile(label,displayMetric(shot[key])))
  const rate = summary.rate==null ? '' :
    '<div class="shotRate">Interaction rate<strong>'+summary.rate.toFixed(2)+'%</strong></div>'
  return '<div class="shotMetrics"><div class="metricTiles">'+tiles.join('')+'</div>'+rate+'</div>'
}

function shotInsights(item) {
  const shot = item.shot
  $('#period').textContent = shot.days+' days shown · Screenshot added '+new Date(item.checked).toLocaleDateString()
  $('#stats').innerHTML = shotDetails(shot)
  $('#chartControls').innerHTML = ''
  $('#pen').hidden = true
  const graph = $('#graph')
  graph.classList.add('noChart')
  graph.innerHTML = '<div class="shotNote"><b>How this affects your card</b><p>We scale the totals to one week. Replies and reposts count twice as much as likes.</p><p>— means missing. A single screenshot gives totals only.</p><button type="button" onclick="openShot()">Update screenshot</button></div>'
}

function openShot(file) {
  if (busy) { $('#notice').textContent='Finish the current scan, then add your screenshot.'; return }
  modal('Add X analytics', '<div class="shotIntro"><p>Open X Analytics. Capture the date range and totals for impressions, likes, replies and reposts.</p><button class="border full" id="pickShot" type="button">'+icon('image-plus')+'Choose screenshot</button><small>Or paste an image · Read on this device</small></div>')
  $('#pickShot').onclick=()=>$('#xFile').click()
  if (file) importShot(file)
}

let shotJob = 0
async function importShot(file) {
  if (busy || !file) return
  const job = ++shotJob
  modal('Reading screenshot','<p role="status">Looking for X metrics on this device…</p>')
  const form = $('dialog form')
  const current = ()=>job===shotJob && dialog.open && form.isConnected
  let result
  try {
    result = await readAnalyticsImage(file)
    if (!Object.keys(result.values).some(key=>key!=='posts'))
      throw Error('No labeled metrics found. Crop to the English analytics totals and try again.')
  } catch (error) {
    if (current()) modal('Try another screenshot','<p>'+esc(error.message)+'</p><button type="button" class="border full" onclick="openShot()">Try again</button>')
    return
  }
  if (!current()) return
  const existing = state.demo ? [] : state.items.filter(x=>x.n==='X')
  const linked = existing.find(x=>x.u===analysisAccount) || (existing.length===1 ? existing[0] : null)
  const handle = result.handle || linked?.u.split('/').filter(Boolean).pop() || ''
  const period = [1,7,14,28,30,90].map(n=>'<option value="'+n+'" '+(result.days===n?'selected':'')+'>'+n+(n===1?' day':' days')+'</option>').join('')
  const fields = Object.entries(shotLabels).map(([key,label])=>
    '<label>'+label+'<input name="'+key+'" inputmode="decimal" placeholder="—" value="'+(result.values[key]??'')+'"></label>').join('')
  const url = URL.createObjectURL(file)
  modal('Check your numbers','<img class="shotPreview" alt="Your screenshot"><p>Match the screenshot. Leave missing numbers blank.</p><div class="shotFields">'+
    field('X handle','handle',handle,'placeholder="@username" maxlength="16"')+
    '<label>Time period<select name="days" required><option value="">Choose range</option>'+period+'</select></label>'+fields+
    '</div><p id="shotError" role="alert"></p><small>Replaces the previous X estimate for this handle.</small>',data=>{
      const fail = message=>{ $('#shotError').textContent=message; return false }
      if (busy) return fail('Wait for the current scan to finish.')
      const id = data.handle.trim().replace(/^@/,'')
      if (!/^\w{1,15}$/.test(id)) return fail('Check the X handle.')
      const shot = {days:Number(data.days)}
      for (const key of Object.keys(shotLabels)) {
        if (!data[key].trim()) continue
        shot[key]=shotNumber(data[key])
        if (shot[key]==null) return fail('Check '+shotLabels[key]+'. Use a number like 1,200 or 1.2K.')
      }
      const summary=shotSummary(shot)
      if (summary.events==null && summary.reach==null) return fail('Include at least one reach or interaction count.')
      if (state.demo || !state.items.length) fresh(id)
      const item={n:'X',id,u:'https://x.com/'+id,profile:id,shot,a:null,e:0,reachOnly:true,
        xSource:'X Analytics screenshot',checked:new Date().toISOString()}
      const index=state.items.findIndex(x=>x.n==='X' && x.u.replace(/\/$/,'').split('/').pop().replace(/^@/,'').toLowerCase()===id.toLowerCase())
      if (index<0) state.items.push(item)
      else {forgetCapture(state.items[index].u);state.items[index]=item}
      analysisAccount=item.u
      showHistory=false
      $('#notice').textContent='Screenshot saved as numbers only. Open Insights for the breakdown.'
      if(location.hash==='#card' || !location.hash) $('#piece').scrollIntoView({block:'center'})
      else location.hash='card'
    },'Update my card')
  $('.shotPreview').src=url
  dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
}

document.querySelector('#xFile').onchange=event=>{
  const file=event.target.files[0]
  event.target.value=''
  importShot(file)
}
document.addEventListener('paste',event=>{
  const file=event.clipboardData?.files[0]
  if (!file?.type.startsWith('image/') || (dialog.open && !$('#pickShot'))) return
  event.preventDefault()
  openShot(file)
})
