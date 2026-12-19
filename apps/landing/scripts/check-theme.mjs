import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
for (const root of ["src", "../../packages/ui"]) {
  for (const file of readdirSync(root, { recursive: true })) {
    if (!/\.(tsx?|css)$/.test(file)) continue;
    const path = join(root, file);
    if (/(?:-|colors\.)(?:paper|sand|cream|beige|brown|ember|brand-deep|brand|gold-light|gold-text|gold-bg)\b/.test(readFileSync(path, "utf8"))) {
      throw new Error("Retired storefront token in " + path);
    }
  }
}
