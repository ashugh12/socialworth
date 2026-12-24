const site='https://socialworth-six.vercel.app'
const escape=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export function sharedPreview(id,cleanSnapshot){
 if(typeof id!=='string'||!/^s[A-Za-z0-9_-]{10,16000}$/.test(id))return null
 try{
  const card=cleanSnapshot(JSON.parse(Buffer.from(id.slice(1),'base64url').toString('utf8')))
  const first=card.accounts[0],values=card.accounts.map(a=>a.worth).filter(Number.isFinite).sort((a,b)=>b-a)
  const worth=values.length?Math.round((values[0]+Math.min(values[0]*.5,values.slice(1).reduce((a,b)=>a+b,0)*.25))*100)/100:null
  return {id,handle:first.id,platforms:[...new Set(card.accounts.map(a=>a.n))],worth}
 }catch{return null}
}
const amount=value=>value==null?'Estimate pending':value.toLocaleString('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2,minimumFractionDigits:0})
export function previewHome(html,preview){
 if(!preview)return html
 const {id,handle,platforms}=preview
 const title='@'+handle+' · Socialworth'
 const description='A Socialworth card for @'+handle+' across '+platforms.join(', ')+'. Monthly value is an estimate.'
 const url=site+'/?c='+encodeURIComponent(id)
 const image=site+'/api/og-card?id='+encodeURIComponent(id)+'&v=1'
 const tags=[
  ['property','og:type','website'],['property','og:site_name','Socialworth'],
  ['property','og:title',title],['property','og:description',description],['property','og:url',url],
  ['property','og:image',image],['property','og:image:type','image/png'],['property','og:image:width','1200'],['property','og:image:height','630'],
  ['property','og:image:alt','Socialworth card for @'+handle],
  ['name','twitter:card','summary_large_image'],['name','twitter:title',title],
  ['name','twitter:description',description],['name','twitter:image',image],['name','twitter:image:alt','Socialworth card for @'+handle]
 ].map(([attr,key,value])=>'<meta '+attr+'="'+key+'" content="'+escape(value)+'">').join('')
 return html
  .replace(/<title>[^<]*<\/title>/i,'<title>'+escape(title)+'</title>')
  .replace(/<meta\s+(?:property|name)="(?:og:|twitter:)[^"]*"[^>]*>/gi,'')
  .replace(/<link\s+rel="canonical"[^>]*>/i,'<link rel="canonical" href="'+escape(url)+'">')
  .replace('</head>',tags+'</head>')
}
export async function renderCardPreview(preview){
 const {Resvg}=await import('@resvg/resvg-js')
 const {fileURLToPath}=await import('node:url')
 const font=fileURLToPath(new URL('../web/fonts/bricolage.ttf',import.meta.url))
 const handle=escape(('@'+preview.handle).slice(0,27))
 const value=escape(amount(preview.worth))
 const platforms=escape(preview.platforms.join('  ·  ').slice(0,42))
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
 <defs>
  <linearGradient id="paper" x2="1" y2="1"><stop stop-color="#fcf8ef"/><stop offset="1" stop-color="#eae2d1"/></linearGradient>
  <linearGradient id="card" x2=".85" y2="1"><stop stop-color="#69529b"/><stop offset=".52" stop-color="#32244f"/><stop offset="1" stop-color="#17131f"/></linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="170%" height="170%"><feGaussianBlur stdDeviation="20"/></filter>
 </defs>
 <rect width="1200" height="630" fill="url(#paper)"/>
 <circle cx="947" cy="315" r="280" fill="none" stroke="#cfc1dd" stroke-width="2"/>
 <circle cx="947" cy="315" r="298" fill="none" stroke="#d9ccdf" stroke-width="1"/>
 <g transform="translate(52 48)">
  <rect width="54" height="54" rx="15" fill="#252335"/>
  <g transform="scale(.844)"><rect x="11" y="13" width="12" height="12" rx="4" fill="#bb8cff"/><rect x="11" y="37" width="12" height="14" rx="4" fill="#6ca7ff"/><rect x="26" y="28" width="12" height="23" rx="4" fill="#72e5de"/><rect x="41" y="13" width="12" height="38" rx="4" fill="#dbff70"/></g>
  <text x="70" y="36" font-family="Bricolage Grotesque" font-size="32" fill="#26251f">Socialworth</text>
 </g>
 <g font-family="Bricolage Grotesque" fill="#26251f">
  <text x="52" y="248" font-size="62">Your social worth</text>
  <text x="52" y="320" font-size="62" fill="#62518d">is your networth.</text>
  <text x="54" y="414" font-size="30" fill="#625b49">${handle}</text>
  <text x="54" y="461" font-size="24" fill="#625b49">${platforms}</text>
  <rect x="54" y="514" width="210" height="54" rx="18" fill="#26251f"/>
  <text x="159" y="549" text-anchor="middle" font-size="22" fill="#fff8ea">View card</text>
 </g>
 <g transform="translate(847 72) rotate(8 150 245)">
  <rect x="6" y="16" width="303" height="487" rx="32" fill="#322343" opacity=".5" filter="url(#shadow)"/>
  <rect width="303" height="487" rx="32" fill="url(#card)" stroke="#a899ce" stroke-width="2"/>
  <path d="M22 194 Q160 72 280 166 M22 210 Q160 88 280 182 M22 226 Q160 104 280 198" fill="none" stroke="#bcace6" opacity=".32" stroke-width="2"/>
  <g font-family="Bricolage Grotesque" fill="#fff8eb">
   <text x="24" y="49" font-size="22">Socialworth</text>
   <text x="24" y="320" font-size="21">${handle}</text>
   <text x="24" y="382" font-size="${value.length>12?30:38}">${value}</text>
   <text x="24" y="419" font-size="17" fill="#d6c8ec">EST. MONTHLY</text>
  </g>
 </g>
 </svg>`
 return new Resvg(svg,{font:{loadSystemFonts:false,fontFiles:[font],defaultFontFamily:'Bricolage Grotesque'}}).render().asPng()
}
