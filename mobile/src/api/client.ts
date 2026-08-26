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

async function request<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
  });

  let json: {
    data?: T;
    error?: { code?: string; message?: string };
  } = {};
  try {
    json = await response.json();
  } catch {
    json = {};
  }

  if (!response.ok) {
    throw new ApiError(
      json.error?.code || "REQUEST_FAILED",
      json.error?.message || `Request failed (${response.status})`,
      response.status
    );
  }

  return (json.data ?? json) as T;
}

export function apiGet<T>(path: string) {
  return request<T>(path);
}

export async function apiGetRaw<T>(path: string): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: { Accept: "application/json" },
  });
  const json = await response.json();
  if (!response.ok) {
    throw new ApiError(
      json.error?.code || "REQUEST_FAILED",
      json.error?.message || `Request failed (${response.status})`,
      response.status
    );
  }
  return json as T;
}
