/** Serialise JSON-LD so stored text cannot close the surrounding script tag. */
export function jsonLdHtml(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/** Keep search <mark> highlights, drop every other tag and escape what is left. */
export function highlightHtml(value: string | null | undefined): string {
  return String(value ?? "")
    .split(/(<\/?mark>)/)
    .map((part) =>
      part === "<mark>" || part === "</mark>"
        ? part
        : part.replace(/<[^>]*>/g, " ").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    )
    .join("");
}
