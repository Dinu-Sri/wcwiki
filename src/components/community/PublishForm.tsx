"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type SavedRef = { id: string; title: string; slug: string };

export function PublishForm() {
  const { status } = useSession();
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [referenceSlug, setReferenceSlug] = useState("");
  const [saves, setSaves] = useState<SavedRef[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login?callbackUrl=/community/publish");
    }
  }, [status, router]);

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
          referenceId: referenceSlug || undefined,
        }),
      });
      const publishJson = await publishRes.json();
      if (!publishRes.ok) {
        throw new Error(publishJson.error?.message || "Could not publish.");
      }
      router.push(`/community/${publishJson.data.slug}`);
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
          placeholder="Rainy Street"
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

      {saves.length > 0 ? (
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
          Save a painting reference first to link it.{" "}
          <Link href="/painting-references" className="text-primary hover:underline">
            Browse references
          </Link>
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
