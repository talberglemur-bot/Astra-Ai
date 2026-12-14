import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Astra AI – studieverksted',
    short_name: 'Astra AI',
    description: 'Digitale lærebøker og AI-hjelp for matte og kjemi.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f4f7fb',
    theme_color: '#f4f7fb',
    lang: 'nb',
  }
}
