import { useQuery } from "@tanstack/react-query";
import { publicApi } from "@/lib/centres-api";

export function usePublicCentres() {
  return useQuery({ queryKey: ["public", "centres"], queryFn: publicApi.centres, staleTime: 60_000 });
}

export function usePublicCentre(slug: string | undefined) {
  return useQuery({
    queryKey: ["public", "centre", slug],
    queryFn: () => publicApi.centre(slug as string),
    enabled: Boolean(slug),
    retry: false,
  });
}

export function usePublicAnnonces(params: { type?: string; centre?: string; page?: number; per_page?: number } = {}) {
  return useQuery({
    queryKey: ["public", "annonces", params],
    queryFn: () => publicApi.annonces(params),
    staleTime: 30_000,
  });
}
