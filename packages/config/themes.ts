import preset from "./tailwind-preset";

export const defaults = {
  fontFamily: "Current",
  surface: "Current",
} as const;

const palette: Record<string, string> = preset.theme.colors;
const fontFamily = {
  Current: ["body", "display"],
  A: ["plex", "plex"],
  B: ["body", "body"],
  C: ["alexandria", "alexandria"],
};

const surface = {
  Current: [palette.bg, palette.paper, palette.sand, palette.line],
  "1": ["#FFFFFF", "#FBFAFA", "#F6F3F3", "#E5DEDE"],
  "2": ["#F8F8F8", "#FFFFFF", "#F1F1F1", "#DEDEDE"],
  "3": ["#FFFFFF", "#FDF8F8", "#FBF1F2", "#EDDBDC"],
};

const roles = [
  ["bg", "background"],
  ["paper", "card", "popover"],
  ["sand", "secondary", "accent"],
  ["line", "border", "input"],
];

function channels(hex: string) {
  return hex
    .slice(1)
    .match(/../g)!
    .map((pair) => parseInt(pair, 16))
    .join(" ");
}

// Keep Tailwind opacity modifiers (e.g. text-paper/80) working with runtime colors.
export const themeTokens = {
  colors: Object.fromEntries(
    roles
      .flat()
      .map((role) => [
        role,
        "rgb(var(--surface-" + role + ") / <alpha-value>)",
      ]),
  ),
  fontFamily: {
    body: ["var(--theme-body)", "sans-serif"],
    display: ["var(--theme-display)", "serif"],
  },
};

export const themeRules = Object.fromEntries([
  ...Object.entries(fontFamily).map(([key, [body, display]]) => [
    'html[data-font="' + key + '"]',
    {
      "--theme-body": "var(--font-" + body + ")",
      "--theme-display": "var(--font-" + display + ")",
    },
  ]),
  ...Object.entries(surface).map(([key, values]) => [
    'html[data-surface="' + key + '"]',
    Object.fromEntries(
      roles.flatMap((names, i) =>
        names.map((name) => ["--surface-" + name, channels(values[i])]),
      ),
    ),
  ]),
]);
