import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { espaceApi, TYPES_PARTENARIAT, type TypePartenariat } from "@/lib/centres-api";
import { EmptyState, inputClass, SectionCard } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

type Ligne = { key: string; type: TypePartenariat; contenu: string };

export function PartenariatsSection(props: SectionProps) {
  const { centre, editable } = props;
  const draft = useSectionDraft<Ligne[]>(props, "partenariats",
    (centre) => centre.partenariats.map((p) => ({ key: String(p.id), type: p.type, contenu: p.contenu })),
    (lignes, revision) => espaceApi.partenariats(
      centre.id, lignes.filter((l) => l.contenu.trim()).map(({ type, contenu }) => ({ type, contenu })), revision,
    ),
  );
  const { value: lignes, update: setLignes, busy } = draft;

  return (
    <SectionCard
      title="7. Partenariats"
      description="Section facultative. Un partenaire ou un réseau par ligne."
    >
      <div className="space-y-6">
        {(Object.keys(TYPES_PARTENARIAT) as TypePartenariat[]).map((type) => {
          const items = lignes.filter((l) => l.type === type);
          return (
            <div key={type} className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-[var(--ink)]">{TYPES_PARTENARIAT[type]}</h3>
                {editable ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={lignes.length >= 150}
                    onClick={() => setLignes([...lignes, { key: crypto.randomUUID(), type, contenu: "" }])}
                  >
                    <Plus /> Ajouter une ligne
                  </Button>
                ) : null}
              </div>
              {items.length === 0 ? (
                <EmptyState>Aucun partenaire dans cette catégorie.</EmptyState>
              ) : (
                <ul className="space-y-2">
                  {items.map((l) => (
                    <li key={l.key} className="flex gap-2">
                      <input
                        className={inputClass}
                        disabled={!editable}
                        maxLength={1000}
                        aria-label={TYPES_PARTENARIAT[type]}
                        value={l.contenu}
                        placeholder="Nom du partenaire, nature de la collaboration…"
                        onChange={(e) =>
                          setLignes(lignes.map((x) => (x.key === l.key ? { ...x, contenu: e.target.value } : x)))
                        }
                      />
                      {editable ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          aria-label="Supprimer la ligne"
                          onClick={() => setLignes(lignes.filter((x) => x.key !== l.key))}
                        >
                          <Trash2 />
                        </Button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
      {editable ? (
        <DraftFooter save={draft}><Button type="button" onClick={() => void draft.flush()} disabled={busy}>Enregistrer les partenariats</Button></DraftFooter>
      ) : null}
    </SectionCard>
  );
}
