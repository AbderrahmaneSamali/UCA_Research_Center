import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LaravelApiError } from "@/lib/api";
import type { CentreEdition } from "@/lib/centres-api";
import type { SectionProps } from "./types";
import { getTabValue, useSectionDraft } from "./useSectionDraft";

function centre(texte: string, revision: string): CentreEdition {
  return {
    id: 1,
    projet_federateur: texte,
    revisions: { projet: revision },
  } as CentreEdition;
}

function setup(write: (value: string, revision: string) => Promise<{ data: CentreEdition }>) {
  const props: SectionProps = {
    centre: centre("Version initiale", "r1"),
    editable: true,
    draftPrefix: "test:",
    registerDraft: () => () => {},
    onSaved: vi.fn(),
  };
  return renderHook(() => useSectionDraft(props, "projet", (model) => model.projet_federateur ?? "", write));
}

afterEach(() => sessionStorage.clear());

describe("dossier autosave", () => {
  it("serializes new typing while saving and uses the updated revision", async () => {
    let complete!: (response: { data: CentreEdition }) => void;
    const first = new Promise<{ data: CentreEdition }>((resolve) => { complete = resolve; });
    const write = vi.fn()
      .mockReturnValueOnce(first)
      .mockResolvedValueOnce({ data: centre("Deuxième saisie", "r3") });
    const { result } = setup(write);

    act(() => result.current.update("Première saisie"));
    await waitFor(() => expect(write).toHaveBeenCalledWith("Première saisie", "r1"), { timeout: 2500 });
    act(() => result.current.update("Deuxième saisie"));
    await act(async () => {
      const leaving = result.current.flush();
      complete({ data: centre("Première saisie", "r2") });
      expect(await leaving).toBe(true);
    });
    expect(write.mock.calls).toEqual([["Première saisie", "r1"], ["Deuxième saisie", "r2"]]);
    expect(result.current.value).toBe("Deuxième saisie");
    expect(result.current.dirty).toBe(false);
  });

  it("retains a conflicting draft across remounts and stops automatic retries", async () => {
    const write = vi.fn().mockRejectedValue(new LaravelApiError(409, "Un autre responsable a modifié cette section."));
    const first = setup(write);
    act(() => first.result.current.update("Saisie conservée"));
    await act(async () => { expect(await first.result.current.flush()).toBe(false); });
    expect(first.result.current.failure?.conflict).toBe(true);
    expect(getTabValue("test:projet")).toContain("Saisie conservée");
    await act(async () => { expect(await first.result.current.flush()).toBe(false); });
    expect(write).toHaveBeenCalledTimes(1);
    first.unmount();
    const reopened = setup(write);
    expect(reopened.result.current.value).toBe("Saisie conservée");
    reopened.unmount();
  });
});
