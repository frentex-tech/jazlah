# Landing theme review

In packages/config/themes.ts change either line in defaults independently, rebuild and redeploy.

- Set `fontFamily: "A",` for IBM Plex Sans Arabic, "B" for Readex Pro or "C" for Alexandria. Each supplies both Arabic and Latin in the same files.
- Set `surface: "3",` for burgundy, "1" for warm white or "2" for neutral.
- Roll back by returning either or both to "Current" and rebuilding. Current pairs Readex Pro body with El Messiri Bold display.

Dev or GALLERY_TEST exports only, e.g. /ar/_theme/item/?font=A&surface=3&id=demo. Replace item with home, products or gallery and ar with en. Use a real catalog ID outside mocked CI. Open index.html in the extracted theme-options artifact to compare full pages. Sheets crop the top of each capture. Arabic prices use Latin digits per the shared formatter.

## Flutter handoff

Register assets from apps/landing/src/fonts with their accompanying OFL licenses. A uses IBMPlexSansArabic-Regular.ttf, IBMPlexSansArabic-Medium.ttf and IBMPlexSansArabic-Bold.ttf. B uses ReadexPro-Regular.ttf, ReadexPro-Medium.ttf and ReadexPro-Bold.ttf. Map these in order to 400, 500 and 700. C uses Alexandria.ttf with variable wght 400/500/700. Current display uses ElMessiri-Bold.ttf at 700.

| Surface | Page | Card / paper | Band / sand | Line |
|---|---|---|---|---|
| Current | #F7F0E8 | #FFFBF7 | #EEDFD3 | #E9D9CD |
| 1 | #FFFFFF | #FBFAFA | #F6F3F3 | #E5DEDE |
| 2 | #F8F8F8 | #FFFFFF | #F1F1F1 | #DEDEDE |
| 3 | #FFFFFF | #FDF8F8 | #FBF1F2 | #EDDBDC |

1 mixes ink #2A1215 into white at roughly 2%, 5% and 14% to outline content without yellow. 2 equalizes channels of ink tints for an achromatic canvas and white cards. 3 mixes ember #8E1F26 into white at 3%, 6% and 16%, echoing the brand in paper and sand sections. Lines are decorative. Controls retain their stronger outlines.
