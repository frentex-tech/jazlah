import { cpSync } from "node:fs";
const root = ".next/standalone/apps/landing/";
for (const path of [".next/static", "public"])
  cpSync(path, root + path, { recursive: true });
await import("../" + root + "server.js");
