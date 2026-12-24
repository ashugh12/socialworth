/** @type {import('next').NextConfig} */
const config = {
  poweredByHeader: false,
  serverExternalPackages: ['@resvg/resvg-js'],
  outputFileTracingIncludes: {'/api/[[...path]]': ['./web/fonts/bricolage.ttf']},
}
export default config
