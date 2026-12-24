import {sharedPreview} from '../scripts/social-preview.mjs'
import {cleanSnapshot} from '../dist-creator/server/index.js'

const site='https://socialworth-six.vercel.app'
const title='Socialworth · Your social worth is your networth'
const description='Socialworth estimates your monthly social worth from public profiles and turns it into a cinematic worth card you can share.'
const image=site+'/opengraph-image?c67e14169fe6'

export function socialMetadata(path='/', id) {
  const preview=sharedPreview(id,cleanSnapshot)
  const pageTitle=preview?'@'+preview.handle+' · Socialworth':path==='/enhance'?'Enhance X · Socialworth':title
  const pageDescription=preview?'A Socialworth card for @'+preview.handle+'. Monthly value is an estimate.':path==='/enhance'?'Design your X profile picture and banner on your device.':description
  const url=site+path+(preview?'?c='+encodeURIComponent(id):'')
  const imageUrl=preview?site+'/api/og-card?id='+encodeURIComponent(id)+'&v=1':image
  const images=[{url:imageUrl,width:1200,height:630,type:'image/png',alt:preview?'Socialworth card for @'+preview.handle:'Socialworth worth card'}]
  return {
    title:pageTitle,description:pageDescription,
    alternates:{canonical:url},
    openGraph:{type:'website',siteName:'Socialworth',title:pageTitle,description:pageDescription,url,images},
    twitter:{card:'summary_large_image',title:pageTitle,description:pageDescription,images},
  }
}
