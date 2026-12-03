import { Button } from "@/components/ui/button";
import { compterMots, espaceApi } from "@/lib/centres-api";
import { Consigne, Field, FieldError, FormattingHint, inputClass, longTextClass, SectionCard, WordCounter } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import type { SectionProps } from "./types";

const ZONES = [
  {
    key: "presentation_breve",
    label: "Présentation brève",
    title: "Présenter brièvement :",
    items: [
      "le contexte scientifique qui a conduit à la création du centre",
      "les grands enjeux auxquels il répond",
      "son positionnement au sein de la stratégie de recherche de l’Université",
    ],
  },
  {
    key: "domaine_scientifique",
    label: "Domaine scientifique",
    title: "Décrire le domaine scientifique :",
    items: ["le domaine couvert par le centre", "son caractère interdisciplinaire ou transdisciplinaire"],
  },
  {
    key: "ambition_scientifique",
    label: "Ambition scientifique",
    title: "Présenter l’ambition scientifique :",
    items: [
      "les objectifs scientifiques du centre",
      "les grands défis scientifiques, technologiques, économiques, environnementaux ou sociétaux auxquels il contribue",
    ],
  },
  {
    key: "valeur_ajoutee",
    label: "Valeur ajoutée",
    title: "Mettre en évidence la valeur ajoutée du centre :",
    items: [
      "la complémentarité entre les équipes",
      "la mutualisation des compétences",
      "le développement de collaborations interdisciplinaires",
      "le montage de projets collaboratifs",
      "l’ouverture vers les partenaires nationaux et internationaux",
    ],
  },
  {
    key: "contribution_universite_territoire",
    label: "Contribution à l’Université et au territoire",
    title: "Présenter la contribution à l’Université et au territoire :",
    items: [
      "au développement de la recherche de l’Université",
      "à l’innovation et au transfert de connaissances",
      "à la formation par la recherche",
      "au développement socio-économique",
      "aux priorités nationales et internationales",
    ],
  },
] as const;

type Cle = (typeof ZONES)[number]["key"];

export function PresentationSection(props: SectionProps) {
  const { centre, editable } = props;
  const draft = useSectionDraft(props, "presentation", (centre) => ({
    nom: centre.nom,
    ...Object.fromEntries(ZONES.map((z) => [z.key, centre.presentation[z.key] ?? ""])),
  }) as Record<"nom" | Cle, string>, (form, revision) => espaceApi.presentation(centre.id, form, revision));
  const { value: form, update: setForm, busy } = draft;
  const errors = draft.failure?.fields ?? {};

  const total = ZONES.reduce((n, z) => n + compterMots(form[z.key]), 0);

  return (
    <SectionCard
      title="1. Présentation"
      description="Les cinq rubriques forment la présentation du centre sur sa fiche publique. Longueur conseillée pour l’ensemble : 300 à 500 mots."
      actions={
        <span className={`rounded-full px-3 py-1 text-xs font-medium ${total > 500 || (total > 0 && total < 300) ? "bg-amber-50 text-amber-800" : "bg-muted text-muted-foreground"}`}>
          {total} mots · 300 à 500 conseillés
        </span>
      }
    >
      <form onSubmit={(event) => { event.preventDefault(); void draft.flush(); }}>
        {editable ? <FormattingHint /> : null}
        <div className="mt-5 space-y-8">
          <Field label="Nom du centre" required error={errors.nom}>
            <input
              className={inputClass}
              required
              maxLength={255}
              disabled={!editable}
              value={form.nom}
              placeholder="Ex. : Centre de recherche en …"
              onChange={(e) => setForm({ ...form, nom: e.target.value })}
            />
          </Field>

          {ZONES.map((zone) => (
            <div key={zone.key} className="space-y-2">
              <label htmlFor={zone.key} className="block text-sm font-semibold text-[var(--ink)]">{zone.label}</label>
              <Consigne>
                <p className="font-medium text-[var(--ink)]">{zone.title}</p>
                <ul className="list-disc space-y-0.5 pl-5">
                  {zone.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Consigne>
              <textarea
                id={zone.key}
                maxLength={8000}
                className={longTextClass}
                aria-invalid={Boolean(errors[zone.key])}
                disabled={!editable}
                value={form[zone.key]}
                placeholder="Rédigez en couvrant les points ci-dessus…"
                onChange={(e) => setForm({ ...form, [zone.key]: e.target.value })}
              />
              <WordCounter text={form[zone.key]} />
              {errors[zone.key] ? <FieldError>{errors[zone.key]}</FieldError> : null}
            </div>
          ))}
        </div>

        {editable ? (
          <DraftFooter save={draft}><Button type="submit" disabled={busy}>Enregistrer la présentation</Button></DraftFooter>
        ) : null}
      </form>
    </SectionCard>
  );
}
