import fs from 'node:fs/promises'
import path from 'node:path'
import LegacyEditor from '../../components/LegacyEditor'
import {socialMetadata} from '../../lib/social-metadata'
import {notFound} from 'next/navigation'

export const dynamic='force-dynamic'

async function routeInfo(params) {
  const {slug=[]}=await params
  const route='/'+slug.join('/')
  if(!['/','/share','/enhance'].includes(route))notFound()
  return route
}
export async function generateMetadata({params,searchParams}) {
  const route=await routeInfo(params)
  const query=await searchParams
  return socialMetadata(route,typeof query.c==='string'?query.c:undefined)
}
export default async function Page({params}) {
  const route=await routeInfo(params)
  const enhance=route==='/enhance'
  const html=await fs.readFile(path.join(process.cwd(),'creator',enhance?'enhance.html':'index.html'),'utf8')
  const markup=html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1]
  if(!markup)throw new Error('Editor markup is missing')
  return <LegacyEditor markup={markup} enhance={enhance}/>
}
