import { ImageResponse } from 'next/og';
import { site, hero } from '@/content/site';

export const dynamic = 'force-static';
export const alt = site.title;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center',
          padding: 80, color: '#fff', background: 'radial-gradient(circle at 75% 30%, #3b2478 0%, #1B1035 40%, #05060F 100%)',
        }}
      >
        <svg width="120" height="120" viewBox="0 0 24 24" fill="#FFC56B">
          <path d="M12 1.5l2.9 6.6 7.1.7-5.4 4.7 1.6 7-6.2-3.7-6.2 3.7 1.6-7L2 8.8l7.1-.7z" />
        </svg>
        <div style={{ fontSize: 28, letterSpacing: 8, color: '#5CE1E6', marginTop: 30 }}>{site.wordmark.toUpperCase()}</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 14 }}>{hero.headlineText}</div>
        <div style={{ fontSize: 30, color: '#FFC56B', marginTop: 28 }}>{hero.eyebrow}</div>
      </div>
    ),
    size,
  );
}
