import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'ReamVault',
    short_name: 'ReamVault',
    description: 'Zero-ad document scanner, 41-language OCR, signatures, and private PDF vault.',
    start_url: '/app',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#5b21b6',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
    ],
  };
}
