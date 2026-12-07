import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Delicious&Fit',
    short_name: 'Delicious&Fit',
    start_url: '/hoy',
    display: 'standalone',
    background_color: '#f6f6f6',
    theme_color: '#2e9b3e',
    icons: [
      { src: '/icon/192', sizes: '192x192', type: 'image/png' },
      { src: '/icon/512', sizes: '512x512', type: 'image/png' },
    ],
  }
}
