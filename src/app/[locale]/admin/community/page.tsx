"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Report = {
  id: string;
  targetType: string;
  status: string;
  reason: string;
  details: string | null;
  resolution: string | null;
  createdAt: string;
  user: { name: string | null; username: string | null; email: string | null };
  reportedUser: {
    name: string | null;
    username: string | null;
    email: string | null;
    suspendedAt: string | null;
  } | null;
  artwork: { slug: string; title: string; status: string } | null;
  comment: { body: string } | null;
};

export default function CommunityModerationPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [filter, setFilter] = useState<"OPEN" | "ALL">("OPEN");

  async function load() {
    const res = await fetch("/api/admin/community/reports");
    const json = await res.json();
    setReports(json.reports || []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function act(id: string, action: string) {
    setBusy(id);
    await fetch(`/api/admin/community/reports/${id}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    await load();
    setBusy(null);
  }

  const rows = reports.filter((row) => (filter === "OPEN" ? row.status === "OPEN" : true));

  return (
    <div>
      <h1 className="text-2xl font-bold mb-2">Community moderation</h1>
      <p className="text-sm text-muted mb-6">
        Review reports from the website and Android app. Hide a painting, remove a comment, or suspend a
        member. This queue is for community staff, not encyclopedia super-admin tools.
      </p>
      <div className="flex gap-2 mb-4">
        <button
          type="button"
          onClick={() => setFilter("OPEN")}
          className={`rounded-full px-3 py-1 text-sm border ${filter === "OPEN" ? "border-primary text-primary" : "border-border"}`}
        >
          Open
        </button>
        <button
          type="button"
          onClick={() => setFilter("ALL")}
          className={`rounded-full px-3 py-1 text-sm border ${filter === "ALL" ? "border-primary text-primary" : "border-border"}`}
        >
          All
        </button>
      </div>
      {loading ? (
        <p className="text-muted">Loading reports…</p>
      ) : rows.length === 0 ? (
        <p className="text-muted">No reports in this view.</p>
      ) : (
        <div className="space-y-4">
          {rows.map((row) => (
            <article key={row.id} className="rounded-xl border border-border bg-card p-4">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold">
                  {row.targetType} · {row.reason} · {row.status}
                </span>
                <span className="text-muted">{new Date(row.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-sm mt-2">
                Reporter: {row.user.name} {row.user.username ? `@${row.user.username}` : ""}{" "}
                {row.user.email ? `(${row.user.email})` : ""}
              </p>
              {row.reportedUser ? (
                <p className="text-sm">
                  Reported member: {row.reportedUser.name}{" "}
                  {row.reportedUser.username ? (
                    <Link className="text-primary hover:underline" href={`/members/${row.reportedUser.username}`}>
                      @{row.reportedUser.username}
                    </Link>
                  ) : null}{" "}
                  {row.reportedUser.suspendedAt ? "· already suspended" : ""}
                </p>
              ) : null}
              {row.artwork ? (
                <p className="text-sm">
                  Painting:{" "}
                  <Link className="text-primary hover:underline" href={`/community/${row.artwork.slug}`}>
                    {row.artwork.title}
                  </Link>{" "}
                  ({row.artwork.status})
                </p>
              ) : null}
              {row.comment ? (
                <p className="text-sm mt-1 rounded-lg bg-accent p-2">{row.comment.body}</p>
              ) : null}
              {row.details ? <p className="text-sm text-muted mt-1">{row.details}</p> : null}
              {row.resolution ? <p className="text-xs text-muted mt-1">Resolution: {row.resolution}</p> : null}
              {row.status === "OPEN" ? (
                <div className="flex flex-wrap gap-2 mt-3">
                  {row.artwork ? (
                    <button
                      type="button"
                      disabled={busy === row.id}
                      onClick={() => act(row.id, "hide_artwork")}
                      className="rounded-full border border-border px-3 py-1 text-sm"
                    >
                      Hide painting
                    </button>
                  ) : null}
                  {row.comment ? (
                    <button
                      type="button"
                      disabled={busy === row.id}
                      onClick={() => act(row.id, "delete_comment")}
                      className="rounded-full border border-border px-3 py-1 text-sm"
                    >
                      Delete comment
                    </button>
                  ) : null}
                  {row.reportedUser ? (
                    <button
                      type="button"
                      disabled={busy === row.id}
                      onClick={() => act(row.id, "suspend_user")}
                      className="rounded-full border border-red-200 px-3 py-1 text-sm text-red-700"
                    >
                      Suspend member
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busy === row.id}
                    onClick={() => act(row.id, "dismiss")}
                    className="rounded-full border border-border px-3 py-1 text-sm"
                  >
                    Dismiss
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
