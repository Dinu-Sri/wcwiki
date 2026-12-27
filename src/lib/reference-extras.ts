/** What the viewer asks for when a reference photo opens. */
export type ReferenceExtras = {
  signedIn: boolean; saved: boolean; saves: number;
  paintings: { slug: string; title: string; image: string; artist: string }[];
};
