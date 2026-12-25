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
