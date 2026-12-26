// Headings use one face of Changa, whose squared letters match the logo; reading text stays IBM Plex Sans Arabic.
export const theme = { displayFont: "Changa-ExtraBold", bodyFont: "IBMPlexSansArabic" };

// The colours of the Jazla packaging: maroon, gold and dune on a white page.
const oxblood = "#4A0D18";
const white = "#FFFFFF";
export const landingColors = {
  transparent: "transparent", current: "currentColor",
  white, canvas: white, surface: white, "surface-muted": "#F8EFE0",
  dune: "#F1DCB4", "dune-deep": "#E2BF85",
  "header-bg": "#2A070C", "header-fg": white,
  border: "#E9D9CD", "border-strong": "#D3BBAC",
  ink: "#2A1215", "ink-2": "#55383A", "ink-3": "#755C59",
  primary: "#9B1C26", "primary-hover": "#7E141D",
  "primary-pressed": "#69101A", "primary-soft": "#F8E7E3",
  "primary-deep": oxblood, "primary-night": "#2A070C", control: "#8A706C",
  gold: "#C99A52", "gold-soft": "#F6EBD6", "gold-bright": "#D9AE62",
  success: "#226344", warning: "#805100",
  danger: "#AE2029", "danger-bg": "#F8E7E3", info: "#245477",
};

// Dashboard palette overrides on top of the shared token set (docs/design/tokens.json).
export const dashboardColors = {
  bg: "#FFFFFF",
  paper: "#FFFFFF",
  sand: "#F8F4F1",
  line: "#E8DDD6",
  muted: "#755C59",
  brand: "#2A070C",
  "brand-2": "#4A0D18",
  ember: "#9B1C26",
  "ember-2": "#7E141D",
} as const;
