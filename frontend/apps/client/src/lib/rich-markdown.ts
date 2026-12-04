/*
 * The long texts of the dossier and the annonces are stored as plain text
 * with a small Markdown subset, so older plain texts keep working and the
 * database never holds HTML:
 *
 *   ## Titre            ### Sous-titre          > Citation
 *   - élément           1. élément              une ligne vide = nouveau paragraphe
 *   **gras**            _italique_ (ou *italique*)
 *   [texte](https://…)  https://… (adresse nue)
 *
 * A backslash keeps a marker literal ("\*", "1\. "). Plain text pasted from
 * a PDF still gets its broken lines joined back (see parseRichText).
 *
 * This module turns that text into blocks and inline nodes (used by the
 * public pages) and converts between it and the editor's DOM. Every DOM node
 * is built with createElement/textContent: user text never goes through
 * innerHTML, and only http(s) and mailto links survive.
 */

export type RichBlock =
  | { kind: "p"; text: string }
  | { kind: "h"; level: 2 | 3; text: string }
  | { kind: "quote"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] };

export type Inline =
  | { t: "text"; v: string }
  | { t: "b"; c: Inline[] }
  | { t: "i"; c: Inline[] }
  | { t: "a"; href: string; c: Inline[]; bare?: boolean };

const BULLET = /^\s*(?:[-•*–—·▪●◦‣]|\d{1,3}[.)])\s+/;
const ORDERED = /^\s*\d{1,3}[.)]\s+/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;
const SENTENCE_END = /[.!?:;…»"”)\]*_]$/;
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
      const heading = HEADING.exec(line);
      if (heading && heading[2].trim()) {
        current = { kind: "h", level: heading[1].length === 3 ? 3 : 2, text: heading[2].trim() };
        blocks.push(current);
        continue;
      }

      const quote = QUOTE.exec(line);
      if (quote) {
        const body = quote[1].trim();
        if (!body) continue;
        if (current && current.kind === "quote") current.text = joinSoftWrap(current.text, body);
        else {
          current = { kind: "quote", text: body };
          blocks.push(current);
        }
        continue;
      }

      if (BULLET.test(line)) {
        const kind: "ul" | "ol" = ORDERED.test(line) ? "ol" : "ul";
        const item = stripListMarker(line);
        if (!item) continue;
        if (current && (current.kind === "ul" || current.kind === "ol") && current.kind === kind) {
          current.items.push(item);
        } else {
          current = kind === "ol" ? { kind, items: [item] } : { kind, items: [item] };
          blocks.push(current);
        }
        continue;
      }

      if (current && (current.kind === "ul" || current.kind === "ol") && STARTS_LOWER.test(line)) {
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

/* ------------------------------------------------------------------ */
/* Inline syntax                                                       */
/* ------------------------------------------------------------------ */

const ESCAPABLE = "\\*_[]()#>-+.!`•–—·▪●◦‣";
const SAFE_HREF = /^(?:https?:\/\/[^\s]+|mailto:[^\s@]+@[^\s]+)$/i;
const URL_PATTERN = /\bhttps?:\/\/[^\s<>"]+/gi;
const WORD_CHAR = /[\p{L}\p{N}]/u;

export function isSafeHref(href: string) {
  return SAFE_HREF.test(href.trim());
}

/** "uca.ac.ma" → "https://uca.ac.ma", "a@b.ma" → "mailto:a@b.ma"; null when unusable. */
export function normalizeHref(input: string): string | null {
  const value = input.trim();
  if (!value) return null;
  if (isSafeHref(value)) return value;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return `mailto:${value}`;
  if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:[/?#][^\s]*)?$/i.test(value)) return `https://${value}`;
  return null;
}

/** Short label for a bare address: no protocol, no "www.", no trailing slash. */
export function displayUrl(url: string) {
  return url.replace(/^https?:\/\/(www\.)?/i, "").replace(/^mailto:/i, "").replace(/\/$/, "");
}

/** Index of the closing marker, or -1. Skips escapes and, for "*", bold pairs. */
function findClose(src: string, from: number, marker: string) {
  if (from >= src.length || /\s/.test(src[from])) return -1;
  for (let j = from; j < src.length; j++) {
    if (src[j] === "\\") {
      j++;
      continue;
    }
    if (marker === "*" && src.startsWith("**", j)) {
      const end = findClose(src, j + 2, "**");
      if (end > 0) {
        j = end + 1;
        continue;
      }
    }
    if (src.startsWith(marker, j) && j > from && !/\s/.test(src[j - 1])) return j;
  }
  return -1;
}

function matchLink(src: string, start: number) {
  let k = start + 1;
  for (; k < src.length; k++) {
    if (src[k] === "\\") k++;
    else if (src[k] === "]") break;
    else if (src[k] === "[") return null;
  }
  if (k >= src.length || src[k + 1] !== "(") return null;
  const close = src.indexOf(")", k + 2);
  if (close < 0) return null;
  const href = src.slice(k + 2, close).trim();
  if (!isSafeHref(href)) return null;
  return { label: src.slice(start + 1, k), href, end: close + 1 };
}

function linkifyText(text: string, linkify: boolean): Inline[] {
  if (!linkify) return [{ t: "text", v: text }];
  const out: Inline[] = [];
  let cursor = 0;
  for (const match of text.matchAll(URL_PATTERN)) {
    let url = match[0];
    // Leave closing punctuation outside the link.
    while (/[.,;:!?)\]»”'"]$/.test(url)) url = url.slice(0, -1);
    const at = match.index ?? 0;
    if (at > cursor) out.push({ t: "text", v: text.slice(cursor, at) });
    out.push({ t: "a", href: url, bare: true, c: [{ t: "text", v: displayUrl(url) }] });
    cursor = at + url.length;
  }
  if (cursor < text.length) out.push({ t: "text", v: text.slice(cursor) });
  return out;
}

/**
 * Inline Markdown → nodes. With `linkify`, bare http(s) addresses become
 * links (the public pages); the editor keeps them as typed.
 */
export function parseInline(src: string, linkify = true): Inline[] {
  const out: Inline[] = [];
  let buf = "";
  const flush = () => {
    if (buf) out.push(...linkifyText(buf, linkify));
    buf = "";
  };

  let i = 0;
  while (i < src.length) {
    const ch = src[i];
    if (ch === "\\" && i + 1 < src.length && ESCAPABLE.includes(src[i + 1])) {
      buf += src[i + 1];
      i += 2;
      continue;
    }
    if (ch === "*" && src[i + 1] === "*") {
      const end = findClose(src, i + 2, "**");
      if (end > i + 2) {
        flush();
        out.push({ t: "b", c: parseInline(src.slice(i + 2, end), linkify) });
        i = end + 2;
        continue;
      }
    } else if (ch === "*" || (ch === "_" && !(i > 0 && WORD_CHAR.test(src[i - 1])))) {
      const end = findClose(src, i + 1, ch);
      if (end > i + 1 && !(ch === "_" && WORD_CHAR.test(src[end + 1] ?? ""))) {
        flush();
        out.push({ t: "i", c: parseInline(src.slice(i + 1, end), linkify) });
        i = end + 1;
        continue;
      }
    } else if (ch === "[") {
      const link = matchLink(src, i);
      if (link) {
        flush();
        const label = parseInline(link.label, false);
        out.push({ t: "a", href: link.href, c: label.length ? label : [{ t: "text", v: displayUrl(link.href) }] });
        i = link.end;
        continue;
      }
    }
    buf += ch;
    i++;
  }
  flush();
  return out;
}

export function inlineToText(nodes: Inline[]): string {
  return nodes.map((n) => (n.t === "text" ? n.v : inlineToText(n.c))).join("");
}

/** The text without any marker: for counters, excerpts and meta descriptions. */
export function toPlainText(input: string | null | undefined) {
  return parseRichText(input)
    .map((b) =>
      "items" in b
        ? b.items.map((item) => inlineToText(parseInline(item, false))).join("\n")
        : inlineToText(parseInline(b.text, false)),
    )
    .join("\n\n");
}

/* ------------------------------------------------------------------ */
/* Text → editor DOM                                                   */
/* ------------------------------------------------------------------ */

function appendInline(doc: Document, parent: Node, nodes: Inline[]) {
  for (const node of nodes) {
    if (node.t === "text") {
      parent.appendChild(doc.createTextNode(node.v));
      continue;
    }
    const el = doc.createElement(node.t === "b" ? "strong" : node.t === "i" ? "em" : "a");
    if (node.t === "a") el.setAttribute("href", node.href);
    appendInline(doc, el, node.c);
    parent.appendChild(el);
  }
}

function blockElement(doc: Document, tag: string, text: string) {
  const el = doc.createElement(tag);
  appendInline(doc, el, parseInline(text, false));
  if (!el.firstChild) el.appendChild(doc.createElement("br"));
  return el;
}

/** Builds the editor's content for a stored text. */
export function markdownToFragment(input: string | null | undefined, doc: Document = document) {
  const fragment = doc.createDocumentFragment();
  for (const block of parseRichText(input)) {
    if (block.kind === "ul" || block.kind === "ol") {
      const list = doc.createElement(block.kind);
      for (const item of block.items) list.appendChild(blockElement(doc, "li", item));
      fragment.appendChild(list);
    } else if (block.kind === "h") {
      fragment.appendChild(blockElement(doc, block.level === 2 ? "h3" : "h4", block.text));
    } else if (block.kind === "quote") {
      fragment.appendChild(blockElement(doc, "blockquote", block.text));
    } else {
      fragment.appendChild(blockElement(doc, "p", block.text));
    }
  }
  return fragment;
}

/** Same as markdownToFragment, as an HTML string for execCommand("insertHTML"). */
export function markdownToHtml(input: string, inlineOnly = false, doc: Document = document) {
  const box = doc.createElement("div");
  if (inlineOnly) appendInline(doc, box, parseInline(input.replace(/\s+/g, " ").trim(), false));
  else box.appendChild(markdownToFragment(input, doc));
  return box.innerHTML;
}

/* ------------------------------------------------------------------ */
/* Editor DOM (or pasted HTML) → text                                  */
/* ------------------------------------------------------------------ */

const BLOCK_TAGS = new Set([
  "P", "DIV", "H1", "H2", "H3", "H4", "H5", "H6", "BLOCKQUOTE", "UL", "OL", "LI", "PRE",
  "SECTION", "ARTICLE", "HEADER", "FOOTER", "MAIN", "ASIDE", "NAV", "FIGURE", "TABLE",
  "THEAD", "TBODY", "TR", "TD", "TH", "DL", "DT", "DD", "ADDRESS", "HR",
]);
const SKIP_TAGS = new Set(["SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT", "IMG", "SVG", "VIDEO", "AUDIO", "IFRAME", "OBJECT", "HEAD", "TITLE", "META", "LINK", "BUTTON", "INPUT", "SELECT", "TEXTAREA"]);

function escapeText(text: string) {
  return text.replace(/[\\*_[\]]/g, (c) => `\\${c}`);
}

/** Keeps a paragraph from being read back as a list, heading or quote. */
function escapeLineStart(line: string) {
  return line
    .replace(/^(\d{1,3})([.)])(?=\s)/, "$1\\$2")
    .replace(/^([-+•–—·▪●◦‣#>])/, "\\$1");
}

type Marks = { b: boolean; i: boolean; a: boolean };

function styleOf(el: Element) {
  return (el.getAttribute("style") ?? "").toLowerCase();
}

function isBold(el: Element) {
  const tag = el.tagName;
  const style = styleOf(el);
  // Google Docs wraps whole pastes in <b style="font-weight:normal">.
  if (/font-weight\s*:\s*(normal|[1-5]00)\b/.test(style)) return false;
  return tag === "B" || tag === "STRONG" || /font-weight\s*:\s*(bold|bolder|[6-9]00)\b/.test(style);
}

function isItalic(el: Element) {
  const style = styleOf(el);
  if (/font-style\s*:\s*normal/.test(style)) return false;
  return el.tagName === "I" || el.tagName === "EM" || el.tagName === "CITE" || /font-style\s*:\s*italic/.test(style);
}

/** Wraps a run in markers, keeping its outer spaces outside them. */
function wrap(inner: string, marker: string) {
  const match = /^(\s*)([\s\S]*?)(\s*)$/.exec(inner);
  if (!match || !match[2]) return inner;
  return `${match[1]}${marker}${match[2]}${marker}${match[3]}`;
}

function inlineMarkdown(node: Node, marks: Marks): string {
  if (node.nodeType === 3) return escapeText((node.nodeValue ?? "").replace(/[\s\u00a0]+/g, " "));
  if (node.nodeType !== 1) return "";
  const el = node as Element;
  if (SKIP_TAGS.has(el.tagName)) return "";
  if (el.tagName === "BR") return "\n";

  const bold = !marks.b && isBold(el);
  const italic = !marks.i && isItalic(el);
  const href = el.tagName === "A" && !marks.a ? normalizeHref(el.getAttribute("href") ?? "") : null;
  const next: Marks = { b: marks.b || bold, i: marks.i || italic, a: marks.a || Boolean(href) };

  let inner = "";
  for (const child of Array.from(el.childNodes)) {
    // Nested blocks inside an inline context (a <p> in a <li>) read as spaces.
    const part = inlineMarkdown(child, next);
    inner += child.nodeType === 1 && BLOCK_TAGS.has((child as Element).tagName) ? ` ${part} ` : part;
  }

  if (href) {
    const label = inner.replace(/\s+/g, " ").trim();
    const plain = label.replace(/\\(.)/g, "$1");
    if (!label) return "";
    inner =
      plain === href || plain === displayUrl(href) || `https://${plain}` === href
        ? href.startsWith("mailto:")
          ? `[${label}](${href})`
          : href
        : `[${label}](${href.replace(/\)/g, "%29")})`;
  }
  if (italic) inner = wrap(inner, "_");
  if (bold) inner = wrap(inner, "**");
  return inner;
}

function cleanLine(text: string) {
  return text.replace(/[ \t]+/g, " ").trim();
}

function hasBlockInside(el: Element) {
  return Array.from(el.getElementsByTagName("*")).some((child) => BLOCK_TAGS.has(child.tagName));
}

/** Serialises the editor content (or pasted HTML) back to the stored text. */
export function domToMarkdown(root: Node): string {
  const blocks: string[] = [];
  let pending: Node[] = [];

  const pushParagraphs = (markdown: string, prefix = "") => {
    for (const line of markdown.split("\n").map(cleanLine).filter(Boolean)) {
      blocks.push(prefix ? `${prefix}${line}` : escapeLineStart(line));
    }
  };

  const flushInline = () => {
    if (pending.length === 0) return;
    pushParagraphs(pending.map((n) => inlineMarkdown(n, { b: false, i: false, a: false })).join(""));
    pending = [];
  };

  const listItems = (list: Element, ordered: boolean) => {
    const items: string[] = [];
    const walk = (el: Element) => {
      for (const child of Array.from(el.children)) {
        if (child.tagName === "LI") {
          // Nested lists are flattened after their parent item.
          const own = Array.from(child.childNodes).filter(
            (n) => !(n.nodeType === 1 && ((n as Element).tagName === "UL" || (n as Element).tagName === "OL")),
          );
          const text = cleanLine(own.map((n) => inlineMarkdown(n, { b: false, i: false, a: false })).join("").replace(/\n/g, " "));
          if (text) items.push(text);
          for (const sub of Array.from(child.children)) if (sub.tagName === "UL" || sub.tagName === "OL") walk(sub);
        } else if (child.tagName === "UL" || child.tagName === "OL") {
          walk(child);
        }
      }
    };
    walk(list);
    if (items.length) blocks.push(items.map((item, n) => `${ordered ? `${n + 1}.` : "-"} ${item}`).join("\n"));
  };

  const visit = (parent: Node) => {
    for (const node of Array.from(parent.childNodes)) {
      if (node.nodeType === 1) {
        const el = node as Element;
        const tag = el.tagName;
        if (SKIP_TAGS.has(tag)) continue;
        if (!BLOCK_TAGS.has(tag) && hasBlockInside(el)) {
          // An inline wrapper around blocks (Google Docs' <b>): look inside.
          flushInline();
          visit(el);
          flushInline();
          continue;
        }
        if (!BLOCK_TAGS.has(tag)) {
          if (tag === "BR") {
            pending.push(node);
            flushInline();
          } else pending.push(node);
          continue;
        }
        flushInline();
        if (tag === "UL" || tag === "OL") listItems(el, tag === "OL");
        else if (/^H[1-6]$/.test(tag)) {
          const text = cleanLine(inlineMarkdown(el, { b: true, i: false, a: false }).replace(/\n/g, " "));
          if (text) blocks.push(`${Number(tag[1]) <= 3 ? "##" : "###"} ${text}`);
        } else if (tag === "BLOCKQUOTE") {
          const text = cleanLine(
            Array.from(el.childNodes)
              .map((n) => inlineMarkdown(n, { b: false, i: false, a: false }))
              .join(" ")
              .replace(/\n/g, " "),
          );
          if (text) blocks.push(`> ${text}`);
        } else if (tag === "LI") {
          listItems({ children: [el] } as unknown as Element, false);
        } else if (tag === "HR") {
          continue;
        } else if (Array.from(el.children).some((c) => BLOCK_TAGS.has(c.tagName))) {
          // A wrapper (div, section, table row…): look inside.
          visit(el);
          flushInline();
        } else {
          pushParagraphs(inlineMarkdown(el, { b: false, i: false, a: false }));
        }
      } else if (node.nodeType === 3) {
        pending.push(node);
      }
    }
  };

  visit(root);
  flushInline();
  return blocks.join("\n\n");
}
