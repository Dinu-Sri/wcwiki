import { apiDelete, apiGet, apiGetRaw, apiPost, apiRequest, apiUpload } from "@/src/api/client";
import type {
  AppNotification,
  CommunityArtwork,
  CommunityComment,
  ListResponse,
  MemberProfile,
  MemberSummary,
} from "@/src/api/types";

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

export function deleteArtwork(idOrSlug: string) {
  return apiDelete<{ deleted: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}`
  );
}

export function deleteAccount() {
  return apiRequest<{ deleted: boolean }>("/api/v1/app/me", { method: "DELETE" });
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

export function reportComment(idOrSlug: string, commentId: string, reason: string) {
  return apiPost<{ reported: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/comments/report`,
    { commentId, reason }
  );
}

export function reportMember(username: string, reason: string) {
  return apiPost<{ reported: boolean }>(
    `/api/v1/app/members/${encodeURIComponent(username)}/report`,
    { reason }
  );
}

export function blockMember(username: string) {
  return apiPost<{ blocked: boolean }>(
    `/api/v1/app/members/${encodeURIComponent(username)}/block`
  );
}

export function unblockMember(username: string) {
  return apiDelete<{ blocked: boolean }>(
    `/api/v1/app/members/${encodeURIComponent(username)}/block`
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
  acceptTerms?: boolean;
}) {
  return apiPost<CommunityArtwork>("/api/v1/app/community", input);
}

export function fetchMemberFollowers(username: string) {
  return apiGet<MemberSummary[]>(
    `/api/v1/app/members/${encodeURIComponent(username)}/followers`
  );
}

export function fetchMemberFollowing(username: string) {
  return apiGet<MemberSummary[]>(
    `/api/v1/app/members/${encodeURIComponent(username)}/following`
  );
}

export function fetchComments(idOrSlug: string) {
  return apiGet<CommunityComment[]>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/comments`
  );
}

export function postComment(idOrSlug: string, body: string) {
  return apiPost<CommunityComment>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/comments`,
    { body, acceptTerms: true }
  );
}

export function deleteComment(idOrSlug: string, commentId: string) {
  return apiDelete<{ deleted: boolean }>(
    `/api/v1/app/community/${encodeURIComponent(idOrSlug)}/comments?commentId=${encodeURIComponent(commentId)}`
  );
}

export function fetchNotifications() {
  return apiGet<AppNotification[]>("/api/v1/app/me/notifications");
}

export function markNotificationsRead() {
  return apiRequest<{ ok: boolean }>("/api/v1/app/me/notifications", { method: "PATCH" });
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
