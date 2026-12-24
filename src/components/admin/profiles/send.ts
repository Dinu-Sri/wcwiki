type Answer = { data?: { id: string }; error?: string; reasons?: string[] };

export async function sendToProfiles(method: string, path: string, body?: unknown): Promise<{ id?: string; error: string | null }> {
  try {
    const isForm = body instanceof FormData;
    const response = await fetch(`/api/admin/profiles${path}`, {
      method,
      headers: body && !isForm ? { "Content-Type": "application/json" } : undefined,
      body: isForm ? body : body === undefined ? undefined : JSON.stringify(body),
    });
    const answer: Answer = await response.json().catch(() => ({}));
    if (response.ok) return { id: answer.data?.id, error: null };
    return { error: [answer.error ?? "This could not be saved. Try again.", ...(answer.reasons ?? [])].join(" ") };
  } catch {
    return { error: "wcWIKI could not be reached. Check your connection and try again." };
  }
}
