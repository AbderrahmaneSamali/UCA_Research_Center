import { useEffect, useState, type FormEvent, type KeyboardEvent } from "react";
import { ImageUp, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiUrl } from "@/lib/api-base";
import { espaceApi } from "@/lib/centres-api";
import { ConfirmAction } from "../dialogs";
import { Field, FieldError, FormFooter, inputClass, SectionCard } from "../form";
import { DraftFooter, useSectionDraft } from "./useSectionDraft";
import { LogoSection } from "./LogoSection";
import { PortraitSection } from "./PortraitSection";
import type { SectionProps } from "./types";

export function IdentiteSection(props: SectionProps) {
  const { centre, editable } = props;
  const [motCle, setMotCle] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string>();
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSelection, setVideoSelection] = useState(0);
  const [transcription, setTranscription] = useState<string | null>(null);
  const [videoStatus, setVideoStatus] = useState("");
  const [logoPending, setLogoPending] = useState(false);
  const [portraitPending, setPortraitPending] = useState(false);
  const savedTranscription = centre.video_intro?.transcription ?? "";
  const currentTranscription = transcription ?? savedTranscription;
  const videoPending = Boolean(videoFile) || currentTranscription !== savedTranscription;
  const draft = useSectionDraft(props, "general", (centre) => ({
    resume: centre.resume ?? "", descripteur: centre.descripteur ?? "",
    imageAlt: centre.image_alt ?? "", motsCles: centre.mots_cles ?? [],
  }), ({ resume, descripteur, imageAlt, motsCles }, revision) => espaceApi.identite(centre.id, {
    resume, descripteur, image_alt: imageAlt, mots_cles: motsCles,
  }, revision), Boolean(file) || videoPending || logoPending || portraitPending);
  const { resume, descripteur, imageAlt, motsCles } = draft.value;
  const errors = draft.failure?.fields ?? {};

  useEffect(() => {
    if (!file) { setFilePreview(undefined); return; }
    const url = URL.createObjectURL(file);
    setFilePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const ajouterMotCle = () => {
    const v = motCle.trim();
    if (v && !motsCles.includes(v) && motsCles.length < 15) draft.update({ ...draft.value, motsCles: [...motsCles, v] });
    setMotCle("");
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      ajouterMotCle();
    }
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    ajouterMotCle();
    if (!file) {
      await draft.flush();
      return;
    }
    const form = new FormData();
    form.append("image", file);
    if (await draft.saveAttachment((_, revision) => espaceApi.image(centre.id, form, revision))) {
      setFile(null);
    }
  };

  const preview = filePreview ?? centre.image_url;
  const resetVideoSelection = () => {
    setVideoFile(null);
    setVideoSelection((previous) => previous + 1);
    setTranscription(null);
  };

  const saveVideo = async (event: FormEvent) => {
    event.preventDefault();
    setVideoStatus("");
    const form = new FormData();
    if (videoFile) form.append("video", videoFile);
    form.append("transcription", currentTranscription);
    if (await draft.saveAttachment((_, revision) => espaceApi.videoIntro(centre.id, form, revision))) {
      resetVideoSelection();
      setVideoStatus("Vidéo de présentation enregistrée.");
    }
  };

  const removeVideo = async () => {
    setVideoStatus("");
    if (await draft.saveAttachment((_, revision) => espaceApi.supprimerVideoIntro(centre.id, revision))) {
      resetVideoSelection();
      setVideoStatus("Vidéo retirée de la fiche.");
    }
  };

  return (
    <div className="space-y-5">
    <SectionCard
      title="Informations générales"
      description="Ces éléments apparaissent sur la carte du centre, dans la liste des centres, et en tête de sa fiche publique."
    >
      <form className="space-y-5" onSubmit={save}>
        <div className="grid gap-5 md:grid-cols-[220px_1fr]">
          <div className="space-y-2">
            <div className="aspect-[4/3] overflow-hidden rounded-lg border border-[var(--line)] bg-muted">
              {preview ? (
                <img src={preview} alt={imageAlt || "Image du centre"} className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-xs text-muted-foreground">Aucune image</div>
              )}
            </div>
            {editable ? (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[var(--line)] px-3 py-2 text-xs text-muted-foreground hover:bg-muted">
                <ImageUp className="size-4" /> {file ? file.name : "Changer l’image"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  key={file?.name ?? "empty"}
                  disabled={draft.busy}
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                />
              </label>
            ) : null}
            {file && <Button type="button" size="sm" variant="ghost" disabled={draft.busy} onClick={() => setFile(null)}>Annuler la sélection</Button>}
            {errors.image ? <FieldError>{errors.image}</FieldError> : null}
            <p className="text-xs text-muted-foreground">JPEG, PNG ou WebP · 5 Mo maximum · format paysage conseillé.</p>
          </div>
          <div className="space-y-4">
            <Field label="Descripteur" error={errors.descripteur} hint="Sous-titre court affiché au-dessus du nom. Ex. : Données · méthodes · usages">
              <input className={inputClass} value={descripteur} disabled={!editable} onChange={(e) => draft.update({ ...draft.value, descripteur: e.target.value })} maxLength={255} />
            </Field>
            <Field label="Résumé" error={errors.resume} hint={`Deux ou trois phrases affichées sur la carte du centre et en tête de sa fiche · ${resume.length}/600 caractères`}>
              <textarea className={`${inputClass} min-h-28 resize-y leading-relaxed`} value={resume} disabled={!editable} onChange={(e) => draft.update({ ...draft.value, resume: e.target.value })} maxLength={600} />
            </Field>
            <Field label="Description de l’image" error={errors.image_alt} hint="Lue aux personnes qui ne voient pas l’image. Ex. : Deux chercheuses analysent des données sur un écran.">
              <input className={inputClass} value={imageAlt} disabled={!editable} maxLength={255} onChange={(e) => draft.update({ ...draft.value, imageAlt: e.target.value })} />
            </Field>
          </div>
        </div>

        <Field label="Mots-clés" hint="Appuyez sur Entrée ou sur la virgule pour ajouter un mot-clé (15 au maximum). Ils servent à la recherche et aux filtres du site." error={errors.mots_cles}>
          <div className="flex flex-wrap gap-2 rounded-md border border-input bg-white p-2">
            {motsCles.map((m) => (
              <span key={m} className="inline-flex items-center gap-1 rounded-full bg-[var(--secondary)] px-2.5 py-1 text-xs">
                {m}
                {editable ? (
                  <button type="button" aria-label={`Retirer ${m}`} onClick={() => draft.update({ ...draft.value, motsCles: motsCles.filter((x) => x !== m) })}>
                    <X className="size-3" />
                  </button>
                ) : null}
              </span>
            ))}
            {editable ? (
              <input
                className="min-w-40 flex-1 bg-transparent px-1 text-sm outline-none"
                placeholder="Ajouter un mot-clé…"
                value={motCle}
                maxLength={60}
                onChange={(e) => setMotCle(e.target.value)}
                onKeyDown={onKey}
                onBlur={ajouterMotCle}
              />
            ) : null}
          </div>
        </Field>

        {editable ? (
          <DraftFooter save={draft} attachmentPending={Boolean(file)}><Button type="submit" disabled={draft.busy}>Enregistrer</Button></DraftFooter>
        ) : null}
      </form>
    </SectionCard>
    {(editable || centre.logo) && (
      <LogoSection centre={centre} editable={editable} busy={draft.busy}
        error={errors.logo} onPendingChange={setLogoPending}
        saveAttachment={(write) => draft.saveAttachment((_, revision) => write(revision))} />
    )}
    {(editable || centre.portrait_direction) && (
      <PortraitSection centre={centre} editable={editable} busy={draft.busy}
        error={errors.portrait} onPendingChange={setPortraitPending}
        saveAttachment={(write) => draft.saveAttachment((_, revision) => write(revision))} />
    )}
    {(editable || centre.video_intro) && (
      <SectionCard
        title="Vidéo de présentation (facultative)"
        description="Présentez le centre en quelques minutes. Après validation, la vidéo apparaît sous l’en-tête de la fiche publique."
      >
        {centre.video_intro && (
          <video aria-label="Vidéo de présentation enregistrée" className="mb-4 aspect-video max-h-72 w-full rounded-lg bg-black object-contain"
            src={apiUrl(centre.video_intro.url)} controls playsInline preload="none" />
        )}
        {editable && (
          <form className="space-y-4" onSubmit={saveVideo}>
            <Field label={centre.video_intro ? "Remplacer la vidéo" : "Ajouter une vidéo"} hint="MP4 ou WebM · 50 Mo maximum." error={errors.video}>
              <input key={videoSelection} type="file" accept="video/mp4,video/webm,.mp4,.webm"
                className={inputClass} disabled={draft.busy}
                onChange={(event) => { setVideoFile(event.target.files?.[0] ?? null); setVideoStatus(""); }} />
            </Field>
            {(videoFile || centre.video_intro) && (
              <Field label="Transcription (facultative)" hint="Le texte des interventions, pour suivre la vidéo sans le son." error={errors.transcription}>
                <textarea className={`${inputClass} min-h-32 resize-y leading-relaxed`} maxLength={8000} value={currentTranscription}
                  disabled={draft.busy} onChange={(event) => { setTranscription(event.target.value); setVideoStatus(""); }} />
              </Field>
            )}
            {draft.failure && videoPending && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">{draft.failure.message}</p>}
            <FormFooter status={<span role="status">{videoStatus || (videoPending ? "Modifications de la vidéo non enregistrées." : "")}</span>}>
              {centre.video_intro && (
                <ConfirmAction title="Retirer la vidéo de la fiche ?" destructive confirmLabel="Retirer la vidéo"
                  description="La version déjà publiée conserve sa vidéo jusqu’à la prochaine validation de la fiche."
                  trigger={<Button type="button" variant="ghost" className="text-red-700 hover:text-red-800" disabled={draft.busy}>Retirer la vidéo</Button>}
                  onConfirm={removeVideo} />
              )}
              {videoPending && <Button type="button" variant="outline" disabled={draft.busy} onClick={resetVideoSelection}>Annuler les modifications</Button>}
              <Button type="submit" disabled={draft.busy || !videoPending}>{draft.busy && videoPending ? "Enregistrement…" : "Enregistrer la vidéo"}</Button>
            </FormFooter>
          </form>
        )}
      </SectionCard>
    )}
    </div>
  );
}
