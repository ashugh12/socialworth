import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['scripts/build-worker.mjs','--creator','--vercel'],{stdio:'inherit'})
const index='dist-creator/client/index.html'
await fs.writeFile(index,(await fs.readFile(index,'utf8')).replace('<head>','<head><script>globalThis.SOCIALWORTH_STATELESS=true</script>'))
await fs.copyFile(index,'dist-creator/client/home.html')
await fs.unlink(index)
