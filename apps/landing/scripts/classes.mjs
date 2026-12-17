import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const tokens = require("../../../packages/config/customer.json");
const scale = new Set([
  "0",
  "auto",
  "full",
  "screen",
  "min",
  "max",
  "fit",
  ...Object.keys(tokens.spacing),
  ...require("../../../docs/design/tokens.json").spacing.scale.map(
    (x) => "s" + x,
  ),
]);
function bad(token) {
  const u = token.split(":").pop().replace(/^-/, "");
  if (
    /[[\]!]/.test(token) ||
    /^(left|right|ml|mr|pl|pr|text-left|text-right|float-left|float-right|border-l|border-r|rounded-l|rounded-r)(-|$)/.test(
      u,
    )
  )
    return true;
  if (/^text-(xs|sm|base|lg|xl|\d+xl)(\/|$)/.test(u)) return true;
  const match =
    /^((?:min-|max-)?[wh]|size|[mp][setbxy]?|gap(?:-[xy])?|translate-[xy]|space-[xy]|top|bottom|start|end|inset(?:-[xy])?)-(.+)$/.exec(
      u,
    );
  if (!match) return false;
  const [, key, value] = match;
  if (
    key === "max-w" &&
    (/^(sm|md|lg|xl|2xl|6xl|none)$/.test(value) || value in tokens.maxWidth)
  )
    return false;
  if (key === "min-h" && value in tokens.minHeight) return false;
  return (
    !scale.has(value) &&
    !(/^([wh]|size)$/.test(key) && /^\d+\/\d+$/.test(value))
  );
}
export default {
  meta: { schema: [] },
  create(context) {
    function inspect(node) {
      const str = node.type === "Literal" ? node.value : node.value.raw;
      if (typeof str !== "string") return;
      for (let p = node.parent; p; p = p.parent) {
        if (
          (p.type === "JSXAttribute" && p.name.name === "className") ||
          (p.type === "CallExpression" &&
            ["cn", "clsx", "cva"].includes(p.callee.name)) ||
          (p.type === "VariableDeclarator" &&
            /^(cls|base|BUTTON.*|className)$/.test(p.id.name))
        ) {
          for (const t of str.split(/\s+/))
            if (bad(t))
              context.report({
                node,
                message: "Use a logical token instead of " + t,
              });
          break;
        }
      }
    }
    return { Literal: inspect, TemplateElement: inspect };
  },
};
