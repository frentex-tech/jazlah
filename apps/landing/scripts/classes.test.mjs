import { RuleTester } from "eslint";
import rule from "./classes.mjs";
new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
}).run("classes", rule, {
  valid: [
    '<div className="ms-s12 md:gap-s24 text-hero"/>',
    'cn("p-s8")',
    'clsx("min-h-touch")',
  ],
  invalid: [
    'cn("translate-y-3")',
    '<div className="md:p-[7px]"/>',
    'cn("!p-s8")',
    'clsx("gap-7")',
    "cn(`lg:text-xl ${ok}`)",
    '<div className="mr-s16"/>',
    'cn("p-s12!")',
    'cn("h-11")',
  ].map((code) => ({ code, errors: 1 })),
});
