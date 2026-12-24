export type SourceIdentity = { id: string; originGroup: string | null; url: string | null; isbn: string | null };

function pageKey(address: string) {
  try {
    const url = new URL(address);
    return `url:${url.host.replace(/^www\./, "")}${url.pathname.replace(/\/+$/, "")}${url.search}`;
  } catch {
    return `url:${address}`;
  }
}

/** ISBN-10 and ISBN-13 of one book share nine digits. The rest is a prefix and a check digit. */
function bookKey(isbn: string) {
  const digits = isbn.replace(/[^0-9x]/gi, "").toLowerCase();
  if (digits.length === 13 && digits.startsWith("978")) return `isbn:${digits.slice(3, 12)}`;
  return `isbn:${digits.length === 10 ? digits.slice(0, 9) : digits}`;
}

/**
 * Group sources that carry the same text: the same page, the same book, or marked by
 * staff. A mark is the ID of another source or any shared name. Gives each source ID its group.
 */
export function groupSources(sources: SourceIdentity[]): Map<string, number> {
  const groups: { ids: Set<string>; keys: Set<string> }[] = [];
  for (const source of sources) {
    const merged = { ids: new Set([source.id]), keys: new Set([`mark:${source.id}`]) };
    if (source.originGroup) merged.keys.add(`mark:${source.originGroup}`);
    if (source.url) merged.keys.add(pageKey(source.url));
    if (source.isbn) merged.keys.add(bookKey(source.isbn));
    for (let i = groups.length - 1; i >= 0; i--) {
      if (![...groups[i].keys].some((key) => merged.keys.has(key))) continue;
      const [found] = groups.splice(i, 1);
      found.ids.forEach((id) => merged.ids.add(id));
      found.keys.forEach((key) => merged.keys.add(key));
      i = groups.length; // the larger group may now reach one already passed
    }
    groups.push(merged);
  }
  return new Map(groups.flatMap((group, index) => [...group.ids].map((id) => [id, index] as const)));
}
