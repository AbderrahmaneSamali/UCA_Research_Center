import {
  Atom,
  BrainCircuit,
  Building2,
  Droplets,
  FlaskConical,
  HeartPulse,
  Landmark,
  Leaf,
  LifeBuoy,
  Mountain,
  Sigma,
  Sun,
  TreePalm,
  Users,
  Waves,
  Wheat,
  type LucideIcon,
} from "lucide-react";
import { normaliser } from "../../lib/uca-referentiel";

/** The centres of the University, by the address of their page. */
const PAR_SLUG: Record<string, LucideIcon> = {
  eau: Droplets,
  "energies-propres": Sun,
  "agriculture-et-agroalimentaire": Wheat,
  "materiaux-avances": Atom,
  "ressources-naturelles-et-developpement-durable": Mountain,
  "sante-et-recherches-medicales": HeartPulse,
  "intelligence-artificielle": BrainCircuit,
  "environnement-et-developpement-durable": Leaf,
  "ville-intelligente": Building2,
  sahara: TreePalm,
  "mer-et-littoral": Waves,
  "tourisme-et-patrimoine": Landmark,
  "d2t-m": Users,
  mathematiques: Sigma,
  "resilience-et-gestion-des-crises-et-des-risques": LifeBuoy,
};

/** Any other centre: the first theme found in its name. */
const PAR_MOT: [RegExp, LucideIcon][] = [
  [/\beau\b|hydr/, Droplets],
  [/energ|solaire/, Sun],
  [/agri|aliment/, Wheat],
  [/materiau|physique|chimi/, Atom],
  [/sante|medic|biolog/, HeartPulse],
  [/intelligence artificielle|numerique|informati|donnees/, BrainCircuit],
  [/environnement|climat|ecolog/, Leaf],
  [/ville|urbain/, Building2],
  [/sahara|desert|oasis/, TreePalm],
  [/\bmer\b|littoral|ocean|marin/, Waves],
  [/tourisme|patrimoine|histoire/, Landmark],
  [/societ|territoire|social/, Users],
  [/mathemati/, Sigma],
  [/risque|crise|resilience/, LifeBuoy],
  [/ressource|geolog|mine/, Mountain],
];

export function iconeDuCentre(centre: { slug: string; nom: string }): LucideIcon {
  const parSlug = PAR_SLUG[centre.slug];
  if (parSlug) return parSlug;
  const nom = normaliser(centre.nom);
  return PAR_MOT.find(([motif]) => motif.test(nom))?.[1] ?? FlaskConical;
}

/**
 * Stands in for the photo of a centre that has none yet: the site's tint
 * with the line icon of its theme. Decorative only; the name is next to it.
 * It disappears as soon as the centre's own photo is uploaded.
 */
export function CentreIllustration({ centre, className }: { centre: { slug: string; nom: string }; className?: string }) {
  const Icone = iconeDuCentre(centre);
  return (
    <span className={`centre-illustration${className ? ` ${className}` : ""}`} aria-hidden="true">
      <span className="centre-illustration__ring centre-illustration__ring--outer" />
      <span className="centre-illustration__ring" />
      <Icone className="centre-illustration__icon" strokeWidth={1.25} />
    </span>
  );
}
