// Read-only support for estimates saved by the previous screenshot importer.
const shotLabels = {
  impressions: 'Impressions', views: 'Post views', likes: 'Likes',
  replies: 'Replies', reposts: 'Reposts', posts: 'Posts'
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
  graph.innerHTML = '<div class="shotNote"><b>How this affects your card</b><p>We scale the totals to one week. Replies and reposts count twice as much as likes.</p><p>— means missing. A single screenshot gives totals only.</p><a href="#card">Paste your X link to refresh</a></div>'
}
