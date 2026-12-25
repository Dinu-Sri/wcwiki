import type { Picture } from "@/lib/browse";

/** Takes one painting of each artist in turn, so that no artist fills the strip. `turn` changes which come first. */
export function pickForStrip(pictures: Picture[], size: number, turn: number): Picture[] {
  const byArtist = new Map<string, Picture[]>();
  for (const picture of pictures) {
    if (picture.image) byArtist.set(picture.artist, [...(byArtist.get(picture.artist) ?? []), picture]);
  }
  const from = <T,>(list: T[], start: number) => list.map((_, index) => list[(index + start) % list.length]);
  const artists = from([...byArtist.values()], turn).map((list) => from(list, turn));
  const longest = Math.max(0, ...artists.map((list) => list.length));
  return Array.from({ length: longest }, (_, row) => artists.flatMap((list) => list[row] ?? [])).flat().slice(0, size);
}
