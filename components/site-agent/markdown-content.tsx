"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkBreaks from "remark-breaks";
import Link from "next/link";

/**
 * Renderer Markdown sécurisé pour les messages de l'assistant.
 * Les liens internes utilisent <Link>, les liens externes ouvrent un nouvel onglet.
 */
export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="markdown-content text-xs leading-relaxed break-words space-y-1.5">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkBreaks]}
        components={{
          // ── Liens ──
          a: ({ href, children }) => {
            if (!href) return <span>{children}</span>;
            const isExternal =
              href.startsWith("http://") || href.startsWith("https://");
            const isInternal = href.startsWith("/");

            if (isExternal) {
              return (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary underline underline-offset-2 hover:text-primary/80 transition"
                >
                  {children}
                </a>
              );
            }
            if (isInternal) {
              return (
                <Link
                  href={href}
                  className="text-primary underline underline-offset-2 hover:text-primary/80 transition"
                >
                  {children}
                </Link>
              );
            }
            return (
              <a
                href={href}
                className="text-primary underline underline-offset-2"
              >
                {children}
              </a>
            );
          },

          // ── Paragraphes ──
          p: ({ children }) => <p className="mb-1.5 last:mb-0">{children}</p>,

          // ── Gras / italique ──
          strong: ({ children }) => (
            <strong className="font-semibold">{children}</strong>
          ),
          em: ({ children }) => <em className="italic">{children}</em>,

          // ── Listes ──
          ul: ({ children }) => (
            <ul className="list-disc ml-4 space-y-0.5 my-1">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="list-decimal ml-4 space-y-0.5 my-1">{children}</ol>
          ),
          li: ({ children }) => <li className="text-xs">{children}</li>,

          // ── Code inline ──
          code: ({ children, ...props }) => {
            // @ts-expect-error - react-markdown passe des props internes
            const isBlock = props.inline === false;
            if (isBlock) {
              return (
                <code className="block rounded bg-black/5 dark:bg-white/10 p-2 text-[11px] overflow-x-auto my-1">
                  {children}
                </code>
              );
            }
            return (
              <code className="rounded bg-black/5 dark:bg-white/10 px-1 py-0.5 text-[11px]">
                {children}
              </code>
            );
          },

          // ── Titres (rarement utilisés, mais supportés) ──
          h1: ({ children }) => (
            <h3 className="text-sm font-semibold mt-2 mb-1">{children}</h3>
          ),
          h2: ({ children }) => (
            <h4 className="text-xs font-semibold mt-2 mb-1">{children}</h4>
          ),
          h3: ({ children }) => (
            <h4 className="text-xs font-semibold mt-2 mb-1">{children}</h4>
          ),

          // ── Citations ──
          blockquote: ({ children }) => (
            <blockquote className="border-l-2 border-primary/30 pl-2 italic text-muted-foreground my-1">
              {children}
            </blockquote>
          ),

          // ── Tableaux (via remark-gfm) ──
          table: ({ children }) => (
            <div className="overflow-x-auto my-1">
              <table className="text-[11px] border-collapse">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border px-1.5 py-0.5 bg-muted font-medium text-left">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border px-1.5 py-0.5">{children}</td>
          ),

          // ── Séparateur ──
          hr: () => <hr className="my-2 border-muted" />,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}