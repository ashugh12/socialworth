// Original portrait collections. Each tile contains a distinct illustrated character.
const collections=[
 ['Myth & legend','Knight|Samurai|Sorcerer|Archer|Monk|Dragon rider|Elf|Pirate|Rogue|Ranger|Alchemist|Swordmaster|Moon priestess|Ice warrior|Fire mage|Forest guardian|Desert nomad|Sea captain|Vampire noble|Wandering bard|Celestial scout|Storm summoner|Mythic explorer|Masked sentinel|Sky traveler','fantasy magic anime medieval samurai myth'],
 ['Real world','Sprinter|Football striker|Basketball athlete|Tennis player|Skateboarder|Racing driver|Dancer|Boxer|Cyclist|Swimmer|Rock guitarist|Violinist|DJ|Street photographer|Film director|Engineer|Coder|Inventor|Scientist|Architect|Fashion designer|Chef|Writer|Painter|Entrepreneur','sports tech github linkedin creator lifestyle everyday'],
 ['Future city','Space explorer|Android|Cyberpunk hacker|Biomechanical knight|Lunar pilot|Astronaut medic|Starship captain|Mechanic|Drone navigator|Robot musician|Synth detective|Solar guardian|Crystal alien|Holographic researcher|Interstellar courier|Mech pilot|Space marine|Violet telepath|Terraformer|Retro futurist|Biotech botanist|Virtual idol|Cosmic cartographer|Orbital racer|Quantum traveler','space sci fi neon future futuristic cyberpunk technology robot'],
 ['Wild worlds','Fox spirit|Cat adventurer|Owl scholar|Rabbit inventor|Wolf wanderer|Raven mage|Deer spirit|Bear mountaineer|Butterfly faerie|Tiger guardian|Koi spirit|Coral diver|Mushroom explorer|Firefly keeper|Gardener|Sunflower muse|Winter traveler|Volcano climber|Ocean voyager|Mountain guide|Forest singer|Desert astronomer|Bird keeper|Rain poet|Cloud walker','nature animal forest water garden ocean snow adventure cozy'],
 ['Motion & culture','Noir detective|Retro skater|Pastel idol|Futuristic athlete|Red opera performer|Golden desert prince|Jade warrior|Silver ballet dancer|Electric street racer|Violet witch|Arctic ranger|Blue jazz player|Green forest elf|Rose fashion artist|Masked hero|Twilight adventurer|Solar princess|Pirate navigator|Neon graffiti artist|Punk musician|Cosmic knight|Cyber journalist|Chess player|Emerald dragon hunter|Midnight oracle','cinema editorial aesthetic animation vintage style neon culture']
]
export const portraits=collections.flatMap(([group,names,tags],sheet)=>names.split('|').map((name,i)=>({name,group,tags,sheet,tile:i,src:'art/collection-'+sheet+'.jpg'})))
// Original generated editorial likenesses, separate from the illustrated library.
const techIcons=[['Steve Jobs','design product apple founder entrepreneur'],['Ada Lovelace','mathematics computing programming algorithm'],['Alan Turing','computer science mathematics cryptography ai'],['Grace Hopper','compiler programming software engineering'],['Tim Berners-Lee','web internet network inventor'],['Linus Torvalds','linux git kernel open source github coding developer']]
portraits.push(...techIcons.map(([name,tags],tile)=>({name,group:'Tech icons',tags:'technology tech pioneer engineer '+tags,sheet:5,tile,cols:3,rows:2,src:'art/tech-icons.jpg'})))
const celebrityStyles=[['Cristiano Ronaldo','football sports athlete emerald'],['Lionel Messi','football sports athlete blue'],['Taylor Swift','music pop singer lavender'],['Elon Musk','technology space founder electric'],['MrBeast','creator video digital teal'],['Virat Kohli','cricket sports athlete amber']]
portraits.push(...celebrityStyles.map(([name,tags],tile)=>({name,group:'Celebrity studies',tags:'editorial inspiration '+tags,sheet:6,tile,cols:3,rows:2,src:'art/celebrity-icons.png'})))
const groups={
 arena:['Football striker','Sprinter','Basketball athlete','Futuristic athlete'],
 neon:['Cyberpunk hacker','Coder','Android','Electric street racer','Neon graffiti artist'],
 sea:['Coral diver','Ocean voyager','Sea captain','Koi spirit'],
 peak:['Mountain guide','Bear mountaineer','Volcano climber'],
 woods:['Forest guardian','Forest singer','Gardener','Wolf wanderer'],
 frost:['Ice warrior','Winter traveler','Arctic ranger'],
 flame:['Fire mage','Dragon rider','Volcano climber'],
 space:['Space explorer','Cosmic knight','Lunar pilot','Cosmic cartographer'],
 sand:['Desert nomad','Golden desert prince','Desert astronomer'],
 music:['DJ','Wandering bard','Punk musician','Blue jazz player'],
 flower:['Butterfly faerie','Sunflower muse','Rose fashion artist'],
 anime:['Samurai','Swordmaster','Moon priestess','Jade warrior'],
 city:['Street photographer','Architect','Noir detective','Entrepreneur'],
 storm:['Storm summoner','Rain poet','Sky traveler']
}
export function choosePortrait(prompt, world, seed, variation){
 const words=prompt.toLowerCase().match(/[a-z0-9]+/g)||[]
 const exact=portraits.findIndex(p=>p.name.toLowerCase()===prompt.toLowerCase())
 if(exact!==-1&&variation===0)return exact
 const aliases=/ronaldo|cr7|messi|soccer/.test(prompt)?groups.arena:/developer|programmer|github|coding|tech/.test(prompt)?techIcons.map(([name])=>name):[]
 const candidates=portraits.map((p,i)=>{
  const title=p.name.toLowerCase(),tag=p.tags.toLowerCase()
  let score=words.reduce((a,w)=>a+(w.length>=3?(title.includes(w)?5:tag.includes(w)?1:0):0),0)
  if(aliases.includes(p.name)) score+=12
  for(const flag of world.flags)if(groups[flag]?.includes(p.name))score+=4
  return {i,score}
 }).sort((a,b)=>b.score-a.score)
 const max=candidates[0].score
 const pool=candidates.filter(c=>c.score>=Math.max(0,max-3))
 return pool[(seed+variation)%pool.length].i
}
