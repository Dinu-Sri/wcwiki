type Answer = { data?: { id: string } & Record<string, unknown>; error?: string; reasons?: string[] };

export async function sendTo(method: string, url: string, body?: unknown): Promise<{ id?: string; data?: unknown; error: string | null }> {
  try {
    const isForm = body instanceof FormData;
    const response = await fetch(url, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    const answer: Answer = await response.json().catch(() => ({}));
    if (response.ok) return { id: answer.data?.id, data: answer.data, error: null };
    return { error: [answer.error ?? "This could not be saved. Try again.", ...(answer.reasons ?? [])].join(" ") };
  } catch {
    return { error: "wcWIKI could not be reached. Check your connection and try again." };
  }
}

export const sendToProfiles = (method: string, path: string, body?: unknown) => sendTo(method, `/api/admin/profiles${path}`, body);
