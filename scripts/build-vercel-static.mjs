import fs from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
execFileSync(process.execPath,['scripts/build-worker.mjs','--creator','--vercel'],{stdio:'inherit'})
const index='dist-creator/client/index.html'
await fs.writeFile(index,(await fs.readFile(index,'utf8')).replace('<head>','<head><script>globalThis.SOCIALWORTH_STATELESS=true</script>'))
await fs.copyFile(index,'dist-creator/client/home.html')
const home=await fs.readFile(index,'utf8')
await fs.writeFile('dist-creator/client/share.html',home
 .replaceAll('href="https://socialworth-six.vercel.app/"','href="https://socialworth-six.vercel.app/share"')
 .replaceAll('content="https://socialworth-six.vercel.app/"','content="https://socialworth-six.vercel.app/share"'))
await fs.copyFile('creator/socialworth-preview-c67e14169fe6.png','dist-creator/client/socialworth-preview-c67e14169fe6.png')
await fs.unlink(index)
