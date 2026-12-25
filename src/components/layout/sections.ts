export const SECTIONS = [
  ["/artists", "Artists"],
  ["/paintings", "Paintings"],
  ["/articles", "Articles"],
  ["/painting-references", "Painting Reference"],
  ["/community", "Community"],
] as const;

/** The section of a page. The paintings of one artist belong to Artists, as their address says. */
export const isIn = (pathname: string, section: string) => pathname === section || pathname.startsWith(`${section}/`);
