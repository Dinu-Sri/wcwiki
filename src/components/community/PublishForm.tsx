"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type SavedRef = { id: string; title: string; slug: string };

export function PublishForm({
  lockedReference,
}: {
  lockedReference?: { slug: string; title: string } | null;
}) {
  const { status } = useSession();
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [referenceSlug, setReferenceSlug] = useState(lockedReference?.slug || "");
  const [saves, setSaves] = useState<SavedRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const publishPath = lockedReference
    ? `/community/publish?reference=${encodeURIComponent(lockedReference.slug)}`
    : "/community/publish";

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push(`/auth/login?callbackUrl=${encodeURIComponent(publishPath)}`);
    }
  }, [status, router, publishPath]);

  useEffect(() => {
    if (status !== "authenticated") return;
    fetch("/api/painting-references?saved=true")
      .then((res) => res.json())
      .then((json) => setSaves(json.data || []))
      .catch(() => setSaves([]));
  }, [status]);

  function onFile(next: File | null) {
    setFile(next);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(next ? URL.createObjectURL(next) : null);
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!file) {
      setError("Add the finished painting photo.");
      return;
    }
    if (!title.trim()) {
      setError("Give the painting a title.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const uploadRes = await fetch("/api/v1/app/media", {
        method: "POST",
        body: form,
      });
      const uploadJson = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadJson.error?.message || "Could not upload the photo.");
      }

      const publishRes = await fetch("/api/v1/app/community", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          note: note.trim() || undefined,
          imagePath: uploadJson.data.path,
          thumbnailPath: uploadJson.data.thumbnailPath,
          width: uploadJson.data.width,
          height: uploadJson.data.height,
          referenceId: lockedReference?.slug || referenceSlug || undefined,
        }),
      });
      const publishJson = await publishRes.json();
      if (!publishRes.ok) {
        throw new Error(publishJson.error?.message || "Could not publish.");
      }
      router.push(
        lockedReference
          ? `/painting-references/${lockedReference.slug}`
          : `/community/${publishJson.data.slug}`
      );
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not publish.");
    } finally {
      setBusy(false);
    }
  }

  if (status !== "authenticated") {
    return <p className="text-sm text-muted">Sign in to share a painting.</p>;
  }

  return (
    <form onSubmit={onSubmit} className="max-w-xl space-y-5">
      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Finished painting</span>
        <input
          type="file"
          accept="image/*"
          onChange={(event) => onFile(event.target.files?.[0] || null)}
          className="block w-full text-sm"
        />
      </label>
      {preview ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={preview} alt="" className="h-56 w-full rounded-xl object-cover border border-border" />
      ) : null}

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">Title</span>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          className="w-full rounded-lg border border-border bg-card px-3 py-2"
          placeholder={
            lockedReference ? `Study of ${lockedReference.title}` : "Rainy Street"
          }
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-sm font-medium">About this painting</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={4}
          className="w-full resize-y rounded-lg border border-border bg-card px-3 py-2"
          placeholder="A quiet morning walk through the city."
        />
      </label>

      {lockedReference ? (
        <div className="rounded-2xl border border-warm/30 bg-warm-light p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-warm mb-1">
            Painted from this reference
          </p>
          <p className="font-semibold text-foreground">{lockedReference.title}</p>
          <p className="mt-1 text-sm text-muted">
            Your photo will be resized, stored, and shown on this reference page. Community votes
            decide which painting sits at the top.
          </p>
          <Link
            href={`/painting-references/${lockedReference.slug}`}
            className="mt-2 inline-block text-sm text-primary hover:underline"
          >
            Open the reference
          </Link>
        </div>
      ) : saves.length > 0 ? (
        <label className="block">
          <span className="mb-1.5 block text-sm font-medium">Linked painting reference (optional)</span>
          <select
            value={referenceSlug}
            onChange={(event) => setReferenceSlug(event.target.value)}
            className="w-full rounded-lg border border-border bg-card px-3 py-2"
          >
            <option value="">None</option>
            {saves.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.title}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p className="text-xs text-muted">
          Coming from a reference page? Use <span className="font-medium">I painted this</span> there
          so the painting is attached automatically. Or{" "}
          <Link href="/painting-references" className="text-primary hover:underline">
            browse references
          </Link>
          .
        </p>
      )}

      {error ? <p className="text-sm text-red-700">{error}</p> : null}

      <button
        type="submit"
        disabled={busy}
        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-50"
      >
        {busy ? "Publishing…" : "Publish"}
      </button>
    </form>
  );
}
