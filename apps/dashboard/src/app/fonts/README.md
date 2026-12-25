# Dashboard fonts

Unmodified static TrueType files matching the Jazla website identity (`apps/landing/src/fonts`). Each file contains Arabic and Latin glyphs.

Both families are licensed under SIL Open Font License 1.1, which permits embedding and redistribution with software when the copyright and licence are included. The original licences are adjacent:

- IBM Plex Sans Arabic: `OFL-ibmplexsansarabic.txt` (weights 400, 500, 600, 700)
- Changa: `OFL-Changa.txt` (ExtraBold 800)

## Files

| File | SHA-256 |
| --- | --- |
| `Changa-ExtraBold.ttf` | `772de9fd85561a661b612b4db6959030c1cdc9fb86f66b6ac34f7c868b02b56d` |
| `IBMPlexSansArabic-Regular.ttf` | `6f611412270a132bbac838da9259d4c68569b4175f3b3b8fa3fa36a30b56dab9` |
| `IBMPlexSansArabic-Medium.ttf` | `b8363ab9f733dfa4f8e96b8b2102c24b5cf4110fb96d1d3d9a9412f6fb49cf74` |
| `IBMPlexSansArabic-SemiBold.ttf` | `597bd5502e5997be4414e4c9c88834b30ff3784250c84f20bce2b20e53ebd467` |
| `IBMPlexSansArabic-Bold.ttf` | `691e0c891a38637ae6bbdb69700f8042cb0724a137bee615068ffdb92244f61f` |

`fonts.ts` uses only `next/font/local`, retaining the `--font-body` and `--font-display` CSS variables and `display: swap`. `fallback.css` provides Arial fallback metrics computed from each font's `head`, `hhea`, and `OS/2` tables to reduce layout shift while the local fonts load.
