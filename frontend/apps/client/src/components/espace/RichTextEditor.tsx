import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FocusEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  Keyboard,
  Link2,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Quote,
  Redo2,
  RemoveFormatting,
  Undo2,
  Unlink,
} from "lucide-react";
import {
  displayUrl,
  domToMarkdown,
  markdownToFragment,
  markdownToHtml,
  normalizeHref,
  parseRichText,
  toPlainText,
} from "@/lib/rich-markdown";
import { cn } from "@/lib/utils";
import { FieldError } from "./form";

/*
 * A small WYSIWYG editor for the long texts of the dossier and the annonces.
 * What the responsable sees is what the public page shows; the value stays
 * plain text with a Markdown subset (lib/rich-markdown.ts), so nothing else
 * in the application changes and no HTML is ever stored.
 */

type Block = "p" | "h3" | "h4" | "blockquote";
type Active = { bold: boolean; italic: boolean; block: Block; list: "ul" | "ol" | null; link: boolean };
type LinkDraft = { url: string; text: string; collapsed: boolean; existing: boolean; error?: string };

const IDLE: Active = { bold: false, italic: false, block: "p", list: null, link: false };

function isEmpty(el: HTMLElement) {
  return !el.textContent?.trim() && !el.querySelector("li, h3, h4, blockquote");
}

function exec(command: string, arg?: string) {
  try {
    return document.execCommand(command, false, arg);
  } catch {
    return false;
  }
}

function queryState(command: string) {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
}

export type RichTextEditorProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
  invalid?: boolean;
  /** Accessible name when there is no visible label. */
  ariaLabel?: string;
  labelledBy?: string;
  describedBy?: string;
  /** Default height of the writing area. */
  size?: "md" | "lg";
  /** Advised length, shown in the status bar. */
  minWords?: number;
  maxWords?: number;
  className?: string;
};

export function RichTextEditor({
  id,
  value,
  onChange,
  placeholder,
  maxLength,
  disabled,
  invalid,
  ariaLabel,
  labelledBy,
  describedBy,
  size = "md",
  minWords,
  maxWords,
  className,
}: RichTextEditorProps) {
  const ref = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const emitted = useRef<string | null>(null);
  const savedRange = useRef<Range | null>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const helpId = useId();

  const [active, setActive] = useState<Active>(IDLE);
  const [empty, setEmpty] = useState(!value.trim());
  const [expanded, setExpanded] = useState(false);
  const [focused, setFocused] = useState(false);
  const [link, setLink] = useState<LinkDraft | null>(null);
  const [showHelp, setShowHelp] = useState(false);

  // Outside changes (initial load, reset after saving, server refresh)
  // replace the content; our own edits come back unchanged and are skipped.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || value === emitted.current) return;
    emitted.current = value;
    el.replaceChildren(markdownToFragment(value));
    setEmpty(isEmpty(el));
  }, [value]);

  const emit = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEmpty(isEmpty(el));
    const next = domToMarkdown(el);
    if (next !== emitted.current) {
      emitted.current = next;
      onChange(next);
    }
  }, [onChange]);

  const refresh = useCallback(() => {
    const el = ref.current;
    const selection = document.getSelection();
    if (!el || !selection?.anchorNode || !el.contains(selection.anchorNode)) return;
    let block: Block = "p";
    let list: Active["list"] = null;
    let inLink = false;
    for (let node: Node | null = selection.anchorNode; node && node !== el; node = node.parentNode) {
      if (node.nodeType !== 1) continue;
      const tag = (node as Element).tagName;
      if (tag === "A") inLink = true;
      if (block === "p" && (tag === "H3" || tag === "H4" || tag === "BLOCKQUOTE")) block = tag.toLowerCase() as Block;
      if (block === "p" && /^H[1-2]$/.test(tag)) block = "h3";
      if (!list && (tag === "UL" || tag === "OL")) list = tag.toLowerCase() as "ul" | "ol";
    }
    setActive({ bold: block === "p" && queryState("bold"), italic: queryState("italic"), block, list, link: inLink });
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", refresh);
    return () => document.removeEventListener("selectionchange", refresh);
  }, [refresh]);

  /** An empty editor gets a paragraph, so typing never lands in a bare text node. */
  const ensureParagraph = () => {
    const el = ref.current;
    if (!el || el.firstElementChild) return;
    const p = document.createElement("p");
    p.appendChild(document.createElement("br"));
    el.replaceChildren(p);
    const range = document.createRange();
    range.setStart(p, 0);
    range.collapse(true);
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const run = (command: string, arg?: string) => {
    const el = ref.current;
    if (!el || disabled) return;
    if (document.activeElement !== el) el.focus();
    exec(command, arg);
    emit();
    refresh();
  };

  const toggleBlock = (tag: Block) => {
    if (active.list && tag !== "p") run(active.list === "ul" ? "insertUnorderedList" : "insertOrderedList");
    run("formatBlock", active.block === tag ? "<p>" : `<${tag}>`);
  };

  const toggleList = (kind: "ul" | "ol") => {
    if (active.block !== "p") run("formatBlock", "<p>");
    run(kind === "ul" ? "insertUnorderedList" : "insertOrderedList");
  };

  const clearFormatting = () => {
    run("removeFormat");
    run("unlink");
    if (active.list) run(active.list === "ul" ? "insertUnorderedList" : "insertOrderedList");
    if (active.block !== "p") run("formatBlock", "<p>");
  };

  /* ---- Links ------------------------------------------------------ */

  const openLink = () => {
    const el = ref.current;
    if (!el || disabled) return;
    const selection = document.getSelection();
    let range: Range;
    if (selection && selection.rangeCount > 0 && el.contains(selection.getRangeAt(0).commonAncestorContainer)) {
      range = selection.getRangeAt(0).cloneRange();
    } else {
      range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
    }
    let node: Node | null = range.commonAncestorContainer;
    while (node && node !== el && !(node.nodeType === 1 && (node as Element).tagName === "A")) node = node.parentNode;
    const anchor = node && node !== el ? (node as HTMLAnchorElement) : null;
    if (anchor) range.selectNodeContents(anchor);
    savedRange.current = range;
    setLink({
      url: anchor?.getAttribute("href") ?? "",
      text: range.toString(),
      collapsed: range.collapsed,
      existing: Boolean(anchor),
    });
  };

  const linkOpen = link !== null;
  useEffect(() => {
    if (linkOpen) linkInput.current?.focus();
  }, [linkOpen]);

  const restoreSelection = () => {
    const el = ref.current;
    const range = savedRange.current;
    if (!el || !range) return;
    el.focus();
    const selection = document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
  };

  const closeLink = (restore = true) => {
    setLink(null);
    if (restore) restoreSelection();
  };

  const applyLink = () => {
    if (!link) return;
    const href = normalizeHref(link.url);
    if (!href) {
      setLink({ ...link, error: "Saisissez une adresse web (https://…) ou une adresse e-mail." });
      return;
    }
    restoreSelection();
    if (link.collapsed) {
      const a = document.createElement("a");
      a.setAttribute("href", href);
      a.textContent = link.text.trim() || displayUrl(href);
      run("insertHTML", a.outerHTML);
    } else {
      run("createLink", href);
    }
    setLink(null);
  };

  const removeLink = () => {
    restoreSelection();
    run("unlink");
    setLink(null);
  };

  /* ---- Typing ----------------------------------------------------- */

  /** "- ", "1. ", "## ", "### " and "> " at the start of a paragraph format it. */
  const autoformat = () => {
    const el = ref.current;
    const selection = document.getSelection();
    if (!el || !selection?.isCollapsed || !selection.anchorNode) return;
    let block: Node | null = selection.anchorNode;
    while (block && block.parentNode !== el) block = block.parentNode;
    if (!block || block.nodeType !== 1 || !["P", "DIV"].includes((block as Element).tagName)) return;
    const range = document.createRange();
    range.setStart(block, 0);
    range.setEnd(selection.anchorNode, selection.anchorOffset);
    const typed = range.toString().replace(/\u00a0/g, " ");
    const rules: [RegExp, () => void][] = [
      [/^[-*•] $/, () => exec("insertUnorderedList")],
      [/^1[.)] $/, () => exec("insertOrderedList")],
      [/^### $/, () => exec("formatBlock", "<h4>")],
      [/^##? $/, () => exec("formatBlock", "<h3>")],
      [/^> $/, () => exec("formatBlock", "<blockquote>")],
    ];
    for (const [pattern, apply] of rules) {
      if (!pattern.test(typed)) continue;
      selection.removeAllRanges();
      selection.addRange(range);
      exec("delete");
      apply();
      return;
    }
  };

  const onInput = (event: FormEvent<HTMLDivElement>) => {
    const native = event.nativeEvent as InputEvent;
    if (native.inputType === "insertText" && native.data === " ") autoformat();
    emit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const mod = event.ctrlKey || event.metaKey;
    const key = event.key.toLowerCase();
    if (mod && !event.altKey && key === "k") {
      event.preventDefault();
      openLink();
    } else if (mod && !event.altKey && key === "b") {
      event.preventDefault();
      run("bold");
    } else if (mod && !event.altKey && key === "i") {
      event.preventDefault();
      run("italic");
    } else if (mod && !event.altKey && key === "u") {
      // Underline is not part of the stored format.
      event.preventDefault();
    } else if (mod && event.altKey && (key === "2" || key === "3")) {
      event.preventDefault();
      toggleBlock(key === "2" ? "h3" : "h4");
    } else if (mod && event.shiftKey && (key === "7" || key === "8")) {
      event.preventDefault();
      toggleList(key === "7" ? "ol" : "ul");
    } else if (event.key === "Enter" && !event.shiftKey && active.block === "blockquote") {
      // Enter leaves a quote instead of growing it line by line.
      const selection = document.getSelection();
      const quote = selection?.anchorNode
        ? (selection.anchorNode.nodeType === 1 ? (selection.anchorNode as Element) : selection.anchorNode.parentElement)?.closest("blockquote")
        : null;
      if (quote && selection?.isCollapsed) {
        const tail = document.createRange();
        tail.setStart(selection.anchorNode!, selection.anchorOffset);
        tail.setEnd(quote, quote.childNodes.length);
        if (!tail.toString().trim()) {
          event.preventDefault();
          const p = document.createElement("p");
          p.appendChild(document.createElement("br"));
          quote.after(p);
          const range = document.createRange();
          range.setStart(p, 0);
          range.collapse(true);
          selection.removeAllRanges();
          selection.addRange(range);
          emit();
        }
      }
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (disabled) return;
    const html = event.clipboardData.getData("text/html");
    const text = event.clipboardData.getData("text/plain");
    let markdown = "";
    if (html) markdown = domToMarkdown(new DOMParser().parseFromString(html, "text/html").body);
    if (!markdown.trim()) markdown = text;
    const blocks = parseRichText(markdown);
    if (blocks.length === 0) return;
    const single = blocks.length === 1 && blocks[0].kind === "p";
    exec("insertHTML", markdownToHtml(single ? (blocks[0] as { text: string }).text : markdown, single));
    emit();
  };

  // Leaving the editor redraws it from the stored text, so what stays on
  // screen is exactly what will be saved (pasted styles, stray spans…).
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (wrapperRef.current?.contains(event.relatedTarget as Node | null)) return;
    setFocused(false);
    const el = ref.current;
    if (!el || emitted.current === null) return;
    el.replaceChildren(markdownToFragment(emitted.current));
    setEmpty(isEmpty(el));
    setActive(IDLE);
  };

  const stats = useMemo(() => {
    const plain = toPlainText(value);
    const words = plain.trim() ? plain.trim().split(/\s+/).length : 0;
    return { words, minutes: Math.max(1, Math.round(words / 200)) };
  }, [value]);
  const tooLong = maxLength !== undefined && value.length > maxLength;
  const advice =
    minWords !== undefined && maxWords !== undefined
      ? ` · ${minWords} à ${maxWords} mots conseillés`
      : maxWords !== undefined
        ? ` · ${maxWords} mots au maximum`
        : minWords !== undefined
          ? ` · ${minWords} mots au minimum`
          : null;
  const offAdvice =
    (maxWords !== undefined && stats.words > maxWords) || (minWords !== undefined && stats.words > 0 && stats.words < minWords);
  const nearLimit = maxLength !== undefined && value.length > maxLength * 0.85;

  const tool = (
    label: string,
    shortcut: string | null,
    icon: ReactNode,
    onClick: () => void,
    pressed?: boolean,
  ) => (
    <button
      type="button"
      className="rte__button"
      aria-label={label}
      aria-pressed={pressed === undefined ? undefined : pressed}
      title={shortcut ? `${label} (${shortcut})` : label}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
    >
      {icon}
    </button>
  );

  return (
    <div
      ref={wrapperRef}
      className={cn(
        "rte",
        `rte--${size}`,
        expanded && "rte--expanded",
        focused && "is-focused",
        invalid && "is-invalid",
        disabled && "is-disabled",
        className,
      )}
      onBlur={onBlur}
    >
      {disabled ? null : (
        <div className="rte__toolbar" role="toolbar" aria-label="Mise en forme du texte">
          <div className="rte__group">
            {tool("Titre", "Ctrl+Alt+2", <Heading2 />, () => toggleBlock("h3"), active.block === "h3")}
            {tool("Sous-titre", "Ctrl+Alt+3", <Heading3 />, () => toggleBlock("h4"), active.block === "h4")}
            {tool("Citation", null, <Quote />, () => toggleBlock("blockquote"), active.block === "blockquote")}
          </div>
          <div className="rte__group">
            {tool("Gras", "Ctrl+B", <Bold />, () => run("bold"), active.bold)}
            {tool("Italique", "Ctrl+I", <Italic />, () => run("italic"), active.italic)}
            {tool(active.link ? "Modifier le lien" : "Lien", "Ctrl+K", <Link2 />, openLink, active.link)}
          </div>
          <div className="rte__group">
            {tool("Liste à puces", "Ctrl+Maj+8", <List />, () => toggleList("ul"), active.list === "ul")}
            {tool("Liste numérotée", "Ctrl+Maj+7", <ListOrdered />, () => toggleList("ol"), active.list === "ol")}
          </div>
          <div className="rte__group">
            {tool("Effacer la mise en forme", null, <RemoveFormatting />, clearFormatting)}
            {tool("Annuler", "Ctrl+Z", <Undo2 />, () => run("undo"))}
            {tool("Rétablir", "Ctrl+Y", <Redo2 />, () => run("redo"))}
          </div>
          <div className="rte__group rte__group--end">
            {tool("Raccourcis", null, <Keyboard />, () => setShowHelp((v) => !v), showHelp)}
            {tool(
              expanded ? "Réduire la zone de saisie" : "Agrandir la zone de saisie",
              null,
              expanded ? <Minimize2 /> : <Maximize2 />,
              () => setExpanded((v) => !v),
            )}
          </div>
        </div>
      )}

      {showHelp && !disabled ? (
        <div className="rte__help" id={helpId}>
          <p>
            <kbd>Ctrl</kbd>+<kbd>B</kbd> gras · <kbd>Ctrl</kbd>+<kbd>I</kbd> italique · <kbd>Ctrl</kbd>+<kbd>K</kbd> lien ·{" "}
            <kbd>Maj</kbd>+<kbd>Entrée</kbd> nouveau paragraphe
          </p>
          <p>
            En début de ligne, tapez <kbd>-</kbd> puis espace pour une liste, <kbd>1.</kbd> pour une liste numérotée,{" "}
            <kbd>##</kbd> pour un titre, <kbd>###</kbd> pour un sous-titre, <kbd>&gt;</kbd> pour une citation.
          </p>
          <p>Un texte collé depuis Word, Google Docs ou un PDF garde ses titres, listes, gras, italiques et liens.</p>
        </div>
      ) : null}

      {link ? (
        // Not a <form>: the editor often sits inside one already.
        <div className="rte__link" role="group" aria-label="Lien">
          <label className="rte__link-field">
            <span>Adresse</span>
            <input
              ref={linkInput}
              type="text"
              inputMode="url"
              value={link.url}
              placeholder="https://… ou nom@uca.ac.ma"
              aria-invalid={Boolean(link.error)}
              onChange={(e) => setLink({ ...link, url: e.target.value, error: undefined })}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  closeLink();
                } else if (e.key === "Enter") {
                  // Never submit the surrounding form.
                  e.preventDefault();
                  applyLink();
                }
              }}
            />
          </label>
          {link.collapsed ? (
            <label className="rte__link-field">
              <span>Texte affiché</span>
              <input
                type="text"
                value={link.text}
                placeholder="Facultatif"
                onChange={(e) => setLink({ ...link, text: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    e.preventDefault();
                    closeLink();
                  } else if (e.key === "Enter") {
                    // Never submit the surrounding form.
                    e.preventDefault();
                    applyLink();
                  }
                }}
              />
            </label>
          ) : null}
          <div className="rte__link-actions">
            {link.existing ? (
              <button type="button" className="rte__text-button rte__text-button--danger" onClick={removeLink}>
                <Unlink aria-hidden="true" /> Retirer
              </button>
            ) : null}
            <button type="button" className="rte__text-button" onClick={() => closeLink()}>
              Annuler
            </button>
            <button type="button" className="rte__text-button rte__text-button--primary" onClick={applyLink}>
              {link.existing ? "Mettre à jour" : "Insérer le lien"}
            </button>
          </div>
          {link.error ? <FieldError>{link.error}</FieldError> : null}
        </div>
      ) : null}

      <div
        ref={ref}
        id={id}
        className="rte__content prose prose--editor"
        contentEditable={!disabled}
        suppressContentEditableWarning
        role="textbox"
        aria-multiline="true"
        aria-label={ariaLabel}
        aria-labelledby={labelledBy}
        aria-describedby={[describedBy, showHelp ? helpId : null].filter(Boolean).join(" ") || undefined}
        aria-invalid={invalid || tooLong || undefined}
        aria-disabled={disabled || undefined}
        data-empty={empty || undefined}
        data-placeholder={placeholder}
        lang="fr"
        spellCheck
        onFocus={() => {
          setFocused(true);
          try {
            document.execCommand("defaultParagraphSeparator", false, "p");
          } catch {
            /* older engines */
          }
          ensureParagraph();
        }}
        onInput={onInput}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onKeyUp={refresh}
        onMouseUp={refresh}
      />

      <div className="rte__status" aria-live="polite">
        <span className={offAdvice ? "rte__advice" : undefined}>
          {stats.words} mot{stats.words > 1 ? "s" : ""}
          {advice ?? (stats.words > 0 ? ` · environ ${stats.minutes} min de lecture` : "")}
        </span>
        {nearLimit && maxLength !== undefined ? (
          <span className={tooLong ? "rte__over" : undefined}>
            {value.length.toLocaleString("fr-FR")} / {maxLength.toLocaleString("fr-FR")} caractères
            {tooLong ? " · texte trop long" : ""}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Label + editor + hint + error, laid out like Field. Field wraps its input
 * in a <label>, which would steal the toolbar's clicks, so this one does not.
 */
export function RichTextField({
  label,
  hint,
  error,
  required,
  className,
  ...editor
}: Omit<RichTextEditorProps, "labelledBy" | "invalid"> & {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
}) {
  const labelId = useId();
  const hintId = useId();
  const contentId = useId();
  return (
    <div className={cn("space-y-1.5", className)}>
      <span
        id={labelId}
        className="block text-sm font-medium text-[var(--ink)]"
        onClick={() => document.getElementById(editor.id ?? contentId)?.focus()}
      >
        {label}
        {required ? (
          <span className="ml-0.5 text-[var(--accent-ink)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      <RichTextEditor {...editor} id={editor.id ?? contentId} labelledBy={labelId} describedBy={hint ? hintId : undefined} invalid={Boolean(error)} />
      {hint ? (
        <span id={hintId} className="block text-xs leading-relaxed text-muted-foreground">
          {hint}
        </span>
      ) : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </div>
  );
}
