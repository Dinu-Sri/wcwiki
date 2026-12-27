import { expect, test, type Page } from "@playwright/test";
import { gallery, member } from "./accounts";
import { signIn } from "./sign-in";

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

test("a visitor filters reference photos by place and opens one with its details", async ({ page }) => {
  await page.goto("/painting-references");
  await expect(page.getByRole("status")).toHaveText("3 photos");
  await page.getByRole("combobox", { name: "City or place" }).selectOption({ label: "Brescia (1)" });
  await expect(page.getByRole("status")).toHaveText("1 photo");
  // Only the photos in Brescia are left, so the way to Sri Lanka goes through taking the city off.
  await page.getByRole("button", { name: "Remove filter: Brescia" }).click();
  await page.getByRole("combobox", { name: "Country" }).selectOption({ label: "Sri Lanka (2)" });
  await expect(page.getByRole("status")).toHaveText("2 photos");

  await page.getByRole("link", { name: /Boats at Galle/ }).click();
  await expect(shown(page).first()).toHaveText("Boats at Galle");
  await expect(viewer(page).getByRole("link", { name: "My boats" })).toHaveAttribute("href", "/community/my-boats");
  await expect(viewer(page).getByRole("button", { name: /Add to My Painting Reference List/ })).toBeVisible();
  await viewer(page).getByRole("button", { name: "Next photo" }).click();
  await expect(shown(page).first()).toHaveText("Kandy Lake");
  await expect(viewer(page).getByText("No one has shared a painting of it yet.")).toBeVisible();
  await viewer(page).getByRole("link", { name: "All details and attribution" }).click();
  await expect(page).toHaveURL(/\/painting-references\/kandy-lake$/);
  await page.getByRole("button", { name: "Enlarge Kandy Lake" }).click();
  await expect(shown(page).first()).toHaveText("Kandy Lake");
  await page.keyboard.press("Escape");
  await page.getByRole("banner").getByRole("link", { name: "Back to Painting References: Sri Lanka" }).click();
  await expect(page).toHaveURL(/\/painting-references\?country=sri-lanka$/);

  await page.getByRole("searchbox", { name: "Search reference photos" }).fill("lake kandy");
  await expect(page.getByRole("status")).toHaveText("1 photo");
});

test("a member keeps a photo from the viewer", async ({ page }) => {
  await signIn(page, member.email);
  await page.goto("/painting-references");
  await page.getByRole("link", { name: /Castle Gate/ }).click();
  await viewer(page).getByRole("button", { name: /Add to My/ }).click();
  await expect(viewer(page).getByRole("button", { name: /In My Painting Reference List/ })).toBeVisible();
  await page.reload();
  await expect(viewer(page).getByRole("button", { name: /In My Painting Reference List/ })).toBeVisible();
});

test("the header leads one level up when there is no list to go back to", async ({ page }) => {
  await page.goto("/paintings/amber-field");
  const header = page.getByRole("banner");
  // A colour written as rgba would let the page show through.
  expect(await header.evaluate((element) => getComputedStyle(element).backgroundColor)).toMatch(/^rgb\(/);
  await header.getByRole("link", { name: "Back to Paintings" }).click();
  await expect(page).toHaveURL(/\/paintings$/);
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

for (const [name, width, height] of [["desktop", 1907, 918], ["laptop", 1366, 657], ["phone", 390, 844]] as const) {
  test(`the search list on the home page stays inside a ${name} screen`, async ({ page }) => {
    const words = Array.from({ length: 8 }, (_, index) => ({ text: `turner ${index + 1}`, highlighted: `turner ${index + 1}`, count: 9 - index }));
    await page.route("**/api/search/suggest*", (route) => route.fulfill({ json: { suggestions: words } }));
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.getByRole("combobox").click();
    const last = page.getByRole("option", { name: "turner 8" });
    await expect(last).toBeAttached();
    const list = page.getByRole("combobox").locator("xpath=../following-sibling::div");
    await expect.poll(async () => { const box = (await list.boundingBox())!; return box.y + box.height; }).toBeLessThanOrEqual(height);
    // The arrow keys bring the last row into view.
    await page.keyboard.press("ArrowUp");
    await expect(last).toBeInViewport({ ratio: 1 });
    await page.screenshot({ path: test.info().outputPath("list.png") });
  });
}
