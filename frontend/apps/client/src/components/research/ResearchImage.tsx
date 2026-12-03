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

  switch (slot) {
    case "home.hero":
      return (
        <img
          className={imageClass}
          data-image-slot="home.hero"
          src="/assets/slots/home.hero.webp"
          alt="Illustration photographique d’un groupe de recherche échangeant dans un espace de travail lumineux"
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
          alt="Illustration photographique d’une équipe étudiante explorant des données sur écran"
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
          alt="Illustration photographique d’une équipe de recherche en échange pendant une enquête de terrain urbaine"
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
          alt="Illustration photographique d’un échange universitaire autour de documents et de cartes"
          width="720"
          height="540"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
        />
      );
  }
}
