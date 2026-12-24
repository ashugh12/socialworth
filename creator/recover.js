// Topic projections derived from word2vec-wordlist 1.0.13 (Google News), Apache 2.0. See word2vec-license.txt.
const categories=["Technology","Education","Business","Entertainment","Outdoors","Skilled trades","Beauty & fashion","Gaming","Food","Travel","Fitness & sports","Art & design","Finance","Science","News & society"],lexicon={"government":[14,10],"high":[10,4],"public":[14,10],"school":[1,10],"political":[14,10],"university":[1,10],"course":[1,10],"therefore":[14,7],"control":[0,6],"data":[0,10],"change":[14,7],"common":[0,5],"business":[2,10],"company":[2,10],"nothing":[14,5],"light":[3,4],"interest":[12,7],"mind":[3,4],"education":[1,10],"london":[6,3],"policy":[14,10],"enough":[14,6],"money":[12,10],"night":[3,5],"community":[14,10],"model":[6,10],"students":[1,10],"food":[8,10],"president":[14,10],"science":[13,10],"management":[2,10],"letter":[14,5],"river":[4,3],"space":[13,10],"anything":[14,4],"earth":[13,6],"truth":[14,6],"college":[1,10],"stage":[3,7],"bank":[12,7],"peace":[14,6],"species":[13,7],"learning":[1,10],"training":[10,10],"music":[3,10],"federal":[14,6],"parents":[1,6],"moral":[14,7],"congress":[14,4],"civil":[14,6],"justice":[14,10],"financial":[12,10],"round":[10,6],"primary":[1,7],"article":[14,6],"whatever":[14,6],"paris":[6,3],"stock":[12,10],"style":[6,10],"construction":[5,10],"minister":[14,10],"economy":[12,10],"division":[10,3],"teacher":[1,10],"technology":[0,10],"labour":[14,6],"computer":[0,10],"teaching":[1,10],"scientific":[13,10],"soil":[3,4],"principal":[1,8],"someone":[14,6],"wrong":[3,3],"constitution":[14,7],"hair":[6,10],"miss":[12,3],"investment":[12,10],"credit":[12,6],"film":[3,10],"fair":[14,5],"understood":[14,7],"fish":[8,5],"sales":[2,10],"benefit":[6,5],"ought":[14,6],"sign":[13,4],"divided":[14,8],"secondary":[1,7],"sleep":[13,5],"anti":[14,6],"parliament":[14,6],"election":[14,10],"citizens":[14,7],"oxford":[6,3],"democratic":[14,7],"reform":[14,7],"fight":[14,7],"mountain":[4,10],"violence":[14,7],"brief":[10,4],"jews":[14,6],"funds":[12,7],"drawing":[11,10],"ourselves":[14,7],"contemporary":[11,8],"wealth":[12,8],"soft":[0,7],"welfare":[14,7],"museum":[11,7],"touch":[6,6],"travel":[9,10],"academic":[1,8],"debt":[12,7],"vote":[14,6],"entitled":[14,6],"song":[3,6],"commerce":[2,10],"television":[3,10],"hotel":[9,10],"democracy":[14,10],"consumption":[12,7],"maintenance":[5,7],"opposed":[14,7],"fruit":[8,7],"dinner":[8,10],"mechanical":[5,10],"taste":[8,7],"theoretical":[13,3],"fashion":[6,10],"communist":[14,7],"vice":[3,3],"software":[0,10],"drink":[8,6],"afraid":[14,7],"classical":[3,7],"painting":[11,10],"artist":[11,10],"debate":[14,7],"clothes":[6,8],"decline":[12,7],"flight":[9,10],"dance":[3,7],"deeply":[14,7],"league":[10,10],"theatre":[3,10],"dress":[6,10],"finance":[12,10],"bread":[8,7],"trip":[9,10],"meat":[8,8],"steam":[7,10],"slavery":[14,8],"kitchen":[8,10],"conservative":[14,7],"chest":[13,5],"advertising":[2,10],"healthy":[8,10],"socialist":[14,7],"republican":[14,6],"internet":[0,10],"judicial":[14,8],"pupils":[1,5],"cabinet":[14,7],"eggs":[8,7],"racial":[14,7],"rent":[3,5],"molecular":[13,8],"drama":[3,10],"nobody":[14,5],"discrimination":[14,7],"scientists":[13,5],"cook":[8,7],"guess":[6,6],"honest":[14,7],"orientation":[1,7],"molecules":[13,3],"exhibit":[11,7],"briefly":[10,6],"currency":[12,7],"pour":[8,7],"sports":[10,10],"meal":[8,8],"eleven":[6,4],"florida":[9,4],"regardless":[14,5],"classroom":[1,10],"repair":[5,10],"treasury":[12,7],"portrait":[11,10],"worn":[6,7],"vain":[5,4],"chemistry":[13,10],"bush":[14,6],"graduate":[1,8],"analyses":[12,7],"simon":[3,3],"breakfast":[8,7],"monetary":[12,8],"actors":[3,7],"inflation":[12,10],"shoes":[6,7],"legitimate":[14,7],"napoleon":[8,4],"mayor":[14,6],"chem":[13,6],"lunch":[8,10],"venture":[2,10],"gallery":[11,10],"compromise":[14,7],"dried":[8,8],"menu":[8,7],"theater":[3,7],"photographs":[11,7],"switch":[13,3],"parliamentary":[14,7],"movie":[3,7],"mature":[1,7],"politicians":[14,7],"sentiment":[12,7],"immigration":[14,6],"presidential":[14,7],"physiological":[13,3],"combat":[13,3],"missouri":[4,3],"restaurant":[8,10],"biology":[13,10],"shame":[14,7],"resort":[9,10],"secular":[14,7],"repeatedly":[14,6],"sovereignty":[14,7],"corruption":[14,7],"sharply":[12,8],"vegetables":[8,7],"anybody":[14,6],"grasp":[13,5],"therapeutic":[13,8],"entertainment":[3,10],"conceptual":[11,4],"pink":[6,5],"diplomatic":[14,8],"regulatory":[12,7],"chloride":[5,6],"commodity":[12,7],"chicken":[8,8],"metabolism":[13,3],"whispered":[3,3],"torn":[3,4],"globe":[13,4],"retail":[2,10],"rhetoric":[14,7],"passengers":[9,6],"openly":[14,7],"palestine":[14,3],"cheese":[8,8],"investors":[12,6],"wilderness":[4,10],"dining":[8,8],"hungry":[8,7],"adventure":[4,10],"supper":[8,8],"underground":[3,4],"destination":[9,10],"flour":[8,7],"bacon":[8,8],"congressional":[14,7],"humor":[3,10],"eminent":[13,7],"mice":[9,4],"bride":[6,7],"coalition":[14,7],"karl":[8,3],"comedy":[3,10],"iraq":[14,3],"electoral":[14,8],"idle":[0,6],"manchester":[6,3],"nominal":[12,6],"cope":[14,3],"swimming":[10,7],"football":[10,10],"vulnerable":[1,6],"recreation":[4,4],"civic":[14,6],"evolutionary":[13,3],"hereafter":[3,6],"lamb":[6,6],"sage":[13,4],"sculpture":[11,10],"potatoes":[8,8],"vocational":[1,8],"funny":[3,10],"stalin":[14,3],"luxury":[6,10],"bacterial":[13,3],"nationalist":[14,7],"tribunal":[14,7],"injustice":[14,7],"clinton":[14,3],"hypotheses":[13,3],"dirt":[7,3],"ussr":[14,3],"depicted":[11,3],"beans":[8,7],"offspring":[3,7],"tourism":[9,10],"jacket":[6,7],"nixon":[14,4],"messenger":[13,4],"pepper":[8,7],"portfolio":[12,10],"ingredients":[8,10],"syria":[14,3],"westminster":[14,4],"kate":[6,4],"countryside":[4,3],"baseball":[10,10],"spencer":[6,4],"dividends":[12,6],"solidarity":[14,7],"taxable":[12,7],"tourist":[9,10],"warriors":[10,6],"competitors":[2,6],"gandhi":[14,4],"lucy":[6,4],"supernatural":[3,5],"instructor":[1,8],"viewpoint":[14,6],"electrode":[5,3],"soup":[8,8],"embassy":[0,6],"photography":[11,10],"golf":[10,7],"cinema":[3,10],"symposium":[13,7],"sauce":[8,8],"epic":[8,4],"hamlet":[3,6],"mediated":[13,4],"prophecy":[3,7],"geology":[13,7],"unjust":[14,6],"neat":[13,4],"weaker":[12,7],"vacation":[9,10],"bite":[13,3],"marxist":[14,7],"indebted":[12,3],"auxiliary":[8,7],"tyranny":[14,7],"wildlife":[4,3],"carpenter":[5,10],"racism":[14,7],"uterus":[3,3],"spectacle":[3,8],"chocolate":[8,8],"hawaii":[9,3],"outdoor":[4,10],"naples":[8,3],"legitimacy":[14,3],"papa":[8,4],"energetic":[1,7],"powell":[14,3],"tennis":[10,10],"upstairs":[8,5],"glimpse":[13,6],"fossil":[6,6],"nursery":[1,7],"epoch":[13,4],"presbyterian":[14,4],"mandate":[14,7],"bureaucratic":[14,3],"persuasion":[3,7],"presumption":[14,3],"thai":[8,3],"ferry":[9,7],"jamaica":[8,4],"julius":[8,3],"moss":[3,4],"bankers":[12,7],"crust":[8,8],"continuum":[13,7],"grazing":[4,3],"rico":[8,4],"athletic":[10,10],"provoked":[3,6],"volatile":[12,3],"astronomy":[13,10],"flavor":[8,8],"debris":[3,3],"notorious":[3,4],"afghanistan":[14,3],"palestinian":[14,3],"delicious":[8,10],"weeds":[3,5],"coral":[13,6],"passim":[3,3],"inst":[4,4],"partisan":[14,8],"hare":[3,7],"priori":[13,3],"calories":[8,8],"brotherhood":[3,7],"cylindrical":[5,4],"inscribed":[11,3],"nova":[13,3],"epithelium":[13,4],"rubbed":[8,4],"salad":[8,9],"activists":[14,8],"disgrace":[14,7],"marxism":[14,3],"denounced":[14,3],"portal":[0,6],"invoked":[14,3],"gown":[6,8],"fringe":[3,6],"herbs":[8,8],"monte":[8,3],"innate":[13,3],"biochemical":[13,3],"avec":[8,3],"pants":[6,7],"sanitary":[5,7],"catalyst":[4,4],"baking":[8,10],"mutation":[13,3],"scent":[6,8],"knot":[6,6],"hamburg":[8,3],"repeal":[14,7],"consolation":[10,7],"cruise":[9,7],"queer":[3,3],"pituitary":[13,4],"catholicism":[14,3],"tuition":[1,7],"crusade":[13,6],"blair":[14,3],"chimney":[5,7],"garlic":[8,8],"dissent":[14,7],"grapes":[8,8],"tory":[14,6],"diaphragm":[5,3],"subdued":[12,6],"tensile":[5,3],"sanskrit":[13,3],"whitman":[14,3],"allotted":[12,3],"unanimous":[14,7],"welding":[5,10],"intolerable":[14,3],"ministerial":[14,7],"jewels":[6,7],"maggie":[6,3],"excretion":[13,3],"gallons":[8,4],"stuffed":[8,8],"fluorescence":[13,4],"basketball":[10,10],"prosecutor":[14,6],"ventricle":[5,4],"mccarthy":[3,3],"contrived":[3,3],"lymphocytes":[13,3],"malice":[3,6],"cautiously":[12,3],"moonlight":[3,8],"airlines":[9,7],"fischer":[5,5],"coli":[12,3],"southwestern":[4,3],"tomato":[8,8],"hinder":[3,6],"dwelt":[3,4],"recipe":[8,10],"champagne":[8,7],"glacial":[4,3],"kindred":[3,8],"circus":[3,7],"microscopy":[13,4],"worcester":[8,4],"rumors":[3,6],"peptide":[13,3],"alps":[1,3],"hearty":[8,8],"delicacy":[8,4],"tenor":[3,7],"tablespoons":[8,5],"etiology":[13,4],"polity":[14,3],"incumbent":[14,6],"fascism":[14,7],"thanksgiving":[8,8],"foil":[14,4],"jewelry":[6,10],"uganda":[14,4],"benedict":[8,5],"technicians":[5,8],"foreman":[5,7],"wholesome":[8,3],"handkerchief":[3,3],"tamil":[14,7],"lumbar":[5,3],"banished":[3,6],"transmitter":[5,3],"palate":[8,3],"slit":[13,4],"photon":[13,4],"tubular":[5,3],"tucker":[8,4],"nuns":[14,4],"endogenous":[13,3],"aromatic":[8,3],"spectroscopy":[13,3],"immoral":[14,7],"revue":[3,8],"microorganisms":[13,3],"compulsion":[3,3],"deliverance":[3,7],"observatory":[13,7],"outrage":[14,6],"comte":[8,4],"glen":[4,3],"youngsters":[1,5],"dough":[8,8],"lima":[8,4],"dodge":[5,6],"alpine":[4,6],"propensity":[12,3],"teenagers":[1,6],"racist":[14,6],"mammalian":[13,4],"toast":[8,7],"unpredictable":[3,6],"growers":[8,7],"unconstitutional":[14,3],"scanty":[6,3],"suction":[5,3],"iraqi":[14,3],"sculptor":[11,7],"barbarians":[10,7],"weiss":[8,3],"transnational":[2,3],"reactionary":[14,3],"helena":[4,4],"biochemistry":[13,3],"cutaneous":[13,4],"diving":[10,7],"rehearsal":[3,8],"oscillations":[13,5],"grease":[3,7],"inhibitory":[13,4],"gravitational":[13,3],"makeup":[6,10],"insecurity":[3,3],"cereal":[8,7],"leverage":[3,5],"kindergarten":[1,8],"synthesized":[13,4],"mustard":[8,8],"zionist":[14,7],"gorgeous":[6,7],"cabbage":[8,8],"blurred":[11,3],"unpopular":[14,8],"waiter":[8,7],"cricket":[10,10],"arrogance":[14,7],"femoral":[5,4],"pony":[10,4],"lafayette":[4,3],"microbial":[13,4],"vogue":[6,7],"despotism":[14,3],"extracellular":[13,4],"referendum":[14,8],"businessman":[2,5],"fide":[14,3],"anode":[5,4],"reel":[3,7],"atonement":[3,6],"hysterical":[3,7],"resection":[5,4],"fable":[3,7],"allegory":[11,4],"bohemia":[3,5],"inception":[3,5],"roast":[8,8],"syrup":[8,8],"phantom":[3,6],"lorraine":[8,4],"harlem":[3,4],"macbeth":[3,7],"cookies":[8,8],"lumen":[13,5],"centrifugal":[5,3],"bombers":[10,7],"embroidered":[6,4],"institutionalized":[14,3],"rebuilding":[4,3],"anomalous":[13,3],"daytime":[3,3],"programming":[0,10],"hardware":[0,10],"database":[0,10],"digital":[0,10],"server":[0,10],"linux":[0,10],"programmer":[0,10],"computers":[0,10],"computing":[0,10],"engineering":[0,10],"artificial":[0,10],"intelligence":[0,10],"python":[0,10],"javascript":[0,10],"typescript":[0,10],"open-source":[0,10],"github":[0,10],"kernel":[0,10],"api":[0,10],"coding":[0,10],"developer":[0,10],"cloud":[0,10],"devops":[0,10],"react":[0,10],"security":[0,10],"cybersecurity":[0,10],"machine":[0,10],"learn":[1,10],"student":[1,10],"lessons":[1,10],"tutorials":[1,10],"tutorial":[1,10],"curriculum":[1,10],"instruction":[1,10],"howto":[1,10],"startup":[2,10],"entrepreneurs":[2,10],"entrepreneur":[2,10],"marketing":[2,10],"corporate":[2,10],"brands":[2,10],"companies":[2,10],"ecommerce":[2,10],"founder":[2,10],"comedian":[3,10],"movies":[3,10],"concert":[3,10],"singer":[3,10],"acting":[3,10],"celebrity":[3,10],"podcast":[3,10],"outdoors":[4,10],"hiking":[4,10],"climbing":[4,10],"camping":[4,10],"mountains":[4,10],"trails":[4,10],"trekking":[4,10],"backpacking":[4,10],"kayaking":[4,10],"surfing":[4,10],"carpentry":[5,10],"mechanic":[5,10],"woodworking":[5,10],"plumbing":[5,10],"electrician":[5,10],"machinery":[5,10],"workshop":[5,10],"industrial":[5,10],"skincare":[6,10],"cosmetics":[6,10],"beauty":[6,10],"clothing":[6,10],"designer":[6,10],"outfit":[6,10],"gaming":[7,10],"games":[7,10],"gamers":[7,10],"gamer":[7,10],"videogame":[7,10],"xbox":[7,10],"playstation":[7,10],"nintendo":[7,10],"esports":[7,10],"minecraft":[7,10],"console":[7,10],"gameplay":[7,10],"cooking":[8,10],"chef":[8,10],"recipes":[8,10],"meals":[8,10],"international":[9,10],"airport":[9,10],"hotels":[9,10],"holidays":[9,10],"workout":[10,10],"fitness":[10,10],"gym":[10,10],"exercise":[10,10],"yoga":[10,10],"soccer":[10,10],"athlete":[10,10],"running":[10,10],"art":[11,10],"design":[11,10],"illustration":[11,10],"photographer":[11,10],"creative":[11,10],"artistic":[11,10],"animation":[11,10],"typography":[11,10],"banking":[12,10],"trading":[12,10],"stocks":[12,10],"bitcoin":[12,10],"investing":[12,10],"crypto":[12,10],"markets":[12,10],"physics":[13,10],"laboratory":[13,10],"mathematics":[13,10],"experiment":[13,10],"research":[13,10],"climate":[13,10],"genetics":[13,10],"politics":[14,10],"news":[14,10],"war":[14,10],"law":[14,10],"social":[14,10],"global":[14,10],"journalism":[14,10]}
const reportLink='https://collabstr.com/2026-influencer-marketing-report'
const payouts={YouTube:255,Instagram:193,TikTok:186,Twitch:127,Amazon:88,X:76}
const specialist={'Skilled trades':309,Education:307,Business:295,Entertainment:292,Outdoors:274}
const medianPayout=154
const WORTH_FACTOR=2.76
function inspectContent(documents){
const groups=categories.map(topic=>({topic,weight:0,hits:0,terms:new Set(),actions:0}))
let total=0,interactions=0,matched=0
for(const doc of documents){
let text=String(doc.text||'').slice(0,3500).replace(/<[^>]*>|https?:\/\/\S+/g,' ').toLowerCase()
let terms=Array.from(new Set(text.match(/[a-z]{3,}/g)||[]))
let signals=groups.map(()=>({s:0,words:[]}))
for(let w of terms){
let token=[w,w.replace(/s$/,''),w.replace(/ing$/,'')].find(t=>Object.hasOwn(lexicon,t))
if(!token)continue
let [k,strength]=lexicon[token];signals[k].s+=strength;signals[k].words.push(token)
}
let k=signals.reduce((i,x,j)=>x.s>signals[i].s?j:i,0)
let hit=signals[k],g=groups[k],actions=doc.actions||0
interactions+=actions
if(hit.s<8||signals.some((x,j)=>j!==k&&x.s===hit.s))continue
let weight=Math.min(3,hit.s/10)*(1+Math.min(2,Math.log10(1+actions)))*(doc.bio?.7:1)
g.weight+=weight;g.hits++;total+=weight;matched++;g.actions+=actions
hit.words.forEach(w=>g.terms.add(w))
}
let best=groups.sort((a,b)=>b.weight-a.weight)[0],share=best.weight/(total||1)
let ok=best.terms.size>=2&&share>=.35&&(best.hits>=2||best.terms.size>=3)
return {topic:ok?best.topic:null,terms:ok?[...best.terms].slice(0,5):[],docs:documents.length,hits:best.hits,matched,share,engaged:interactions?best.actions/interactions:null}
}
function shotSummary(shot) {
  const {likes,replies,reposts,impressions,views} = shot
  const actions = [likes,replies,reposts].filter(Number.isFinite)
  const events = actions.reduce((sum,n)=>sum+n,0)
  const reach = impressions ?? views
  const weighted = (likes??0) + 2*(replies??0) + 2*(reposts??0)
  const factor = 7/shot.days
  const activity = Math.sqrt(weighted*factor/300)
  const exposure = Math.sqrt((reach??0)*factor/10000)
  const performance = !actions.length ? exposure : reach==null ? activity : .7*activity+.3*exposure
  return {events:actions.length ? events : null, reach, engagement:Math.min(2.5,performance),
    rate:actions.length===3 && reach>0 ? 100*events/reach : null}
}

function quote(x){
let scan=x.scan||{},topic=scan.topic,base=payouts[x.n]||medianPayout
if(x.shot){
 const {engagement,events}=shotSummary(x.shot)
 return {raw:base*engagement*WORTH_FACTOR,base,engagement,actions:events,scan}
}
let comparable=specialist[topic]
let anchor=comparable?base*.75+comparable*.25:base
let actions=x.live?x.events:x.a*x.e/100
let active=x.live?Object.values(x.counts).filter(n=>n>0).length:null
let audience=x.a==null?1:Math.min(2,Math.pow((x.a+100)/(10000+100),.24))
let weekly=Math.min(2.5,Math.sqrt(Math.max(0,actions)/300))
let track=x.track,baseReach=Math.min(1,Math.sqrt((x.a||0)/10000)),sustained=null,context=''
if(track?.kind==='code'){
let {stars,forks,projects,active}=track
let adoption=Math.min(2,Math.log10(1+stars+2*forks)/3)
let output=Math.min(1,Math.sqrt(active/12))
sustained=.5*adoption+.3*output+.2*baseReach
context=projects+' personal projects checked, '+active+' active in 90 days, '+stars+' total stars and '+forks+(forks===1?' fork.':' forks.')+' Project activity is a portfolio signal, not audience engagement.'
}else if(track?.kind==='posts'){
sustained=.8*Math.min(2.5,Math.sqrt(track.reactions*7/30/300))+.2*baseReach
context=track.posts+' posts in 30 days with '+track.reactions.toLocaleString()+' observed reactions and replies, including the current week.'
}
let engagement=sustained===null?weekly:.6*weekly+.4*sustained
let consistency=active===null?1:.7+.3*active/7
let relevance=topic?.95+.15*scan.share+.1*(scan.engaged??.5):1
let sample=xSample(x)
if(sample){
 actions=sample.events
 active=new Set(x.xRows.filter(r=>Date.now()-r.at<604800000).map(r=>dayKey(new Date(r.at)))).size
 consistency=.7+.3*active/7
 let actionFactor=Math.sqrt(((sample.likes||0)+2*(sample.replies||0)+2*(sample.reposts||0)+Math.max(0,sample.score||0))/sample.posts/300)
 let viewFactor=Math.sqrt((sample.views||0)/sample.posts/10000)
 engagement=Math.min(2.5,sample.hasActions&&sample.views!=null?.7*actionFactor+.3*viewFactor:sample.hasActions?actionFactor:viewFactor)
}
let raw=(sample?base*audience*engagement*consistency:x.reachOnly?base*audience:anchor*audience*engagement*consistency*relevance)*WORTH_FACTOR
return {context,weekly,sustained,base,anchor,comparable,topic,scan,actions,active,audience,engagement,consistency,relevance,raw}
}
function xSample(x){
 const rows=x.xRows?.filter(r=>Date.now()-r.at<604800000)
 if(!rows?.length)return null
 const s={posts:rows.length,counts:{},events:0,platform:x.n}
 for(const key of ['likes','replies','reposts','views','score']){
  const observed=rows.filter(r=>Number.isFinite(r[key]))
  s[key]=observed.length?observed.reduce((sum,r)=>sum+r[key],0):null
 }
 for(const row of rows){
  const actions=[row.likes,row.replies,row.reposts,row.score].filter(Number.isFinite)
  if(actions.length){const key=dayKey(new Date(row.at)),n=actions.reduce((sum,v)=>sum+Math.max(0,v),0);s.counts[key]=(s.counts[key]||0)+n;s.events+=n}
 }
 s.hasActions=['likes','replies','reposts','score'].some(key=>s[key]!=null)
 return s
}
async function get(url){
let r
try{r=await fetch(url,{signal:AbortSignal.timeout(15000),credentials:'omit',cache:'no-cache'})}catch{throw Error('Could not reach the public feed. Check your connection or retry later.')}
if(!r.ok)throw Error(r.status===404?'Public profile or feed not found.':r.status===429||r.status===403?'Public access restricted or rate limit reached. Try later.':'Public feed unavailable ('+r.status+').')
return r.json()
}
function dayKey(d){return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')}
async function readProfile(item){
let docs=[],track=null,images=[],metrics=null
function note(text,actions=0,bio=false){if(text?.trim())docs.push({text,actions,bio})}
function recent(date,text,actions){
if(Date.now()-Date.parse(date)<30*86400000){
note(text,actions)
track??={kind:'posts',posts:0,reactions:0}
track.posts++;track.reactions+=actions
}}
function codeTrack(repos){
track={kind:'code',projects:repos.length,stars:0,forks:0,active:0}
for(let r of repos){
images.push(r.avatar_url);track.stars+=r.stargazers_count??r.star_count??0
track.forks+=r.forks_count||0
if(Date.now()-Date.parse(r.pushed_at||r.last_activity_at)<90*86400000)track.active++
note([r.name,r.description,r.language,...r.topics||[]].join(' '), (r.stargazers_count??r.star_count??0)+(r.forks_count||0))
}
}
let {id,n}=item,profile,a=null,scope,counts=Object.fromEntries(days().map(d=>[d.k,0]))
function observed(time,values){
 let at=Date.parse(time)
 if(!Number.isFinite(at)||at>Date.now()||Date.now()-at>=7*86400000)return
 metrics??={posts:0}
 metrics.posts++
 for(const [key,value] of Object.entries(values))if(Number.isFinite(value))metrics[key]=(metrics[key]||0)+value
}
function count(time,v=1){let k=dayKey(new Date(time));if(Object.hasOwn(counts,k)&&Number.isFinite(v))counts[k]+=v}
if(n==='GitHub'){
let base='https://api.github.com/users/'+id
let [person,repos]=await Promise.all([get(base),get(base+'/repos?sort=updated&per_page=100')])
images.push(person.avatar_url);note(person.bio,0,true);profile=person.name||person.login;a=person.followers
let original=repos.filter(r=>!r.fork&&r.owner.id===person.id);codeTrack(original);let picks=original.slice(0,3)
await Promise.all(picks.map(async r=>{

let events=await get('https://api.github.com/repos/'+encodeURIComponent(person.login)+'/'+encodeURIComponent(r.name)+'/events?per_page=100')
for(let e of events)if(e.actor?.id!==person.id&&['WatchEvent','ForkEvent','IssueCommentEvent','PullRequestReviewCommentEvent','CommitCommentEvent'].includes(e.type))count(e.created_at)
}))
scope='Stars, forks and comments by other accounts. Up to 100 public events per recently updated non-fork repository. Repositories checked: '+(picks.map(x=>x.name).join(', ')||'none')+'.'
}else if(n==='GitLab'){
let base='https://gitlab.com/api/v4/',person=(await get(base+'users?username='+id)).find(x=>x.username.toLowerCase()===id.toLowerCase())
if(!person)throw Error('GitLab user not found.')
images.push(person.avatar_url);profile=person.name||id
let original=(await get(base+'users/'+person.id+'/projects?per_page=100&order_by=last_activity_at')).filter(r=>r.namespace?.path?.toLowerCase()===id.toLowerCase());codeTrack(original);let picks=original.slice(0,3)
await Promise.all(picks.map(async r=>{

for(let e of await get(base+'projects/'+r.id+'/events?per_page=100'))if(e.author_id!==person.id&&['commented on','opened','created','approved','accepted'].includes(e.action_name)&&['Note','Issue','MergeRequest','DiffNote'].includes(e.target_type))count(e.created_at)
}))
scope='External comments, issue and merge request activity from up to 100 events per recently active personal project. Projects checked: '+(picks.map(x=>x.name).join(', ')||'none')+'.'
}else if(n==='Bluesky'){
let base='https://public.api.bsky.app/xrpc/app.bsky.',person=await get(base+'actor.getProfile?actor='+id)
images.push(person.avatar,person.banner);profile=person.displayName||person.handle;a=person.followersCount
metrics={posts:0,likes:0,replies:0,reposts:0,quotes:0};note(person.description,0,true);let {feed}=await get(base+'feed.getAuthorFeed?actor='+id+'&limit=100')
for(let {post,reason} of feed)if(!reason&&post.author.did===person.did){observed(post.record.createdAt,{likes:post.likeCount||0,replies:post.replyCount||0,reposts:post.repostCount||0,quotes:post.quoteCount||0});let embed=post.embed?.media||post.embed;images.push(embed?.images?.map(i=>i.fullsize||i.thumb),embed?.external?.thumb,embed?.thumbnail);count(post.record.createdAt,(post.likeCount||0)+(post.replyCount||0)+(post.repostCount||0)+(post.quoteCount||0));recent(post.record.createdAt,post.record.text,(post.likeCount||0)+(post.replyCount||0)+(post.repostCount||0)+(post.quoteCount||0))}
scope='Likes, replies, reposts and quotes on original posts and replies in the latest 100 feed items, grouped by publication date.'
}else if(n==='Mastodon'){
let base='https://mastodon.social/api/v1/accounts/',person=await get(base+'lookup?acct='+id)
metrics={posts:0,likes:0,replies:0,reposts:0};images.push(person.avatar_static,person.header_static);note(person.note,0,true);profile=person.display_name||id;a=person.followers_count
for(let post of await get(base+person.id+'/statuses?limit=40'))if(!post.reblog){observed(post.created_at,{likes:post.favourites_count,replies:post.replies_count,reposts:post.reblogs_count});images.push(post.media_attachments?.map(m=>m.type==="image"?m.url:m.preview_url));count(post.created_at,post.favourites_count+post.reblogs_count+post.replies_count);recent(post.created_at,post.content,post.favourites_count+post.reblogs_count+post.replies_count)}
scope='Favourites, boosts and replies on original posts from the latest 40 statuses, grouped by publication date.'
}else if(n==='DEV Community'){
let base='https://dev.to/api/',person=await get(base+'users/by_username?url='+id)
metrics={posts:0,likes:0,replies:0};images.push(person.profile_image);note(person.summary,0,true);profile=person.name||id
for(let post of await get(base+'articles?username='+id+'&per_page=100')){observed(post.published_at||post.published_timestamp,{likes:post.public_reactions_count,replies:post.comments_count});images.push(post.cover_image||post.social_image);count(post.published_at||post.published_timestamp,post.public_reactions_count+post.comments_count);recent(post.published_at||post.published_timestamp,[post.title,post.description,post.tags].join(' '),post.public_reactions_count+post.comments_count)}
scope='Reactions and comments on up to 100 articles, grouped by publication date.'
}else throw Error('Unsupported feed.')
let scan=inspectContent(docs)
if(!scan.topic&&n==='GitHub'&&track.projects){
try{
let project=await get('https://api.github.com/users/'+id+'/repos?sort=pushed&per_page=6')
let candidate=project.find(r=>!r.fork)
if(candidate){
let langs=await get('https://api.github.com/repos/'+encodeURIComponent(id)+'/'+encodeURIComponent(candidate.name)+'/languages')
note(Object.keys(langs).join(' '))
scan=inspectContent(docs)
}
}catch{}
}
return {...item,images:imageList(images),track,scan,metrics,profile:profile.trim().slice(0,44)||id,a:a??null,e:0,counts,events:Object.values(counts).reduce((s,v)=>s+v,0),scope,checked:new Date().toISOString(),error:''}
}

function imageList(){return []}
function days(){const now=new Date();return Array.from({length:7},(_,i)=>({k:dayKey(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i))}))}
export async function recover(account){
 const result=await readProfile({...account,live:true})
 const raw=quote(result).raw
 if(Number.isFinite(raw)&&raw>=0){account.worth=Math.round(raw*100)/100;account.scope='Public API'}
}
