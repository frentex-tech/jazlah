import { FlatCompat } from "@eslint/eslintrc";
import ts from "typescript-eslint";
import classes from "./scripts/classes.mjs";
import singleUi from "./scripts/single-ui.mjs";
const banned = ["value", "value.raw"].map(
  (key, i) =>
    (i ? "TemplateElement" : "Literal") +
    "[" +
    key +
    "=/#([a-fA-F0-9]{3,4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})\\b|rgba?\\(|\\b(ml|mr|pl|pr|left|right)-\\d+\\b/]",
);
export default [
  { ignores: ["src/shared/icons/generated/**", "out/**", ".next/**"] },
  ...new FlatCompat({ baseDirectory: import.meta.dirname }).extends(
    "next/core-web-vitals",
  ),
  {
    files: ["src/**/*.{ts,tsx}"],
    languageOptions: { parser: ts.parser },
    plugins: { customer: { rules: { classes, "single-ui": singleUi } } },
    rules: {
      "@next/next/no-img-element": "off",
      "customer/classes": "error",
      "customer/single-ui": "error",
      "jsx-a11y/label-has-associated-control": "error",
      "jsx-a11y/control-has-associated-label": "error",
      "no-restricted-syntax": ["error", ...banned],
    },
  },
  {
    files: ["src/{app,features,components,content}/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...banned,
        "JSXOpeningElement[name.name=/^(button|input|select|textarea|svg|a)$/]",
      ],
    },
  },
];
