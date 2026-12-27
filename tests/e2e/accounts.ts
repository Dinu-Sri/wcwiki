/** Accounts that exist only in the throwaway test database. */
export const password = "test-only-password";
export const editor = { name: "Test Editor", email: "editor@example.org" };
export const approver = { name: "Test Approver", email: "approver@example.org" };
export const member = { name: "Test Member", email: "member@example.org" };
export const admin = { name: "Test Admin", email: "admin@example.org" };
export const artist = { name: "Test Watercolourist", slug: "test-watercolourist", bio: "Paints rivers." };
/** An artist with three paintings, for the lists and the picture viewer. */
export const gallery = { name: "Gallery Painter", slug: "gallery-painter", nationality: "French" };
export const galleryPaintings = [["Amber field", 1850], ["Blue river", 1901], ["Cold harbour", null]].map(([title, year]) => ({
  title: String(title), slug: String(title).toLowerCase().replace(" ", "-"), year: year as number | null, images: ["/logo.webp"],
}));
export const painting = { title: "Painting Listed Twice", slug: "painting-listed-twice" };
/** Reference photos by one photographer. A member has painted the first. */
export const photos = [
  { title: "Boats at Galle", country: "Sri Lanka", city: "Galle", tags: ["boat"] },
  { title: "Kandy Lake", country: "Sri Lanka", city: "Kandy", tags: ["lake"] },
  { title: "Castle Gate", country: "Italy", city: "Brescia", tags: ["stone"] },
].map((photo, index) => ({
  ...photo, slug: photo.title.toLowerCase().replaceAll(" ", "-"), status: "APPROVED" as const, attributionName: "Photo Taker",
  previewUrl: "/logo.webp", thumbnailUrl: "/logo.webp", createdAt: new Date(Date.UTC(2026, 0, 9 - index)),
}));
