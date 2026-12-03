import { Fragment, type ReactNode } from "react";

/*
 * Renders the free text that centre managers type or paste into the
 * dossier. The editor is a plain textarea, so structure is inferred:
 *
 * - a blank line separates paragraphs;
 * - a line starting with "-", "•", "*", "–", "—", "·", "▪" or "1." / "1)"
 *   is a list item (bulleted or numbered);
 * - a line break that cuts a sentence (no closing punctuation, next line in
 *   lower case — typical of text pasted from a PDF) is joined back;
 * - any other line break starts a new paragraph;
 * - http(s) addresses become links.
 */

export type RichBlock =
  | { kind: "p"; text: string }
  | { kind: "ul" | "ol"; items: string[] };

const BULLET = /^\s*(?:[-•*–—·▪●◦‣]|\d{1,3}[.)])\s+/;
const ORDERED = /^\s*\d{1,3}[.)]\s+/;
const SENTENCE_END = /[.!?:;…»"”)\]]$/;
const STARTS_LOWER = /^[a-zàâäçéèêëîïôöùûüÿœæ(«"“]/;

/** Removes a leading list marker typed by the user ("- ", "• ", "1. "). */
export function stripListMarker(line: string) {
  return line.replace(BULLET, "").trim();
}

function joinSoftWrap(previous: string, next: string) {
  // "socio-" + "économique": keep the hyphen, drop the line break.
  if (previous.endsWith("-") && !previous.endsWith(" -")) return previous + next;
  return `${previous} ${next}`;
}

export function parseRichText(input: string | null | undefined): RichBlock[] {
  const text = (input ?? "").replace(/\r\n?/g, "\n").replace(/[\u00a0\u202f]/g, " ").trim();
  if (!text) return [];

  const blocks: RichBlock[] = [];
  // A blank line always closes the current block.
  for (const chunk of text.split(/\n\s*\n/)) {
    let current: RichBlock | null = null;
    const lines = chunk
      .split("\n")
      .map((line) => line.replace(/[ \t]+/g, " ").trim())
      .filter(Boolean);

    for (const line of lines) {
      if (BULLET.test(line)) {
        const kind = ORDERED.test(line) ? "ol" : "ul";
        const item = stripListMarker(line);
        if (!item) continue;
        if (current && current.kind !== "p" && current.kind === kind) {
          current.items.push(item);
        } else {
          current = { kind, items: [item] };
          blocks.push(current);
        }
        continue;
      }

      if (current && current.kind !== "p" && STARTS_LOWER.test(line)) {
        // Wrapped continuation of the previous list item.
        const { items } = current;
        items[items.length - 1] = joinSoftWrap(items[items.length - 1], line);
        continue;
      }

      if (current && current.kind === "p" && !SENTENCE_END.test(current.text) && STARTS_LOWER.test(line)) {
        // Hard wrap in the middle of a sentence.
        current.text = joinSoftWrap(current.text, line);
        continue;
      }

      current = { kind: "p", text: line };
      blocks.push(current);
    }
  }
  return blocks;
}

/** True when the text contains something to display. */
export function hasText(input: string | null | undefined) {
  return Boolean(input && input.trim());
}

const URL_PATTERN = /\bhttps?:\/\/[^\s<>"]+/gi;

/** Turns http(s) addresses into links; everything else stays plain text. */
export function Linkify({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    let url = match[0];
    // Leave closing punctuation outside the link.
    while (/[.,;:!?)\]»”'"]$/.test(url)) url = url.slice(0, -1);
    const start = match.index ?? 0;
    if (start > cursor) parts.push(text.slice(cursor, start));
    parts.push(
      <a className="rich-link" href={url} key={`${start}-${url}`} target="_blank" rel="noopener noreferrer">
        {url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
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
      {blocks.map((block, index) =>
        block.kind === "p" ? (
          <p key={index}>
            <Linkify text={block.text} />
          </p>
        ) : block.kind === "ol" ? (
          <ol key={index}>
            {block.items.map((item, i) => (
              <li key={i}>
                <Linkify text={item} />
              </li>
            ))}
          </ol>
        ) : (
          <ul key={index}>
            {block.items.map((item, i) => (
              <li key={i}>
                <Linkify text={item} />
              </li>
            ))}
          </ul>
        ),
      )}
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
