// Convert an explicitly collected Agent Reach X timeline into a local film snapshot.
import fs from 'node:fs/promises'
import {normalizeReach} from './reach-capture.mjs'
const [profileFile,timelineFile,outputFile]=process.argv.slice(2)
if(!profileFile||!timelineFile||!outputFile)throw Error('Usage: node scripts/reach-video.mjs <profile.json> <timeline.json> <output.json>')
const [profile,timeline]=await Promise.all([profileFile,timelineFile].map(file=>fs.readFile(file,'utf8').then(JSON.parse)))
const snapshot=normalizeReach(profile,timeline)
await fs.writeFile(outputFile,JSON.stringify(snapshot,null,2),{mode:0o600})
console.log(JSON.stringify({handle:snapshot.card.id,worth:snapshot.card.worth,summary:snapshot.card.summary},null,2))
