import { RuleTester } from "eslint";
import rule, { uiExports } from "./single-ui.mjs";
import assert from "node:assert/strict";

assert.ok(uiExports.has("Button"), "expected Button in packages/ui exports");
assert.ok(uiExports.has("TextField"), "expected TextField in packages/ui exports");
assert.ok(uiExports.has("PhoneField"), "expected PhoneField in packages/ui exports");
assert.ok(uiExports.has("OtpField"), "expected OtpField in packages/ui exports");
assert.ok(uiExports.has("Select"), "expected Select in packages/ui exports");
assert.ok(uiExports.has("Dialog"), "expected Dialog in packages/ui exports");
assert.ok(uiExports.has("Sheet"), "expected Sheet in packages/ui exports");

new RuleTester({
  languageOptions: {
    ecmaVersion: 2022,
    sourceType: "module",
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
}).run("single-ui", rule, {
  valid: [
    'import { Button, TextField, Sheet } from "@jazlah/ui";',
    'import * as UI from "@jazlah/ui";',
    'import { sar, formatNumber, weight } from "@jazlah/ui/format";',
    'import { BasketIcon, Logo } from "@jazlah/icons";',
    'export function MapPicker() { return null; }',
    'const CustomHeader = () => null;',
  ],
  invalid: [
    // Importing UI primitives from non-@jazlah/ui paths
    {
      code: 'import { Button } from "@/shared/ui";',
      errors: [{ message: /@jazlah\/ui/ }],
    },
    {
      code: 'import { sar } from "@/shared/format";',
      errors: [{ message: /@jazlah\/ui/ }],
    },
    {
      code: 'import { TextField } from "../../packages/ui";',
      errors: [{ message: /@jazlah\/ui/ }],
    },
    {
      code: 'import { PhoneField } from "@/components/PhoneField";',
      errors: [{ message: /PhoneField/ }],
    },
    // Redefining or re-exporting packages/ui components inside apps/landing
    {
      code: 'export function Button() { return null; }',
      errors: [{ message: /Button/ }],
    },
    {
      code: 'const Dialog = () => null;',
      errors: [{ message: /Dialog/ }],
    },
    {
      code: 'export class Select {}',
      errors: [{ message: /Select/ }],
    },
    {
      code: 'export { OtpField } from "@jazlah/ui";',
      errors: [{ message: /OtpField/ }],
    },
    {
      code: 'const Local = () => null; export { Local as Sheet };',
      errors: [{ message: /Sheet/ }],
    },
    // Importing icons from non-@jazlah/icons paths
    {
      code: 'import { BasketIcon } from "@/shared/icons";',
      errors: [{ message: /@jazlah\/icons/ }],
    },
    {
      code: 'import { Logo } from "../../packages/icons";',
      errors: [{ message: /@jazlah\/icons/ }],
    },
    {
      code: 'import { BasketIcon } from "@phosphor-icons/react/ssr";',
      errors: [{ message: /@jazlah\/icons/ }],
    },
  ],
});
