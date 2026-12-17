import preset from "./tailwind-preset";

const palette: Record<string, string> = preset.theme.colors;
const previous = {
  displayFont: "ElMessiri",
  bodyFont: "ReadexPro",
  surface: {
    bg: palette.bg,
    paper: palette.paper,
    sand: palette.sand,
    line: palette.line,
  },
};

export const themes = {
  previous,
  owner: {
    displayFont: "IBMPlexSansArabic",
    bodyFont: "ReadexPro",
    surface: {
      bg: "#FFFFFF",
      paper: "#FDF8F8",
      sand: "#FBF1F2",
      line: "#EDDBDC",
    },
  },
};

export const theme = themes.owner;

// Landing only. Keep shared dashboard defaults untouched.
const { bg, paper, sand, line } = theme.surface;
export const landingColors = {
  ...preset.theme.colors,
  ...theme.surface,
  background: bg,
  card: paper,
  popover: paper,
  secondary: sand,
  accent: sand,
  border: line,
  input: line,
};
