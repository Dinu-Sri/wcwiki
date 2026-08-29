"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Comment = {
  id: string;
  body: string;
  createdAt: string;
  author: {
    id: string;
    name: string;
    username: string | null;
    imageUrl: string | null;
  };
};

export function CommentThread({
  slug,
  signedIn,
  viewerId,
}: {
  slug: string;
  signedIn: boolean;
  viewerId?: string | null;
}) {
  const router = useRouter();
  const [comments, setComments] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/v1/app/community/${encodeURIComponent(slug)}/comments`)
      .then((res) => res.json())
      .then((json) => setComments(Array.isArray(json.data) ? json.data : []))
      .catch(() => setComments([]));
  }, [slug]);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!signedIn) {
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(`/community/${slug}`)}`);
      return;
    }
    if (!body.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/app/community/${encodeURIComponent(slug)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: body.trim(), acceptTerms: true }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message || "Could not post.");
      setComments((current) => [...current, json.data]);
      setBody("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not post.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: string) {
    const res = await fetch(
      `/api/v1/app/community/${encodeURIComponent(slug)}/comments?commentId=${encodeURIComponent(id)}`,
      { method: "DELETE" }
    );
    if (res.ok) setComments((current) => current.filter((item) => item.id !== id));
  }

  return (
    <section className="mt-10 border-t border-border pt-8">
      <h2 className="text-lg font-semibold mb-4">
        Comments{comments.length ? ` · ${comments.length}` : ""}
      </h2>
      <div className="space-y-4 mb-6">
        {comments.length === 0 ? (
          <p className="text-sm text-muted">Be the first to leave a note about this painting.</p>
        ) : (
          comments.map((comment) => (
            <article key={comment.id} className="flex gap-3">
              {comment.author.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={comment.author.imageUrl}
                  alt=""
                  className="h-8 w-8 rounded-full object-cover border border-border"
                />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-xs text-primary">
                  {comment.author.name[0]}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  {comment.author.username ? (
                    <Link
                      href={`/members/${comment.author.username}`}
                      className="font-medium hover:text-primary"
                    >
                      {comment.author.name}
                    </Link>
                  ) : (
                    <span className="font-medium">{comment.author.name}</span>
                  )}
                  <span className="ml-2 text-xs text-muted">
                    {new Date(comment.createdAt).toLocaleDateString()}
                  </span>
                </p>
                <p className="text-sm text-foreground whitespace-pre-line">{comment.body}</p>
                <div className="mt-1 flex gap-3">
                {viewerId && viewerId === comment.author.id ? (
                  <button
                    type="button"
                    onClick={() => remove(comment.id)}
                    className="text-xs text-muted hover:text-foreground"
                  >
                    Remove
                  </button>
                ) : null}
                {viewerId && viewerId !== comment.author.id ? (
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(
                        `/api/v1/app/community/${encodeURIComponent(slug)}/comments/report`,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ commentId: comment.id, reason: "inappropriate" }),
                        }
                      );
                      alert("Thanks. Community staff will review this comment.");
                    }}
                    className="text-xs text-muted hover:text-foreground"
                  >
                    Report
                  </button>
                ) : null}
                </div>
              </div>
            </article>
          ))
        )}
      </div>
      <form onSubmit={onSubmit} className="space-y-2">
        <textarea
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={3}
          maxLength={1000}
          placeholder={signedIn ? "Write a comment…" : "Sign in to comment"}
          className="w-full rounded-xl border border-border bg-card px-3 py-2 text-sm"
        />
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
        <button
          type="submit"
          disabled={busy || !body.trim()}
          className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? "Posting…" : "Post comment"}
        </button>
      </form>
    </section>
  );
}
