import { apiGet, apiGetRaw } from "@/src/api/client";
import type {
  Article,
  Artist,
  HomeFeed,
  ListResponse,
  Painting,
  Reference,
  SearchResults,
} from "@/src/api/types";

export function fetchHome() {
  return apiGet<HomeFeed>("/api/v1/app/home");
}

export async function fetchReferences(params?: { chip?: string; q?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.chip && params.chip !== "For You") query.set("chip", params.chip);
  if (params?.q) query.set("q", params.q);
  query.set("limit", String(params?.limit ?? 20));
  const qs = query.toString();
  const json = await apiGetRaw<ListResponse<Reference[]>>(`/api/v1/app/references?${qs}`);
  return json.data;
}

export async function fetchArticles(params?: { q?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.q) query.set("q", params.q);
  query.set("limit", String(params?.limit ?? 20));
  const json = await apiGetRaw<ListResponse<Article[]>>(`/api/v1/app/articles?${query.toString()}`);
  return json.data;
}

export async function fetchArtists(params?: { q?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.q) query.set("q", params.q);
  query.set("limit", String(params?.limit ?? 20));
  const json = await apiGetRaw<ListResponse<Artist[]>>(`/api/v1/app/artists?${query.toString()}`);
  return json.data;
}

export async function fetchPaintings(params?: { q?: string; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.q) query.set("q", params.q);
  query.set("limit", String(params?.limit ?? 20));
  const json = await apiGetRaw<ListResponse<Painting[]>>(`/api/v1/app/paintings?${query.toString()}`);
  return json.data;
}

export function asSlug(value: string | string[] | undefined) {
  const slug = Array.isArray(value) ? value[0] : value;
  if (!slug) {
    throw new Error("Missing item id");
  }
  return slug;
}

export function fetchReference(idOrSlug: string) {
  return apiGet<Reference>(`/api/v1/app/references/${encodeURIComponent(idOrSlug)}`);
}

export function fetchArticle(idOrSlug: string) {
  return apiGet<Article>(`/api/v1/app/articles/${encodeURIComponent(idOrSlug)}`);
}

export function fetchArtist(idOrSlug: string) {
  return apiGet<Artist>(`/api/v1/app/artists/${encodeURIComponent(idOrSlug)}`);
}

export function fetchPainting(idOrSlug: string) {
  return apiGet<Painting>(`/api/v1/app/paintings/${encodeURIComponent(idOrSlug)}`);
}

export function fetchSearch(q: string) {
  return apiGet<SearchResults>(`/api/v1/app/search?q=${encodeURIComponent(q)}`);
}

export function fetchSuggest(q?: string) {
  const qs = q?.trim() ? `?q=${encodeURIComponent(q.trim())}` : "";
  return apiGet<{
    suggestions: { text: string; count?: number }[];
    trending: boolean;
  }>(`/api/v1/app/suggest${qs}`);
}
