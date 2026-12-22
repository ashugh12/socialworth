import {execFileSync} from 'node:child_process'
if(process.env.VERCEL)execFileSync(process.execPath,['scripts/build-worker.mjs','--creator','--vercel'],{stdio:'inherit'})
