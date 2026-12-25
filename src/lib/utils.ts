/** Letters that have no plain letter inside them for NFKD to find. */
const PLAIN: Record<string, string> = { ß: "ss", æ: "ae", œ: "oe", ø: "o", ł: "l", đ: "d", ð: "d", þ: "th", ı: "i" };

/**
 * Generate a URL-safe slug from a string. Accented letters keep their plain letter: Dürer becomes durer.
 */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ßæœøłđðþı]/g, (letter) => PLAIN[letter])
    .normalize("NFKD")
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Where to go after signing in. Only pages on this site, never another address. */
export function returnPath(path: string | null): string {
  // Browsers drop tabs and line breaks from an address, so read it as they do and then compare the site.
  const here = "https://here.invalid";
  if (!path?.startsWith("/") || !URL.canParse(path, here)) return "/";
  const { origin, pathname, search, hash } = new URL(path, here);
  return origin === here && !pathname.startsWith("//") ? pathname + search + hash : "/";
}

/**
 * Truncate text to a max length, ending at a word boundary.
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  const truncated = text.slice(0, maxLength);
  return truncated.slice(0, truncated.lastIndexOf(" ")) + "…";
}

/**
 * Format a year range for display (e.g., "1840–1926" or "b. 1985").
 */
export function formatLifespan(
  birthYear?: number | null,
  deathYear?: number | null
): string {
  if (birthYear && deathYear) return `${birthYear}–${deathYear}`;
  if (birthYear) return `b. ${birthYear}`;
  return "";
}
