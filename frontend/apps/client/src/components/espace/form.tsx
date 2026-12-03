import { useEffect, useState, type ReactNode } from "react";
import { Info } from "lucide-react";
import { toast } from "sonner";
import { LaravelApiError } from "@/lib/api";
import { compterMots, STATUTS_CENTRE, type StatutCentre } from "@/lib/centres-api";
import { cn } from "@/lib/utils";

export const inputClass =
  "w-full rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground shadow-xs outline-none transition focus:border-ring focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground";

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
      <span className="text-sm font-medium text-foreground">
        {label}
        {required ? <span className="ml-0.5 text-[var(--clay)]">*</span> : null}
      </span>
      {children}
      {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
      {error ? <span className="block text-xs font-medium text-red-700">{error}</span> : null}
    </label>
  );
}

export function Consigne({ children }: { children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-lg border border-[var(--soft-line)] bg-[var(--secondary)]/60 p-3 text-sm text-[var(--muted-ink)]">
      <Info className="mt-0.5 size-4 shrink-0 text-[var(--deep-clay)]" aria-hidden="true" />
      <div className="space-y-1">{children}</div>
    </div>
  );
}

export function WordCounter({ text, min, max }: { text: string | null | undefined; min?: number; max?: number }) {
  const n = compterMots(text);
  const tooLong = max !== undefined && n > max;
  const tooShort = min !== undefined && n > 0 && n < min;
  return (
    <span className={cn("block text-right text-xs", tooLong || tooShort ? "text-amber-700" : "text-muted-foreground")}>
      {n} mot{n > 1 ? "s" : ""}
      {min !== undefined || max !== undefined
        ? ` · recommandé : ${min !== undefined ? `${min}` : "0"}–${max ?? "∞"}`
        : ""}
    </span>
  );
}

const statutStyles: Record<StatutCentre, string> = {
  brouillon: "bg-stone-100 text-stone-700 border-stone-200",
  soumis: "bg-amber-50 text-amber-800 border-amber-200",
  en_revision: "bg-orange-50 text-orange-800 border-orange-200",
  valide: "bg-emerald-50 text-emerald-800 border-emerald-200",
};

export function StatutBadge({ statut, short }: { statut: StatutCentre; short?: boolean }) {
  const labels: Record<StatutCentre, string> = short
    ? { brouillon: "Brouillon", soumis: "Soumis", en_revision: "À corriger", valide: "Validé" }
    : STATUTS_CENTRE;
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
          <h2 className="font-heading text-lg font-semibold text-[var(--ink)]">{title}</h2>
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
      toast.error("Une erreur est survenue.");
    }
  };

  return { errors, setErrors, handle, clear: () => setErrors({}) };
}

export function notifyError(error: unknown) {
  toast.error(error instanceof Error ? error.message : "Une erreur est survenue.");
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
