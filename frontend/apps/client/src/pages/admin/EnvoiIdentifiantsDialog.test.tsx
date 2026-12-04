import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { adminApi, type CurrentUser } from "@/lib/centres-api";
import { EnvoiIdentifiantsDialog } from "./EnvoiIdentifiantsDialog";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const compte = (id: number, name: string, email: string): CurrentUser =>
  ({
    id,
    name,
    email,
    role: "responsable",
    is_active: true,
    etat: "invitation_en_attente",
    centres: [{ id, slug: `c${id}`, nom: `Centre ${id}`, acronyme: null }],
    invitation_sent_at: null,
  }) as unknown as CurrentUser;

const comptes = [compte(1, "Naila Ouazzani", "ouazzani@uca.ac.ma"), compte(2, "Said Rakrak", "s.rakrak@uca.ac.ma")];

describe("EnvoiIdentifiantsDialog", () => {
  it("sends to the ticked accounts only", async () => {
    const envoi = vi
      .spyOn(adminApi, "envoyerAccesGroupe")
      .mockResolvedValue({ message: "Identifiants envoyés à s.rakrak@uca.ac.ma.", envoyes: ["s.rakrak@uca.ac.ma"], echecs: [], ignores: [] });
    const onSent = vi.fn();
    const onOpenChange = vi.fn();
    render(<EnvoiIdentifiantsDialog comptes={comptes} open onOpenChange={onOpenChange} onSent={onSent} />);

    expect(screen.getByText("Tout sélectionner (2 sur 2)")).toBeTruthy();
    fireEvent.click(screen.getByRole("checkbox", { name: /Naila Ouazzani/ }));
    fireEvent.click(screen.getByRole("button", { name: /Envoyer à 1 personne/ }));

    await waitFor(() => expect(envoi).toHaveBeenCalledWith([2]));
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
    expect(onSent).toHaveBeenCalled();
  });

  it("keeps the dialog open and names the accounts whose e-mail failed", async () => {
    vi.spyOn(adminApi, "envoyerAccesGroupe").mockResolvedValue({
      message: "1 envoi(s) réussi(s), 1 échec(s)",
      envoyes: ["s.rakrak@uca.ac.ma"],
      echecs: ["ouazzani@uca.ac.ma"],
      ignores: [],
    });
    const onOpenChange = vi.fn();
    render(<EnvoiIdentifiantsDialog comptes={comptes} open onOpenChange={onOpenChange} onSent={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: /Envoyer à 2 personnes/ }));

    expect(await screen.findByText("L’e-mail n’est pas parti : réessayez.")).toBeTruthy();
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });
});
