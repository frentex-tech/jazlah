# Dashboard fonts

Unmodified static TrueType files matching the Jazla website identity (`apps/landing/src/fonts`). Each file contains Arabic and Latin glyphs.

Both families are licensed under SIL Open Font License 1.1, which permits embedding and redistribution with software when the copyright and licence are included. The original licences are adjacent:

- IBM Plex Sans Arabic: `OFL-ibmplexsansarabic.txt` (weights 400, 500, 600, 700)
- Changa: `OFL-Changa.txt` (ExtraBold 800)

`fonts.ts` uses only `next/font/local`, retaining the `--font-body` and `--font-display` CSS variables and `display: swap`. `fallback.css` provides Arial fallback metrics to reduce layout shift while the local fonts load.
