import ReactMarkdown from "react-markdown";
import { Link } from "@jazlah/ui";
import { safeMarkdownHref } from "./markdownHref";
import type { Section } from "./sections";

export { safeMarkdownHref };

export function Markdown({
  children,
  className = "",
  sections = [],
}: {
  children: string;
  className?: string;
  /** The text's headings (markdownSections), to give each its anchor. */
  sections?: Section[];
}) {
  const anchor = (text: unknown) => sections.find((section) => section.title === text)?.id;
  return (
    <div className={className ? `prose-legal ${className}` : "prose-legal"}>
      <ReactMarkdown
        urlTransform={(uri) => safeMarkdownHref(uri) ?? ""}
        components={{
          h1: ({ children: text }) => <h2 id={anchor(text)}>{text}</h2>,
          h2: ({ children: text }) => <h2 id={anchor(text)}>{text}</h2>,
          a: ({ href, children: text }) => {
            const safe = safeMarkdownHref(href);
            if (!safe) return <span>{text}</span>;
            const external = safe.startsWith("https://");
            return (
              <Link
                href={safe}
                target={external ? "_blank" : undefined}
                rel={external ? "noopener noreferrer" : undefined}
              >
                {text}
              </Link>
            );
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
