export const metadata = {
  metadataBase: new URL('https://socialworth-six.vercel.app'),
  title: 'Socialworth · Your social worth is your networth',
  description: 'Create a shareable social worth card from your public profiles.',
  icons: {icon: '/brand/mark.svg'},
}

export default function RootLayout({children}) {
  return <html lang="en" suppressHydrationWarning><body suppressHydrationWarning>{children}</body></html>
}
