import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const uiSourcePath = fileURLToPath(
  new URL("../../../packages/ui/index.tsx", import.meta.url),
);
const uiSource = readFileSync(uiSourcePath, "utf8");

export const uiExports = new Set(
  Array.from(
    uiSource.matchAll(/^export\s+(?:function|const|class)\s+([A-Z][A-Za-z0-9]*)\b/gm),
    (match) => match[1],
  ),
);

const ALLOWED_SOURCES = new Set([
  "@jazlah/ui",
  "@jazlah/ui/format",
  "@jazlah/icons",
]);
const BANNED_SOURCE_RE =
  /(?:^|\/)(?:shared\/(?:ui|format|icons)|packages\/(?:ui|icons)(?:\/.*)?)$/;
const BANNED_ICON_SOURCE_RE = /^@phosphor-icons\//;

export default {
  meta: {
    type: "problem",
    docs: {
      description:
        "Enforce @jazlah/ui as the single UI component library in apps/landing",
    },
    schema: [],
  },
  create(context) {
    return {
      ImportDeclaration(node) {
        if (node.importKind === "type") return;
        const source = node.source?.value;
        if (typeof source !== "string" || ALLOWED_SOURCES.has(source)) return;

        if (BANNED_SOURCE_RE.test(source) || BANNED_ICON_SOURCE_RE.test(source)) {
          const isIcon =
            BANNED_ICON_SOURCE_RE.test(source) || /(?:^|\/)(?:shared|packages)\/icons/.test(source);
          context.report({
            node: node.source,
            message: isIcon
              ? `Import icons from "@jazlah/icons" instead of "${source}".`
              : `Import UI components and formatters from "@jazlah/ui" (or "@jazlah/ui/format") instead of "${source}".`,
          });
          return;
        }

        for (const spec of node.specifiers ?? []) {
          if (
            spec.type === "ImportSpecifier" &&
            spec.importKind !== "type" &&
            spec.imported?.type === "Identifier" &&
            uiExports.has(spec.imported.name)
          ) {
            context.report({
              node: spec,
              message: `UI primitive "${spec.imported.name}" must be imported from "@jazlah/ui", not "${source}".`,
            });
          }
        }
      },

      FunctionDeclaration(node) {
        if (node.id && uiExports.has(node.id.name)) {
          context.report({
            node: node.id,
            message: `Do not redefine packages/ui component "${node.id.name}" in apps/landing; import it from "@jazlah/ui".`,
          });
        }
      },

      ClassDeclaration(node) {
        if (node.id && uiExports.has(node.id.name)) {
          context.report({
            node: node.id,
            message: `Do not redefine packages/ui component "${node.id.name}" in apps/landing; import it from "@jazlah/ui".`,
          });
        }
      },

      VariableDeclarator(node) {
        if (
          node.id?.type === "Identifier" &&
          uiExports.has(node.id.name)
        ) {
          context.report({
            node: node.id,
            message: `Do not redefine packages/ui component "${node.id.name}" in apps/landing; import it from "@jazlah/ui".`,
          });
        }
      },

      ExportNamedDeclaration(node) {
        for (const spec of node.specifiers ?? []) {
          const exportedName =
            spec.exported?.type === "Identifier" ? spec.exported.name : null;
          if (exportedName && uiExports.has(exportedName)) {
            context.report({
              node: spec,
              message: `Do not re-export packages/ui component "${exportedName}" from apps/landing; consumers must import from "@jazlah/ui".`,
            });
          }
        }
      },
    };
  },
};
