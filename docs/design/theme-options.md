# Landing theme and Flutter handoff

The owner preset combines IBM Plex Sans Arabic Bold, Readex Pro and surface 3. These families include Latin. Display prices share the heading face. Buttons and ordinary labels inherit Readex Pro. All font files and their OFL licenses live in apps/landing/src/fonts.

## Switching and rollback

In packages/config/themes.ts select a preset with one line.

- Owner default — `export const theme = themes.owner;`
- Previous — `export const theme = themes.previous;`

Run `pnpm generate` in apps/landing and rebuild. Commit regenerated src/app/fonts.ts and src/app/tokens.css with the selection. Next requires literal font paths, so the generator writes only the selected families. ElMessiri-Bold.ttf stays available for rollback without being bundled. The comparison route was retired after selection. The gallery remains available in development and visual CI.

For a later combination set displayFont, bodyFont and surface independently. Each family value is a filename stem. The body family needs Regular, Medium and Bold files. Display requires Bold. Visual reference changes require review.

## Flutter values

Copy the following four files with their OFL licenses when applying the selection to the app. Register the exact weights in pubspec.yaml and use the same families for Arabic and English.

| Role | Family | Asset | Weight |
|---|---|---|---|
| Display, headings and display prices | IBMPlexSansArabic | IBMPlexSansArabic-Bold.ttf | 700 |
| Body | ReadexPro | ReadexPro-Regular.ttf | 400 |
| Medium text | ReadexPro | ReadexPro-Medium.ttf | 500 |
| Bold UI text | ReadexPro | ReadexPro-Bold.ttf | 700 |

| Role | Owner | Flutter opaque color | Previous |
|---|---|---|---|
| Page / bg | #FFFFFF | Color(0xFFFFFFFF) | #F7F0E8 |
| Card, paper and popover | #FDF8F8 | Color(0xFFFDF8F8) | #FFFBF7 |
| Section band / sand | #FBF1F2 | Color(0xFFFBF1F2) | #EEDFD3 |
| Subtle line / border | #EDDBDC | Color(0xFFEDDBDC) | #E9D9CD |

Surface 3 mixes ember #8E1F26 into white at roughly 3%, 6% and 16% for paper, sand and line. Keep ink #2A1215 and brand #4A1014. The previous pairing used ElMessiri-Bold.ttf at 700 with the same Readex Pro body assets.
