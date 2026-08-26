import { apiDelete, apiGet, apiGetRaw, apiPost, apiUpload } from "@/src/api/client";
import type { CommunityArtwork, ListResponse, MemberProfile } from "@/src/api/types";

function listQuery(params?: { tab?: string; limit?: number; offset?: number }) {
  const query = new URLSearchParams();
  if (params?.tab) query.set("tab", params.tab);
  query.set("limit", String(params?.limit ?? 12));
  if (params?.offset) query.set("offset", String(params.offset));
  return query.toString();
}

export function fetchCommunityPage(params?: {
  tab?: "featured" | "recent" | "following";
  limit?: number;
  offset?: number;
}) {
  return apiGetRaw<ListResponse<CommunityArtwork[]>>(
    `/api/v1/app/community?${listQuery(params)}`
  );
}

export function fetchCommunityArtwork(idOrSlug: string) {
  return apiGet<CommunityArtwork>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}`
  );
}

export function fetchMember(username: string) {
  return apiGet<MemberProfile>(`/api/v1/app/members/${encodeURIComponent(username)}`);
}

export function followMember(username: string) {
  return apiPost<{ youFollow: boolean; followersCount: number }>(
    `/api/v1/app/members/${encodeURIComponent(username)}/follow`
  );
}

export function unfollowMember(username: string) {
  return apiDelete<{ youFollow: boolean; followersCount: number }>(
    `/api/v1/app/members/${encodeURIComponent(username)}/follow`
  );
}

export function fetchReferencePaintings(idOrSlug: string) {
  return apiGet<{
    reference: { id: string; slug: string; title: string };
    paintings: CommunityArtwork[];
  }>(`/api/v1/app/references/${encodeURIComponent(idOrSlug)}/paintings?limit=24`);
}

export function fetchMyArtworks() {
  return apiGet<CommunityArtwork[]>("/api/v1/app/me/artworks");
}

export function fetchSavedCommunityArtworks() {
  return apiGet<CommunityArtwork[]>("/api/v1/app/me/community-saves");
}

export function appreciateArtwork(idOrSlug: string) {
  return apiPost<{ appreciated: boolean; appreciateCount: number }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/appreciate`
  );
}

export function unappreciateArtwork(idOrSlug: string) {
  return apiDelete<{ appreciated: boolean; appreciateCount: number }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/appreciate`
  );
}

export function saveCommunityArtwork(idOrSlug: string) {
  return apiPost<{ saved: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/save`
  );
}

export function unsaveCommunityArtwork(idOrSlug: string) {
  return apiDelete<{ saved: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/save`
  );
}

export function reportCommunityArtwork(idOrSlug: string, reason: string) {
  return apiPost<{ reported: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/report`,
    { reason }
  );
}

export function publishArtwork(input: {
  title: string;
  note?: string;
  imagePath: string;
  thumbnailPath?: string;
  width?: number;
  height?: number;
  referenceId?: string;
  techniques?: string[];
}) {
  return apiPost<CommunityArtwork>("/api/v1/app/community", input);
}

export async function uploadCommunityPhoto(uri: string) {
  const form = new FormData();
  form.append("file", {
    uri,
    name: "painting.jpg",
    type: "image/jpeg",
  } as unknown as Blob);
  return apiUpload<{
    imageUrl: string;
    thumbnailUrl: string;
    width: number;
    height: number;
    path: string;
    thumbnailPath: string;
  }>("/api/v1/app/media", form);
}
