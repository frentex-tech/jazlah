import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode } from "react";

export type Section = { id: string; title: string };
const idAt = (index: number) => `s${index + 1}`;

const textOf = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) => (isValidElement<{ children?: ReactNode }>(child) ? textOf(child.props.children) : String(child)))
    .join("");

/** The headings of a text written in JSX, and that text with an anchor on each of them. */
export function withAnchors(body: ReactElement<{ children?: ReactNode }>): { sections: Section[]; body: ReactNode } {
  const sections: Section[] = [];
  const anchored = Children.map(body.props.children, (child) => {
    if (!isValidElement<{ children?: ReactNode; id?: string }>(child) || child.type !== "h2") return child;
    const id = idAt(sections.length);
    sections.push({ id, title: textOf(child.props.children) });
    return cloneElement(child, { id });
  });
  return { sections, body: anchored };
}

/** The headings of a dashboard text: Markdown shows its first two levels as one. */
export function markdownSections(markdown: string): Section[] {
  return [...markdown.matchAll(/^#{1,2} +(.+?) *#*$/gm)].map((match, i) => ({
    id: idAt(i),
    title: (match[1] ?? "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, ""),
  }));
}
