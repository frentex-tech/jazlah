const font = "IBMPlexSansArabic";
export const theme = { displayFont: font, bodyFont: font };

// The website shares the mobile app's palette (apps/mobile/lib/app/theme/tokens.dart): warm canvas, oxblood, ember, gold.
const oxblood = "#4A1014";
const white = "#FFFFFF";
export const landingColors = {
  transparent: "transparent", current: "currentColor",
  white, canvas: "#F7F0E8", surface: "#FFFBF7", "surface-muted": "#EFE4D8",
  "header-bg": oxblood, "header-fg": white,
  border: "#E9D9CD", "border-strong": "#D3BBAC",
  ink: "#2A1215", "ink-2": "#55383A", "ink-3": "#755C59",
  primary: "#8E1F26", "primary-hover": "#751920",
  "primary-pressed": "#64151B", "primary-soft": "#F8E7E3",
  "primary-deep": oxblood, "primary-night": "#240709", control: "#8A706C",
  gold: "#C99A52", "gold-soft": "#F6EBD6", "gold-bright": "#D9AE62",
  success: "#226344", warning: "#805100",
  danger: "#AE2029", "danger-bg": "#F8E7E3", info: "#245477",
};
