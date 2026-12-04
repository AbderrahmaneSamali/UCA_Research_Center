import { useRef, useState, type ReactNode } from "react";
import type { AnnoncePublique } from "@/lib/centres-api";
import { FrancaisSeulement } from "@/lib/i18n";
import { StoryArticle, StoryCard } from "@/components/research/StoryViews";
import {
  DeviceFrame,
  DeviceSwitch,
  PreviewShell,
  type Device,
} from "./PreviewDialog";

/**
 * An annonce as visitors will meet it: its card in the news list, then the
 * article that opens from the card. Built from the form being edited, so
 * the preview works before anything is saved.
 */
export function AnnoncePreviewDialog({
  annonce,
  open,
  onOpenChange,
  eyebrow = "Aperçu de l’annonce",
  notices,
  actions,
}: {
  annonce: AnnoncePublique | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  eyebrow?: string;
  notices?: ReactNode;
  actions?: ReactNode;
}) {
  const [device, setDevice] = useState<Device>("desktop");
  const article = useRef<HTMLDivElement>(null);

  return (
    <PreviewShell
      open={open && annonce !== null}
      onOpenChange={onOpenChange}
      eyebrow={eyebrow}
      title={annonce?.titre || "Annonce sans titre"}
      description="La carte dans la liste des actualités, puis l’annonce ouverte, telles qu’elles paraîtront sur le site."
      notices={notices}
      actions={actions}
      toolbar={<DeviceSwitch value={device} onChange={setDevice} />}
    >
      {annonce ? (
        <DeviceFrame
          device={device}
          address={`ucacentre.fstg-marrakech.ac.ma/actualites?annonce=${annonce.slug || "…"}`}
        >
          <FrancaisSeulement>
            <div className="annonce-preview">
              <div className="annonce-preview__grid">
                <section
                  className="annonce-preview__list"
                  aria-label="Dans la liste des actualités"
                >
                  <p className="annonce-preview__label">
                    Dans la liste des actualités
                  </p>
                  <div className="annonce-preview__card">
                    <StoryCard
                      story={annonce}
                      onOpen={() =>
                        article.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        })
                      }
                    />
                  </div>
                </section>
                <section
                  className="annonce-preview__open"
                  aria-label="Annonce ouverte"
                  ref={article}
                >
                  <p className="annonce-preview__label">Annonce ouverte</p>
                  <div className="story-dialog story-dialog--static">
                    <StoryArticle story={annonce} preview />
                  </div>
                </section>
              </div>
            </div>
          </FrancaisSeulement>
        </DeviceFrame>
      ) : null}
    </PreviewShell>
  );
}
