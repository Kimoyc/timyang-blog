import type { MetadataRoute } from 'next';
import { siteConfig } from '../siteConfig';

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: siteConfig.title,
    short_name: siteConfig.title,
    description: siteConfig.bio,
    lang: 'zh-CN',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#101826',
    theme_color: '#101826',
    icons: [
      { src: '/pwa/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/pwa/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  };
}
