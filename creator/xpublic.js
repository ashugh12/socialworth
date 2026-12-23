// Public HTML reader inspired by Agent Reach's web fallback.
// HTML is parsed in a detached template and never inserted into the live page.
function publicCount(text) {
  const match = String(text || '').trim().match(/^([\d,]+(?:\.\d+)?)\s*([KMB]?)(?:\s|$)/i)
  if (!match) return null
  const number = Number(match[1].replaceAll(',', '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[match[2].toUpperCase()] || 1)
  return Number.isFinite(number) && number <= 1e12 ? Math.round(number) : null
}

function parsePublicX(html, handle, now = Date.now()) {
  const template = document.createElement('template')
  template.innerHTML = html
  const root = template.content
  const profile = handle.toLowerCase()
  const audienceLink = [...root.querySelectorAll('a[href]')].find(a => {
    const href = a.getAttribute('href').toLowerCase()
    return ['/' + profile + '/followers', '/' + profile + '/verified_followers'].includes(href)
  })
  const audience = audienceLink ? publicCount(audienceLink.textContent) : null
  const rows = new Map()
  const content = []
  for (const article of root.querySelectorAll('article')) {
    if (article.parentElement?.closest('article')) continue
    const entry = article.closest('[data-href]')
    const href = entry?.getAttribute('data-href') || ''
    const match = href.match(/^\/([a-zA-Z0-9_]+)\/status\/(\d{15,22})$/)
    if (!match || match[1].toLowerCase() !== profile || rows.has(match[2])) continue
    // X post IDs encode the publication timestamp; preserve IDs as strings.
    const at = Number((BigInt(match[2]) >> 22n) + 1288834974657n)
    if (at > now || now - at >= 7 * 86400000) continue
    const counters = {}
    for (const [key, action] of Object.entries({ replies: 'reply', reposts: 'retweet', likes: 'like', views: 'generic' })) {
      const selector = '[data-engagement-action="' + action + '"] [aria-label]'
      const label = [...article.querySelectorAll(selector)].find(el => el.closest('article') === article)?.getAttribute('aria-label')
      counters[key] = publicCount(label)
    }
    if (Object.values(counters).every(value => value === null)) continue
    const body=article.querySelector('[data-testid="tweetText"], .tweet-text')
    const media=[...article.querySelectorAll('img[src]')].map(img=>img.getAttribute('src')).find(src=>src?.includes('pbs.twimg.com/media/'))
    rows.set(match[2], { id: match[2], url:'https://x.com/'+handle+'/status/'+match[2], at, observed: now, ...counters, text:body?.textContent||'', image:media||null })
    const copy = article.cloneNode(true)
    copy.querySelectorAll('article,button,[role="group"],script,style').forEach(el => el.remove())
    content.push({ text: copy.textContent.trim().slice(0, 3000) })
  }
  if (audience === null && rows.size === 0) throw Error('Public X data unavailable')
  return {
    blocked: false,
    source: 'Jina Reader',
    audience,
    xRows: [...rows.values()],
    recentDays: [...new Set([...rows.values()].map(row => dayKey(new Date(row.at))))],
    totalPosts: null,
    filmPosts: [...rows.values()].sort((a,b)=>b.at-a.at),
    scan: inspectContent(content)
  }
}

async function readPublicX(item) {
  const handle = new URL(item.u).pathname.slice(1)
  if (!/^[a-zA-Z0-9_]{1,15}$/.test(handle)) throw Error('Invalid X handle')
  const response = await fetch('https://r.jina.ai/https://x.com/' + handle, {
    headers: { 'X-Respond-With': 'html' },
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(18000)
  })
  if (!response.ok) throw Error('Public X reader unavailable')
  const html = await response.text()
  if (html.length > 3000000) throw Error('Public response too large')
  return parsePublicX(html, handle)
}

function retainPublicPosts(previous, current) {
  const rows = new Map()
  for (const post of [...previous, ...current]) {
    if (post.id && Date.now() - post.at < 7 * 86400000) rows.set(post.id, post)
  }
  return [...rows.values()].sort((a,b) => b.at - a.at)
}
