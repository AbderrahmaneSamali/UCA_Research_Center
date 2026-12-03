import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { LaravelApiError } from "@/lib/api";
import { espaceApi, type CentreEdition, type SectionEnregistree } from "@/lib/centres-api";
import type { SectionProps } from "./types";

type Draft<T> = { value: T; revision: string; dirty: boolean };
type SaveResult = { data: CentreEdition };

export function getTabValue(key: string) {
  try { return sessionStorage.getItem(key); } catch { return null; }
}

function writeTabValue(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch { /* The active form still retains its draft. */ }
}

function restore<T>(key: string, initial: Draft<T>): Draft<T> {
  try {
    const stored = JSON.parse(getTabValue(key) ?? "null") as Draft<T> | null;
    return stored?.dirty && stored.revision ? stored : initial;
  } catch {
    return initial;
  }
}

const same = (left: unknown, right: unknown) => JSON.stringify(left) === JSON.stringify(right);

export function useSectionDraft<T>(
  props: SectionProps,
  section: SectionEnregistree,
  read: (centre: CentreEdition) => T,
  write: (value: T, revision: string) => Promise<SaveResult>,
  attachmentPending = false,
) {
  const { centre, editable, onSaved, draftPrefix, registerDraft } = props;
  const key = draftPrefix + section;
  const initial = { value: read(centre), revision: centre.revisions[section], dirty: false };
  const [draft, setDraft] = useState(() => restore(key, initial));
  const [busy, setBusy] = useState(false);
  const [lastSaved, setLastSaved] = useState(() => {
    const time = Number(getTabValue(key + ":sauvegarde"));
    return time > 0 ? new Date(time) : undefined;
  });
  const [failure, setFailure] = useState<{ message: string; conflict: boolean; fields: Record<string, string> }>();
  const current = useRef(draft);
  const saved = useRef(initial.value);
  const active = useRef<Promise<boolean> | null>(null);
  const config = useRef({ editable, write, read, centre, onSaved, attachmentPending });
  config.current = { editable, write, read, centre, onSaved, attachmentPending };
  const blocked = useRef(false);

  const commit = useCallback((next: Draft<T>) => {
    current.current = next;
    writeTabValue(key, next.dirty ? JSON.stringify(next) : null);
    setDraft(next);
  }, [key]);

  function update(value: T) {
    commit({ ...current.current, value, dirty: !same(value, saved.current) || Boolean(active.current) });
    if (!blocked.current) setFailure(undefined);
  }

  useEffect(() => {
    if (!current.current.dirty && !active.current && current.current.revision !== centre.revisions[section]) {
      const value = config.current.read(centre);
      saved.current = value;
      commit({ value, revision: centre.revisions[section], dirty: false });
    }
  }, [centre, section, commit]);

  const run = useCallback((send: (draft: Draft<T>) => Promise<SaveResult>, refreshValue = false) => {
    const sent = current.current;
    setBusy(true);
    setFailure(undefined);
    const request = (async () => {
      try {
        const { data } = await send(sent);
        const latest = current.current;
        const changed = !same(latest.value, sent.value);
        saved.current = refreshValue ? config.current.read(data) : sent.value;
        commit({
          value: refreshValue && !changed ? saved.current : latest.value,
          dirty: changed,
          revision: data.revisions[section],
        });
        const time = new Date();
        setLastSaved(time);
        writeTabValue(key + ":sauvegarde", String(time.getTime()));
        config.current.onSaved(data);
        return true;
      } catch (error) {
        const api = error instanceof LaravelApiError ? error : undefined;
        blocked.current = api?.status === 409;
        setFailure({
          message: api?.message ?? "Une erreur empêche l’enregistrement.",
          conflict: blocked.current,
          fields: Object.fromEntries(Object.entries(api?.errors ?? {}).map(([field, messages]) => [field, messages[0]])),
        });
        return false;
      } finally {
        active.current = null;
        setBusy(false);
      }
    })();
    active.current = request;
    return request;
  }, [commit, key, section]);

  const flush = useCallback(async () => {
    while (active.current || current.current.dirty) {
      if (active.current) {
        if (!(await active.current)) return false;
        continue;
      }
      if (blocked.current || !config.current.editable) return false;
      if (!(await run(({ value, revision }) => config.current.write(value, revision)))) return false;
    }
    return true;
  }, [run]);

  useEffect(() => {
    if (!editable || !draft.dirty || busy || failure) return;
    const timer = window.setTimeout(() => void flush(), 850);
    return () => window.clearTimeout(timer);
  }, [editable, draft, busy, failure, flush]);

  useLayoutEffect(() => registerDraft(async () => {
    if (!(await flush())) return false;
    return !config.current.attachmentPending;
  }), [registerDraft, flush]);

  useEffect(() => {
    if (!draft.dirty && !busy && !attachmentPending) return;
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [draft.dirty, busy, attachmentPending]);

  async function saveAttachment(send: (value: T, revision: string) => Promise<SaveResult>) {
    if (!(await flush()) || active.current || !config.current.editable || blocked.current) return false;
    return run(({ value, revision }) => send(value, revision), true);
  }

  async function reload() {
    setBusy(true);
    try {
      const { data } = await espaceApi.centre(centre.id);
      const value = config.current.read(data);
      saved.current = value;
      blocked.current = false;
      setFailure(undefined);
      commit({ value, revision: data.revisions[section], dirty: false });
      config.current.onSaved(data);
    } catch {
      setFailure({ message: "Impossible de charger la version enregistrée. Réessayez.", conflict: true, fields: {} });
    } finally {
      setBusy(false);
    }
  }

  return { value: draft.value, update, flush, busy, lastSaved, failure, dirty: draft.dirty, reload, saveAttachment };
}

export function SaveStatus({ save, attachmentPending }: {
  save: Pick<ReturnType<typeof useSectionDraft>, "busy" | "dirty" | "lastSaved" | "failure" | "reload">;
  attachmentPending?: boolean;
}) {
  return (
    <div className="space-y-2 text-sm">
      <div role="status" aria-live="polite" className="text-muted-foreground">
        {save.busy ? "Enregistrement…" : save.dirty ? "Modifications en attente" : save.lastSaved
          ? `Enregistré à ${save.lastSaved.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`
          : "Enregistrement automatique activé"}
      </div>
      {attachmentPending ? <p>Pièce jointe en attente. Utilisez le bouton Enregistrer avant de quitter la section.</p> : null}
      {save.failure ? (
        <div role="alert" className="rounded-md border border-amber-200 bg-amber-50 p-3 text-amber-950">
          <p>{save.failure.message}</p>
          {save.failure.conflict ? (
            <>
              <p className="my-2">Copiez votre texte si vous souhaitez le reprendre. Recharger remplace votre saisie par la version enregistrée.</p>
              <Button type="button" variant="outline" size="sm" disabled={save.busy} onClick={() => void save.reload()}>
                Abandonner ma saisie et recharger
              </Button>
            </>
          ) : <p className="mt-1">Utilisez le bouton Enregistrer pour réessayer.</p>}
        </div>
      ) : null}
    </div>
  );
}
