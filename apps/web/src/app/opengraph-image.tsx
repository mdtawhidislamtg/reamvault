import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** OpenGraph social card rendered with the ReamVault royal-violet palette and zero third-party assets. */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: '#f6f7f9',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '18px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: '#5b21b6',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              fontSize: '28px',
              fontWeight: 700,
            }}
          >
            RV
          </div>
          <span style={{ fontSize: '32px', fontWeight: 700, color: '#14171c' }}>ReamVault</span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ fontSize: '54px', fontWeight: 700, color: '#14171c', lineHeight: 1.15 }}>
            Keep crisp scans, searchable text, and private PDFs in your own vault.
          </div>
          <div style={{ fontSize: '26px', color: '#555e6a' }}>
            Zero ads · Zero watermarks · 41-language OCR · Own backend & storage
          </div>
        </div>

        <div style={{ display: 'flex', gap: '16px' }}>
          <div
            style={{
              background: '#5b21b6',
              color: '#ffffff',
              padding: '12px 24px',
              borderRadius: '999px',
              fontSize: '22px',
              fontWeight: 600,
            }}
          >
            Open ReamVault Workspace
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
