import ReactMarkdown from "react-markdown";
import { Link } from "@jazlah/ui";
import { safeMarkdownHref } from "./markdownHref";

export { safeMarkdownHref };

export function Markdown({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  return (
    <div className={className ? `prose-legal ${className}` : "prose-legal"}>
      <ReactMarkdown
        urlTransform={(uri) => safeMarkdownHref(uri) ?? ""}
        components={{
          h1: ({ children: text }) => <h2>{text}</h2>,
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
