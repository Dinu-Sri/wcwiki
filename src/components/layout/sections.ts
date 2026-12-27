export const SECTIONS = [
  ["/artists", "Artists"],
  ["/paintings", "Paintings"],
  ["/articles", "Articles"],
  ["/painting-references", "Painting Reference"],
  ["/community", "Community"],
] as const;

/** The section of a page. The paintings of one artist belong to Artists, as their address says. */
export const isIn = (pathname: string, section: string) => pathname === section || pathname.startsWith(`${section}/`);

const PRIVATE = ["admin", "edit", "profile"];
/** Pages for work, where the way back is not the last list of paintings. */
export const isPrivate = (pathname: string) => PRIVATE.includes(pathname.split("/")[1]);

const EDITED: Record<string, string> = { artist: "artists", painting: "paintings", article: "articles" };
/** The page one level above this one. Null at the top. */
export function above(pathname: string): { url: string; label: string } | null {
  const [first, second, third] = pathname.split("/").filter(Boolean);
  if (!second) return null;
  if (first === "admin") return { url: "/admin", label: "Admin" };
  if (first === "profile") return { url: "/dashboard", label: "Dashboard" };
  if (first === "members") return { url: "/community", label: "Community" };
  if (first === "edit" && EDITED[second]) return third && third !== "new" ? { url: `/${EDITED[second]}/${third}`, label: `the ${second}` } : { url: `/${EDITED[second]}`, label: `${second}s` };
  if (first === "artists" && third) return { url: `/artists/${second}`, label: "the artist" };
  const section = SECTIONS.find(([href]) => href === `/${first}`);
  return section ? { url: section[0], label: section[1] } : null;
}
