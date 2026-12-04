import { Fragment, type ReactNode } from "react";
import { displayUrl, parseInline, parseRichText, stripListMarker, type Inline } from "@/lib/rich-markdown";

/*
 * Renders the free text that centre managers write in the dossier and in
 * their annonces. The text is stored with a small Markdown subset (see
 * lib/rich-markdown.ts): headings, quotes, lists, bold, italic and links.
 * Older plain texts keep their layout: blank lines split paragraphs, "-" or
 * "1." lines are lists, lines broken by a PDF paste are joined back and
 * http(s) addresses become links.
 */

export { parseRichText, stripListMarker };
export type { RichBlock } from "@/lib/rich-markdown";

/** True when the text contains something to display. */
export function hasText(input: string | null | undefined) {
  return Boolean(input && input.trim());
}

function InlineNodes({ nodes }: { nodes: Inline[] }) {
  return (
    <>
      {nodes.map((node, index) => {
        if (node.t === "text") return <Fragment key={index}>{node.v}</Fragment>;
        if (node.t === "b")
          return (
            <strong key={index}>
              <InlineNodes nodes={node.c} />
            </strong>
          );
        if (node.t === "i")
          return (
            <em key={index}>
              <InlineNodes nodes={node.c} />
            </em>
          );
        const external = !node.href.startsWith("mailto:");
        return (
          <a
            className="rich-link"
            href={node.href}
            key={index}
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <InlineNodes nodes={node.c} />
          </a>
        );
      })}
    </>
  );
}

/** Formatted inline text: bold, italic, links and bare addresses. */
export function RichInline({ text }: { text: string }) {
  return <InlineNodes nodes={parseInline(text)} />;
}

/** Turns http(s) addresses into links; everything else stays plain text. */
export function Linkify({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(/\bhttps?:\/\/[^\s<>"]+/gi)) {
    let url = match[0];
    while (/[.,;:!?)\]»”'"]$/.test(url)) url = url.slice(0, -1);
    const start = match.index ?? 0;
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <a className="rich-link" href={url} key={`${start}-${url}`} target="_blank" rel="noopener noreferrer">
        {displayUrl(url)}
      </a>,
    );
    cursor = start + url.length;
  }
  if (cursor === 0) return <>{text}</>;
  if (cursor < text.length) parts.push(text.slice(cursor));
  return (
    <>
      {parts.map((part, index) => (
        <Fragment key={index}>{part}</Fragment>
      ))}
    </>
  );
}

export function RichText({
  text,
  className,
  variant,
}: {
  text: string | null | undefined;
  className?: string;
  variant?: "lead" | "compact";
}) {
  const blocks = parseRichText(text);
  if (blocks.length === 0) return null;
  const classes = ["prose", variant ? `prose--${variant}` : "", className ?? ""].filter(Boolean).join(" ");
  return (
    // Centres write in French; this keeps screen readers on French
    // pronunciation when the interface is shown in English.
    <div className={classes} lang="fr">
      {blocks.map((block, index) => {
        switch (block.kind) {
          case "h":
            return block.level === 2 ? (
              <h3 key={index} className="prose__title">
                <RichInline text={block.text} />
              </h3>
            ) : (
              <h4 key={index} className="prose__subtitle">
                <RichInline text={block.text} />
              </h4>
            );
          case "quote":
            return (
              <blockquote key={index}>
                <p>
                  <RichInline text={block.text} />
                </p>
              </blockquote>
            );
          case "ul":
          case "ol": {
            const List = block.kind;
            return (
              <List key={index}>
                {block.items.map((item, i) => (
                  <li key={i}>
                    <RichInline text={item} />
                  </li>
                ))}
              </List>
            );
          }
          default:
            return (
              <p key={index}>
                <RichInline text={block.text} />
              </p>
            );
        }
      })}
    </div>
  );
}

/** A list built from "one item per line" fields (objectifs, compétences…). */
export function BulletList({ items, className }: { items: string[]; className?: string }) {
  const clean = items.map(stripListMarker).filter(Boolean);
  if (clean.length === 0) return null;
  return (
    <ul className={["bullet-list", className ?? ""].filter(Boolean).join(" ")} lang="fr">
      {clean.map((item, i) => (
        <li key={`${i}-${item}`}>
          <Linkify text={item} />
        </li>
      ))}
    </ul>
  );
}
