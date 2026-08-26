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

function listQuery(params?: { chip?: string; q?: string; limit?: number; offset?: number }) {
  const query = new URLSearchParams();
  if (params?.chip && params.chip !== "For You") query.set("chip", params.chip);
  if (params?.q) query.set("q", params.q);
  query.set("limit", String(params?.limit ?? 20));
  if (params?.offset) query.set("offset", String(params.offset));
  return query.toString();
}

export async function fetchReferencesPage(params?: {
  chip?: string;
  q?: string;
  limit?: number;
  offset?: number;
}) {
  return apiGetRaw<ListResponse<Reference[]>>(`/api/v1/app/references?${listQuery(params)}`);
}

export async function fetchArticlesPage(params?: { q?: string; limit?: number; offset?: number }) {
  return apiGetRaw<ListResponse<Article[]>>(`/api/v1/app/articles?${listQuery(params)}`);
}

export async function fetchArtistsPage(params?: { q?: string; limit?: number; offset?: number }) {
  return apiGetRaw<ListResponse<Artist[]>>(`/api/v1/app/artists?${listQuery(params)}`);
}

export async function fetchPaintingsPage(params?: { q?: string; limit?: number; offset?: number }) {
  return apiGetRaw<ListResponse<Painting[]>>(`/api/v1/app/paintings?${listQuery(params)}`);
}

export async function fetchReferences(params?: { chip?: string; q?: string; limit?: number; offset?: number }) {
  const json = await fetchReferencesPage(params);
  return json.data;
}

export async function fetchArticles(params?: { q?: string; limit?: number; offset?: number }) {
  const json = await fetchArticlesPage(params);
  return json.data;
}

export async function fetchArtists(params?: { q?: string; limit?: number; offset?: number }) {
  const json = await fetchArtistsPage(params);
  return json.data;
}

export async function fetchPaintings(params?: { q?: string; limit?: number; offset?: number }) {
  const json = await fetchPaintingsPage(params);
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
