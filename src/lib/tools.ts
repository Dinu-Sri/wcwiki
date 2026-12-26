/**
 * The tools of wcWIKI, the most important first. A new tool is one more entry here.
 * The home page has room for the first three. A fourth needs a page that lists them all.
 */
export type Tool = { href: string; name: string; line: string; /** The path of a 24 by 24 line icon. */ icon: string };

export const HOME_TOOLS = 3;
export const TOOLS: Tool[] = [
  {
    href: "/painting-references", name: "Painting References", line: "Find approved photos to paint from",
    icon: "M4 16l4.5-4.5a2 2 0 012.8 0L16 16m-2-2l1.5-1.5a2 2 0 012.8 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
  },
];
