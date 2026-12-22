type Viewer = { id?: string | null; role?: string | null } | null | undefined;

const EDITOR_ROLES = ["EDITOR", "APPROVER", "SUPER_ADMIN"];

export function isReviewer(viewer: Viewer) {
  return viewer?.role === "APPROVER" || viewer?.role === "SUPER_ADMIN";
}

/** Unpublished articles are visible to their author and to editing staff only. */
export function canViewArticle(article: { status: string; authorId: string }, viewer: Viewer) {
  if (article.status === "APPROVED") return true;
  if (!viewer?.id) return false;
  return article.authorId === viewer.id || EDITOR_ROLES.includes(viewer.role ?? "");
}
