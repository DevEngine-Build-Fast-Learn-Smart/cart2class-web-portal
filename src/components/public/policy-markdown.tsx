import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Small, dependency-free markdown renderer for admin-authored public policies.
 * Supports: #/##/### headings, paragraphs, - / * / 1. lists, > quotes, ---,
 * **bold**, *italic*, `code`, [links](url) and bare email/URL autolinks.
 * Raw HTML is never rendered.
 */

type Block =
  | { type: "h2" | "h3"; text: string; id: string }
  | { type: "p"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "quote"; text: string }
  | { type: "hr" };

export type PolicyHeading = { id: string; text: string };

function slugify(text: string) {
  return (
    text
      .toLowerCase()
      .replace(/[*_`[\]()]/g, "")
      .replace(/&/g, "and")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "section"
  );
}

export function parsePolicyMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  const used = new Map<string, number>();
  const uniqueId = (text: string) => {
    const base = slugify(text);
    const count = used.get(base) ?? 0;
    used.set(base, count + 1);
    return count ? `${base}-${count + 1}` : base;
  };

  let paragraph: string[] = [];
  let list: { type: "ul" | "ol"; items: string[] } | null = null;
  let quote: string[] = [];

  const flush = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ") });
    if (list) blocks.push(list);
    if (quote.length) blocks.push({ type: "quote", text: quote.join(" ") });
    paragraph = [];
    list = null;
    quote = [];
  };

  for (const rawLine of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) {
      flush();
      continue;
    }

    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      flush();
      const text = heading[2].replace(/\s+#+$/, "").trim();
      blocks.push({ type: heading[1].length >= 3 ? "h3" : "h2", text, id: uniqueId(text) });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      flush();
      blocks.push({ type: "hr" });
      continue;
    }

    const bullet = /^[-*•]\s+(.*)$/.exec(line);
    const ordered = /^\d+[.)]\s+(.*)$/.exec(line);
    if (bullet || ordered) {
      const type = bullet ? "ul" : "ol";
      const text = (bullet ?? ordered)![1];
      if (paragraph.length || quote.length || (list && list.type !== type)) flush();
      if (!list) list = { type, items: [] };
      list.items.push(text);
      continue;
    }

    const quoted = /^>\s?(.*)$/.exec(line);
    if (quoted) {
      if (paragraph.length || list) flush();
      quote.push(quoted[1]);
      continue;
    }

    if (list) {
      // Continuation of the previous list item.
      list.items[list.items.length - 1] += ` ${line}`;
      continue;
    }
    if (quote.length) flush();
    paragraph.push(line);
  }
  flush();
  return blocks;
}

export function getPolicyHeadings(blocks: Block[]): PolicyHeading[] {
  return blocks.flatMap((b) => (b.type === "h2" ? [{ id: b.id, text: b.text }] : []));
}

function safeHref(url: string): string | null {
  const value = url.trim();
  if (/^(https?:|mailto:|tel:)/i.test(value)) return value;
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  if (value.startsWith("#")) return value;
  return null;
}

const INLINE =
  /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)\s]+\)|\*[^*\s][^*]*\*|_[^_\s][^_]*_|https?:\/\/[^\s<>()]+[^\s<>().,;:!?'"]|[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/gi;

const linkClass =
  "font-semibold text-blue-700 underline decoration-blue-200 underline-offset-4 transition hover:text-blue-900 hover:decoration-blue-400";

function renderInline(text: string, keyPrefix = "i"): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  let index = 0;
  for (const match of text.matchAll(INLINE)) {
    const token = match[0];
    const start = match.index ?? 0;
    if (start > last) out.push(text.slice(last, start));
    const key = `${keyPrefix}-${index++}`;

    if (token.startsWith("**") || token.startsWith("__")) {
      out.push(
        <strong key={key} className="font-bold text-slate-900">
          {renderInline(token.slice(2, -2), key)}
        </strong>,
      );
    } else if (token.startsWith("`")) {
      out.push(
        <code key={key} className="rounded bg-slate-100 px-1.5 py-0.5 text-[0.9em] text-slate-800">
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith("[")) {
      const parts = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(token);
      const href = parts ? safeHref(parts[2]) : null;
      if (parts && href) {
        out.push(
          href.startsWith("/") || href.startsWith("#") ? (
            <Link key={key} href={href} className={linkClass}>
              {renderInline(parts[1], key)}
            </Link>
          ) : (
            <a
              key={key}
              href={href}
              className={linkClass}
              {...(/^https?:/i.test(href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            >
              {renderInline(parts[1], key)}
            </a>
          ),
        );
      } else {
        out.push(parts ? parts[1] : token);
      }
    } else if (/^https?:\/\//i.test(token)) {
      out.push(
        <a key={key} href={token} target="_blank" rel="noopener noreferrer" className={linkClass}>
          {token}
        </a>,
      );
    } else if (token.includes("@") && !token.startsWith("*") && !token.startsWith("_")) {
      out.push(
        <a key={key} href={`mailto:${token}`} className={linkClass}>
          {token}
        </a>,
      );
    } else {
      out.push(<em key={key}>{renderInline(token.slice(1, -1), key)}</em>);
    }
    last = start + token.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function PolicyMarkdown({ blocks }: { blocks: Block[] }) {
  return (
    <div className="text-[1.0625rem] leading-8 text-slate-700">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "h2":
            return (
              <h2
                key={i}
                id={block.id}
                className="group mt-12 scroll-mt-28 border-t border-slate-100 pt-10 text-2xl font-bold tracking-tight text-[#0F1F38] first:mt-0 first:border-t-0 first:pt-0"
              >
                {renderInline(block.text, `h${i}`)}
                <a
                  href={`#${block.id}`}
                  aria-label="Link to this section"
                  className="ml-2 text-slate-300 opacity-0 transition hover:text-blue-600 group-hover:opacity-100"
                >
                  #
                </a>
              </h2>
            );
          case "h3":
            return (
              <h3
                key={i}
                id={block.id}
                className="mt-8 scroll-mt-28 text-lg font-bold text-[#0F1F38]"
              >
                {renderInline(block.text, `h${i}`)}
              </h3>
            );
          case "ul":
            return (
              <ul key={i} className="mt-5 space-y-2.5 pl-1">
                {block.items.map((item, j) => (
                  <li key={j} className="flex gap-3">
                    <span
                      aria-hidden
                      className="mt-[0.8rem] h-1.5 w-1.5 shrink-0 rounded-full bg-blue-600"
                    />
                    <span>{renderInline(item, `l${i}-${j}`)}</span>
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="mt-5 list-decimal space-y-2.5 pl-6 marker:font-bold marker:text-blue-700">
                {block.items.map((item, j) => (
                  <li key={j} className="pl-2">
                    {renderInline(item, `l${i}-${j}`)}
                  </li>
                ))}
              </ol>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="mt-6 rounded-r-xl border-l-4 border-blue-600 bg-blue-50/60 px-5 py-4 text-slate-700"
              >
                {renderInline(block.text, `q${i}`)}
              </blockquote>
            );
          case "hr":
            return <hr key={i} className="my-10 border-slate-200" />;
          default:
            return (
              <p key={i} className="mt-5">
                {renderInline(block.text, `p${i}`)}
              </p>
            );
        }
      })}
    </div>
  );
}
