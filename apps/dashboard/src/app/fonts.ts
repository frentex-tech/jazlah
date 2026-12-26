import localFont from 'next/font/local';
import './fonts/fallback.css';

// Dashboard fonts matching the Jazla website identity (packages/config/themes.ts):
// IBM Plex Sans Arabic for UI text and Changa ExtraBold for page titles.
// Official Google Fonts binaries and SIL OFL 1.1 licences are in ./fonts (see its README).
export const body = localFont({
  src: [
    { path: './fonts/IBMPlexSansArabic-Regular.ttf', weight: '400', style: 'normal' },
    { path: './fonts/IBMPlexSansArabic-Medium.ttf', weight: '500', style: 'normal' },
    { path: './fonts/IBMPlexSansArabic-SemiBold.ttf', weight: '600', style: 'normal' },
    { path: './fonts/IBMPlexSansArabic-Bold.ttf', weight: '700', style: 'normal' },
  ],
  adjustFontFallback: false,
  fallback: ['IBM Plex Sans Arabic Fallback'],
  variable: '--font-body',
  display: 'swap',
});

export const display = localFont({
  src: [{ path: './fonts/Changa-ExtraBold.ttf', weight: '800', style: 'normal' }],
  adjustFontFallback: false,
  fallback: ['Changa Fallback'],
  variable: '--font-display',
  display: 'swap',
});
