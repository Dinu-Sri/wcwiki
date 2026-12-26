import { expect, test, type Page } from "@playwright/test";
import { gallery } from "./accounts";

const viewer = (page: Page) => page.getByRole("dialog");
const shown = (page: Page) => viewer(page).getByRole("heading");

test("a visitor filters paintings and moves through them with the arrow keys", async ({ page }) => {
  await page.goto("/paintings");
  await page.getByRole("combobox", { name: "Artist", exact: true }).selectOption({ label: `${gallery.name} (3)` });
  await expect(page.getByRole("status")).toHaveText("3 paintings");
  await page.getByLabel("Sort by").selectOption("newest");
  await expect(page).toHaveURL(/artist=gallery-painter&sort=newest/);

  await page.getByRole("link", { name: /Blue river/ }).click();
  await expect(shown(page)).toHaveText("Blue river, 1901");
  await expect(viewer(page).getByText("Paintings: Gallery Painter · 1 of 3")).toBeVisible();
  await expect(viewer(page).getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect(shown(page)).toHaveText("Amber field, 1850");
  await viewer(page).getByRole("button", { name: "Next painting" }).click();
  await expect(shown(page)).toHaveText("Cold harbour");
  await page.keyboard.press("ArrowRight");
  await expect(shown(page)).toHaveText("Blue river, 1901");
  await page.keyboard.press("ArrowLeft");
  await expect(shown(page)).toHaveText("Cold harbour");

  // One step back closes the viewer, keeps the filters and lands on the last painting.
  await page.goBack();
  await expect(viewer(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/paintings\?artist=gallery-painter&sort=newest$/);
  await expect(page.getByRole("link", { name: /Cold harbour/ })).toBeFocused();

  await page.keyboard.press("Enter");
  await expect(shown(page)).toHaveText("Cold harbour");
  await page.keyboard.press("Escape");
  await expect(viewer(page)).toHaveCount(0);
  await page.getByRole("button", { name: "Remove filter: Gallery Painter" }).click();
  await expect(page).toHaveURL(/\/paintings\?sort=newest$/);
});

test("a shared address opens its painting, and closing shows the list", async ({ page }) => {
  await page.goto("/artists/gallery-painter/paintings");
  await page.getByRole("link", { name: /Amber field/ }).click();
  await expect(shown(page)).toBeVisible();
  const address = page.url();
  await page.goto("about:blank");
  await page.goto(address);
  await expect(shown(page)).toHaveText("Amber field, 1850");
  await viewer(page).getByRole("button", { name: "Close" }).click();
  await expect(viewer(page)).toHaveCount(0);
  await expect(page).toHaveURL(/\/artists\/gallery-painter\/paintings$/);
});

test("a visitor goes from a list to an artist and back to the same list", async ({ page }) => {
  await page.goto("/artists?country=FR");
  await expect(page.getByRole("status")).toHaveText("1 artist");
  await page.getByRole("link", { name: gallery.name, exact: true }).click();
  await expect(page.getByRole("heading", { name: gallery.name, level: 1 })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Artists" })).toHaveAttribute("aria-current", "true");
  await page.getByRole("link", { name: "Back to Artists: France" }).click();
  await expect(page).toHaveURL(/\/artists\?country=FR$/);
  await expect(page.getByRole("status")).toHaveText("1 artist");

  await page.getByRole("link", { name: `3 paintings by ${gallery.name}` }).click();
  await expect(page.getByRole("heading", { name: `Paintings by ${gallery.name}`, level: 1 })).toBeVisible();
  await page.getByRole("link", { name: /Amber field/ }).click();
  await viewer(page).getByRole("link", { name: "About this painting" }).click();
  await expect(page).toHaveURL(/\/paintings\/amber-field$/);
  await page.getByRole("link", { name: `Back to Paintings by ${gallery.name}` }).click();
  await expect(page).toHaveURL(/\/artists\/gallery-painter\/paintings$/);
});

test("search engines get the paintings of an artist as artworks", async ({ request }) => {
  const html = await (await request.get("/artists/gallery-painter/paintings")).text();
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const collection = schemas.find((schema) => schema["@type"] === "CollectionPage");
  expect(collection.mainEntity.itemListElement).toHaveLength(3);
  expect(collection.mainEntity.itemListElement.map(({ item }: { item: { name: string } }) => item.name).sort()).toEqual(["Amber field", "Blue river", "Cold harbour"]);
  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/artists/gallery-painter/paintings</loc>");
  expect(sitemap).toMatch(/<image:loc>[^<]*\/logo\.webp<\/image:loc>/);
});

for (const [name, width, height] of [["laptop", 1366, 650], ["desktop", 1920, 1080], ["phone", 390, 664]] as const) {
  test(`the home page fits a ${name} screen without scrolling`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Watercolor Art Encyclopedia");
    expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBe(0);
    await page.getByRole("navigation", { name: "In numbers" }).getByRole("link", { name: /Artists/ }).click();
    await expect(page).toHaveURL(/\/artists$/);
  });
}
