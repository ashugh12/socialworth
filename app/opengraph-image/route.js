import fs from 'node:fs/promises'
import path from 'node:path'
export const runtime='nodejs'
export async function GET() {
  const image=await fs.readFile(path.join(process.cwd(),'creator/socialworth-preview-c67e14169fe6.png'))
  return new Response(image,{headers:{'Content-Type':'image/png','Cache-Control':'public, max-age=3600, s-maxage=86400'}})
}
