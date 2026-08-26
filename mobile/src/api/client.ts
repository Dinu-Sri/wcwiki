import { API_BASE_URL } from "@/src/api/config";

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type AuthHandlers = {
  getAccessToken: () => string | null;
  refreshAccessToken: () => Promise<string | null>;
  onAuthLost: () => Promise<void>;
};

let authHandlers: AuthHandlers | null = null;

export function setAuthHandlers(handlers: AuthHandlers | null) {
  authHandlers = handlers;
}

async function parseJson(response: Response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

async function rawFetch(path: string, init: RequestInit, token: string | null) {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const isForm =
    typeof FormData !== "undefined" && init.body instanceof FormData;
  if (init.body && !headers.has("Content-Type") && !isForm) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}

export async function apiRequest<T>(path: string, init: RequestInit = {}, unwrap = true): Promise<T> {
  let token = authHandlers?.getAccessToken() ?? null;
  let response = await rawFetch(path, init, token);
  let json = await parseJson(response);

  if (response.status === 401 && authHandlers && !path.startsWith("/api/v1/app/auth/")) {
    const next = await authHandlers.refreshAccessToken();
    if (next) {
      token = next;
      response = await rawFetch(path, init, token);
      json = await parseJson(response);
    } else {
      await authHandlers.onAuthLost();
    }
  }

  if (!response.ok) {
    throw new ApiError(
      json.error?.code || "REQUEST_FAILED",
      json.error?.message || `Request failed (${response.status})`,
      response.status
    );
  }

  return (unwrap ? (json.data ?? json) : json) as T;
}

export function apiGet<T>(path: string) {
  return apiRequest<T>(path);
}

export function apiGetRaw<T>(path: string) {
  return apiRequest<T>(path, {}, false);
}

export function apiPost<T>(path: string, body?: unknown) {
  return apiRequest<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiPatch<T>(path: string, body: unknown) {
  return apiRequest<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function apiDelete<T>(path: string, body?: unknown) {
  return apiRequest<T>(path, {
    method: "DELETE",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function apiUpload<T>(path: string, form: FormData) {
  return apiRequest<T>(path, {
    method: "POST",
    body: form,
  });
}
