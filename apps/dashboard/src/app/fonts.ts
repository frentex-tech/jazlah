import localFont from 'next/font/local';
import './fonts/fallback.css';

// Build fonts from docs/design/tokens.json (font.*.family). Figma uses Thmanyah; not bundled until its licence is checked.
// Official Google Fonts binaries and redistribution licences are in ./fonts (see its README).
export const body = localFont({
  src: [
    { path: './fonts/readex-pro-300.ttf', weight: '300', style: 'normal' },
    { path: './fonts/readex-pro-400.ttf', weight: '400', style: 'normal' },
    { path: './fonts/readex-pro-500.ttf', weight: '500', style: 'normal' },
    { path: './fonts/readex-pro-700.ttf', weight: '700', style: 'normal' },
  ],
  adjustFontFallback: false,
  fallback: ['Readex Pro Fallback'],
  variable: '--font-body',
  display: 'swap',
});

export const display = localFont({
  src: [{ path: './fonts/el-messiri-700.ttf', weight: '700', style: 'normal' }],
  adjustFontFallback: false,
  fallback: ['El Messiri Fallback'],
  variable: '--font-display',
  display: 'swap',
});
