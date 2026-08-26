import { apiDelete, apiGet, apiPatch, apiPost } from "@/src/api/client";
import type { AuthSession, MeUser, Reference } from "@/src/api/types";

export function loginWithPassword(email: string, password: string) {
  return apiPost<AuthSession>("/api/v1/app/auth/login", { email, password });
}

export function registerAccount(input: {
  name: string;
  email: string;
  password: string;
  username?: string;
}) {
  return apiPost<AuthSession>("/api/v1/app/auth/register", input);
}

export function loginWithGoogle(idToken: string) {
  return apiPost<AuthSession>("/api/v1/app/auth/google", { idToken });
}

export function refreshSession(refreshToken: string) {
  return apiPost<AuthSession>("/api/v1/app/auth/refresh", { refreshToken });
}

export function logoutRequest(refreshToken: string) {
  return apiPost<{ ok: boolean }>("/api/v1/app/auth/logout", { refreshToken }).catch(() => ({
    ok: true,
  }));
}

export function fetchMe() {
  return apiGet<MeUser>("/api/v1/app/me");
}

export function fetchSavedReferences() {
  return apiGet<Reference[]>("/api/v1/app/me/saves");
}

export function saveReference(idOrSlug: string) {
  return apiPost<{ saved: boolean }>(
    `/api/v1/app/references/${encodeURIComponent(idOrSlug)}/save`
  );
}

export function unsaveReference(idOrSlug: string) {
  return apiDelete<{ saved: boolean }>(
    `/api/v1/app/references/${encodeURIComponent(idOrSlug)}/save`
  );
}

export function updateProfile(input: {
  name?: string;
  username?: string;
  bio?: string | null;
  country?: string | null;
  specializations?: string[];
}) {
  return apiPatch<MeUser>("/api/v1/app/me", input);
}
