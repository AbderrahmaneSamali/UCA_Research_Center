import { useEffect, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { LaravelApiError } from "@/lib/api";
import { compterMots, STATUTS_CENTRE, STATUTS_CENTRE_COURTS, type StatutCentre } from "@/lib/centres-api";
import { cn } from "@/lib/utils";

/* 16px on phones avoids the iOS zoom-on-focus; 14px from `sm` up. */
export const inputClass =
  "w-full min-h-10 rounded-md border border-input bg-white px-3 py-2 text-base text-foreground shadow-xs outline-none transition placeholder:text-[var(--subtle-ink)] focus:border-ring focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground aria-[invalid=true]:border-red-600 sm:text-sm";

/** Textareas meant for long writing (présentation, projet, descriptions). */
export const longTextClass = `${inputClass} min-h-40 resize-y leading-relaxed sm:text-[0.9375rem]`;

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block space-y-1.5", className)}>
      <span className="block text-sm font-medium text-[var(--ink)]">
        {label}
        {required ? (
          <span className="ml-0.5 text-[var(--accent-ink)]" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {children}
      {hint ? <span className="block text-xs leading-relaxed text-muted-foreground">{hint}</span> : null}
      {error ? <FieldError>{error}</FieldError> : null}
    </label>
  );
}

export function FieldError({ children }: { children: ReactNode }) {
  return <span className="block text-xs font-medium text-red-700">{children}</span>;
}

export function Consigne({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-[var(--soft-line)] bg-[var(--secondary)]/60 p-3 text-sm leading-relaxed text-[var(--muted-ink)]">
      <Info className="mt-0.5 size-4 shrink-0 text-[var(--deep-clay)]" aria-hidden="true" />
      <div className="min-w-0 space-y-1">{children}</div>
    </div>
  );
}

export function WordCounter({ text, min, max }: { text: string | null | undefined; min?: number; max?: number }) {
  const n = compterMots(text);
  const tooLong = max !== undefined && n > max;
  const tooShort = min !== undefined && n > 0 && n < min;
  return (
    <span
      className={cn(
        "block text-right text-xs tabular-nums",
        tooLong || tooShort ? "font-medium text-amber-800" : "text-muted-foreground",
      )}
    >
      {n} mot{n > 1 ? "s" : ""}
      {min !== undefined && max !== undefined
        ? ` · ${min} à ${max} mots conseillés`
        : max !== undefined
          ? ` · ${max} mots au maximum`
          : min !== undefined
            ? ` · ${min} mots au minimum`
            : ""}
    </span>
  );
}

/** Explains how the formatted texts appear on the public page. */
export function FormattingHint({ inline }: { inline?: boolean }) {
  const text = (
    <>
      La barre d’outils ajoute titres, listes, citations, gras, italiques et liens. Le texte paraît sur le site tel
      qu’il s’affiche ici. Un texte collé depuis Word, Google Docs ou un PDF garde sa mise en forme.
    </>
  );
  if (inline) return text;
  return (
    <p className="flex gap-2 text-xs leading-relaxed text-muted-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
      <span>
        <span className="font-medium text-[var(--ink)]">Mise en forme sur la fiche publique : </span>
        {text}
      </span>
    </p>
  );
}

/**
 * Save bar shared by every section form: status on the left, actions on the
 * right. It sticks to the bottom of the viewport while the form is longer
 * than the screen, so the save button is always reachable.
 */
export function FormFooter({ status, children }: { status?: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-5 -mb-5 mt-6 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-b-xl border-t border-[var(--line)] bg-[var(--surface)]/95 px-5 py-3 backdrop-blur sm:-mx-6 sm:-mb-6 sm:px-6">
      <div className="min-w-0 flex-1 text-sm text-muted-foreground">{status}</div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

const statutStyles: Record<StatutCentre, string> = {
  brouillon: "bg-stone-100 text-stone-700 border-stone-200",
  soumis: "bg-amber-50 text-amber-800 border-amber-200",
  en_revision: "bg-orange-50 text-orange-800 border-orange-200",
  valide: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export function StatutBadge({ statut, short }: { statut: StatutCentre; short?: boolean }) {
  const labels = short ? STATUTS_CENTRE_COURTS : STATUTS_CENTRE;
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", statutStyles[statut])}>
      {labels[statut]}
    </span>
  );
}

export function SectionCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-xs sm:p-6">
      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-medium text-[var(--ink)]">{title}</h2>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {actions}
      </header>
      {children}
    </section>
  );
}

/** Erreurs de validation Laravel → message par champ. */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handle = (error: unknown) => {
    if (error instanceof LaravelApiError) {
      const flat: Record<string, string> = {};
      for (const [key, messages] of Object.entries(error.errors)) flat[key] = messages[0];
      setErrors(flat);
      toast.error(error.message);
    } else {
      toast.error("Une erreur est survenue. Réessayez dans un instant.");
    }
  };

  return { errors, setErrors, handle, clear: () => setErrors({}) };
}

export function notifyError(error: unknown) {
  toast.error(error instanceof Error ? error.message : "Une erreur est survenue. Réessayez dans un instant.");
}

/** Synchronise un état local de formulaire avec une valeur serveur. */
export function useSyncedState<T>(value: T, deps: unknown[]) {
  const [state, setState] = useState<T>(value);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setState(value), deps);
  return [state, setState] as const;
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-[var(--line)] bg-white/50 px-4 py-8 text-center text-sm text-muted-foreground">
      {children}
    </div>
  );
}
