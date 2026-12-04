# Dashboard fonts

Unmodified static TrueType files downloaded from the official Google Fonts CSS API on 2026-12-03. Each file contains Arabic and Latin glyphs; the full files preserve the existing glyph coverage without runtime subset selection. Only the existing normal weights are registered.

Source query: https://fonts.googleapis.com/css2?family=Readex+Pro:wght@300;400;500;700&family=El+Messiri:wght@700&display=swap

Both families are licensed under SIL Open Font License 1.1, which permits embedding and redistribution with software when the copyright and licence are included. The original licences are adjacent:

- Readex Pro: `Readex-Pro-OFL.txt` (https://github.com/google/fonts/blob/main/ofl/readexpro/OFL.txt).
- El Messiri: `El-Messiri-OFL.txt` (https://github.com/google/fonts/blob/main/ofl/elmessiri/OFL.txt).

## Original files

| File | Official download | SHA-256 |
| --- | --- | --- |
| el-messiri-700.ttf | https://fonts.gstatic.com/s/elmessiri/v25/K2FhfZBRmr9vQ1pHEey6GIGo8_pv3myYjuUXfK5g.ttf | 0ad7d761bbcc73204e10db9264595fcebe4e85bc5dd57489ea8ca6d229e1b267 |
| readex-pro-300.ttf | https://fonts.gstatic.com/s/readexpro/v27/SLXnc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2KY8TL0kGZN6blTCv0Smgg.ttf | b894ee34e6e09cca72039e6ec54bd2286d4e005b3b3c9472cea8b986fd58129f |
| readex-pro-400.ttf | https://fonts.gstatic.com/s/readexpro/v27/SLXnc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2KY8TL0kGZN6blTC4USmgg.ttf | 843e9e39e53e36e835e73f15573bf3589e2e60932bd5d6512d01672d1bd5792e |
| readex-pro-500.ttf | https://fonts.gstatic.com/s/readexpro/v27/SLXnc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2KY8TL0kGZN6blTC00Smgg.ttf | dac14603167eac33b47f76251dbfdebd21f021562dd5ec5e872c07fc6e782a27 |
| readex-pro-700.ttf | https://fonts.gstatic.com/s/readexpro/v27/SLXnc1bJ7HE5YDoGPuzj_dh8uc7wUy8ZQQyX2KY8TL0kGZN6blTCBkOmgg.ttf | c565197127a3d28c9be69fd3925f691a35fe9a94703cc2ca261606700d393d5a |


`fonts.ts` uses only `next/font/local`, retaining the CSS variables and `display: swap`. `fallback.css` preserves the Arial fallback metrics previously emitted by `next/font/google`; local font auto-adjustment would otherwise calculate different metrics. No CSS in this directory requests the download URLs.
