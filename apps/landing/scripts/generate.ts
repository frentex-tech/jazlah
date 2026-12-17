import { cpSync, copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import preset from "../../../packages/config/tailwind-preset";
import customer from "../../../packages/config/customer.json";

// Ship the same sources in the standalone landing build context.
mkdirSync("src/shared/icons", { recursive: true });
copyFileSync("../../packages/icons/index.ts", "src/shared/icons/index.ts");
copyFileSync("../../packages/ui/index.tsx", "src/shared/ui.tsx");
copyFileSync("../../packages/ui/format.ts", "src/shared/format.ts");
cpSync("../../packages/icons/generated", "src/shared/icons/generated", {
  recursive: true,
});
const values = [preset.theme.extend, customer, { colors: preset.theme.colors }];
const lines = values.flatMap((group) =>
  Object.entries(group).flatMap(([key, entries]) =>
    Object.entries(entries).map(
      ([name, value]) =>
        "  --jz-" +
        key +
        "-" +
        name +
        ": " +
        (Array.isArray(value) ? value[0] : value) +
        ";",
    ),
  ),
);
writeFileSync("src/app/tokens.css", ":root {\n" + lines.join("\n") + "\n}\n");
