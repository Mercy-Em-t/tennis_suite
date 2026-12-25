import { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Tennis Suite — Referee Console',
    short_name: 'Referee',
    description: 'Live match scoring console for Tennis Suite referees. Optimised for outdoor court conditions.',
    start_url: '/app/dashboards/referee',
    display: 'standalone',
    background_color: '#070b10',
    theme_color: '#070b10',
    icons: [
      {
        src: '/icons/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
  };
}
