import { useLangue } from "../../lib/i18n";

const ALTS = {
  fr: {
    home: "Illustration photographique d’un groupe de recherche échangeant dans un espace de travail lumineux",
    ia: "Illustration photographique d’une équipe étudiante explorant des données sur écran",
    d2tm: "Illustration photographique d’une équipe de recherche en échange pendant une enquête de terrain urbaine",
    news: "Illustration photographique d’un échange universitaire autour de documents et de cartes",
  },
  en: {
    home: "Photographic illustration of a research group talking in a bright workspace",
    ia: "Photographic illustration of a student team exploring data on a screen",
    d2tm: "Photographic illustration of a research team talking during urban fieldwork",
    news: "Photographic illustration of an academic discussion around documents and maps",
  },
};

type ResearchImageProps = {
  slot:
    | "home.hero"
    | "centres.intelligence-artificielle"
    | "centres.d2t-m"
    | "actualites.regards-croises";
  className?: string;
  priority?: boolean;
};

export function ResearchImage({
  slot,
  className,
  priority = false,
}: ResearchImageProps) {
  const imageClass = className ?? "";
  const { langue } = useLangue();

  switch (slot) {
    case "home.hero":
      return (
        <img
          className={imageClass}
          data-image-slot="home.hero"
          src="/assets/slots/home.hero.webp"
          alt={ALTS[langue].home}
          width="1440"
          height="760"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      );
    case "centres.intelligence-artificielle":
      return (
        <img
          className={imageClass}
          data-image-slot="centres.intelligence-artificielle"
          src="/assets/slots/centres.intelligence-artificielle.webp"
          alt={ALTS[langue].ia}
          width="720"
          height="540"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      );
    case "centres.d2t-m":
      return (
        <img
          className={imageClass}
          data-image-slot="centres.d2t-m"
          src="/assets/slots/centres.d2t-m.webp"
          alt={ALTS[langue].d2tm}
          width="720"
          height="540"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      );
    case "actualites.regards-croises":
      return (
        <img
          className={imageClass}
          data-image-slot="actualites.regards-croises"
          src="/assets/slots/actualites.regards-croises.webp"
          alt={ALTS[langue].news}
          width="720"
          height="540"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      );
  }
}
