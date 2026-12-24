import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { admin, approver, artist, editor, password } from "./accounts";

async function signIn(page: Page, email: string) {
  await page.goto("/auth/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).not.toHaveURL(/auth\/login/);
}

const currentUser = async (page: Page) => (await (await page.request.get("/api/auth/session")).json())?.user;

test("a visitor can register, sign out and sign back in", async ({ page }) => {
  const email = "visitor@example.org";
  await page.goto("/auth/register");
  await page.getByPlaceholder("Your name").fill("New Visitor");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.getByPlaceholder("Minimum 8 characters").fill(password);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Create Account" }).click();
  await expect(page).not.toHaveURL(/auth\/register/);
  expect(await currentUser(page)).toMatchObject({ email, role: "USER" });

  await page.context().clearCookies();
  expect(await currentUser(page)).toBeUndefined();
  await signIn(page, email);
  expect(await currentUser(page)).toMatchObject({ email });
});

test("a wrong password is refused", async ({ page }) => {
  await page.goto("/auth/login");
  await page.getByPlaceholder("you@example.com").fill(editor.email);
  await page.locator('input[type="password"]').fill("not-the-password");
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page.getByText("Invalid email or password")).toBeVisible();
});

test("an editor's change appears only after approval", async ({ page, browser }) => {
  const newBio = "Paints rivers and harbours.";
  await signIn(page, editor.email);
  await page.goto(`/edit/artist/${artist.slug}`);
  await page.getByPlaceholder("Artist biography...").fill(newBio);
  await page.locator('form button[type="submit"]').last().click();
  await expect(page.getByText("1 change(s) submitted for review.")).toBeVisible();

  const visitor = await (await browser.newContext()).newPage();
  await visitor.goto(`/artists/${artist.slug}`);
  await expect(visitor.getByText(artist.bio, { exact: true }).first()).toBeVisible();
  await expect(visitor.getByText(newBio)).toHaveCount(0);

  const reviewer = await (await browser.newContext()).newPage();
  await signIn(reviewer, approver.email);
  await reviewer.goto("/admin/edits");
  await reviewer.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(reviewer.getByText("No pending edits to review.")).toBeVisible();

  await visitor.reload();
  await expect(visitor.getByText(newBio).first()).toBeVisible();
});

test("a member can publish a painting", async ({ page }) => {
  await signIn(page, editor.email);
  await page.goto("/community/publish");
  const photo = await sharp({ create: { width: 900, height: 600, channels: 3, background: "#4488aa" } }).jpeg().toBuffer();
  await page.locator('input[type="file"]').setInputFiles({ name: "harbour.jpg", mimeType: "image/jpeg", buffer: photo });
  await page.getByPlaceholder("Rainy Street").fill("Harbour at dawn");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(page).toHaveURL(/\/community\/harbour-at-dawn/);
  await expect(page.getByRole("heading", { name: "Harbour at dawn" })).toBeVisible();

  const image = page.locator('main img[src*="/uploads/community/"]').first();
  await expect(image).toBeVisible();
  expect(await image.evaluate((img: HTMLImageElement) => img.decode().then(() => img.naturalWidth))).toBeGreaterThan(0);
});

test("an admin can make and download a backup", async ({ page }) => {
  await signIn(page, admin.email);
  await page.goto("/admin/backups");
  await expect(page.getByText("No Backups Yet")).toBeVisible();
  await page.getByRole("button", { name: "Backup Now" }).click();
  await expect(page.getByText(/Backup created: wcwiki-/)).toBeVisible();
  await expect(page.getByText("Backups Are Only on This Server")).toBeVisible();
  await page.screenshot({ path: "test-results/backups.png", fullPage: true });
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toMatch(/^wcwiki-.*\.sql\.gz$/);
});

test("search finds an artist", async ({ page }) => {
  test.skip(!process.env.MEILISEARCH_HOST, "Needs Meilisearch (MEILISEARCH_HOST)");
  await page.goto("/search?q=watercolourist");
  await page.locator(`main a[href$="/artists/${artist.slug}"]`).first().click();
  await expect(page.getByRole("heading", { name: artist.name, level: 1 })).toBeVisible();
});

test("staff build a sourced fact", async ({ page }) => {
  await signIn(page, approver.email);
  await page.goto("/admin");
  await page.getByRole("link", { name: "Artist profiles" }).click();
  await page.getByLabel("Artist name").fill("Test Painter");
  await page.getByLabel("Type", { exact: true }).selectOption("LIVING");
  await page.getByRole("button", { name: "Create profile" }).click();
  await expect(page.getByRole("heading", { name: "Test Painter" })).toBeVisible();

  // Hidden tabs keep what was typed, so look only at the open one.
  const panel = page.getByRole("tabpanel");
  const addSource = async (title: string) => {
    await page.getByRole("tab", { name: "Sources" }).click();
    await panel.getByLabel("Kind of source").selectOption("PRESS");
    await panel.getByLabel("Title", { exact: true }).fill(title);
    await panel.getByLabel("Web address", { exact: true }).fill(`https://example.org/${encodeURIComponent(title)}`);
    await panel.getByRole("button", { name: "Add source" }).click();
    await expect(panel.getByRole("listitem").filter({ hasText: title })).toBeVisible();
  };
  const fact = panel.getByRole("article").filter({ hasText: "Gold medal" });
  const cite = async (title: string) => {
    await page.getByRole("tab", { name: "Facts" }).click();
    await fact.getByRole("button", { name: "Add evidence" }).click();
    await fact.getByLabel("Source", { exact: true }).selectOption({ label: title });
    await fact.getByLabel("Quote").fill("won the gold medal");
    await fact.getByRole("button", { name: "Save evidence" }).click();
    await expect(fact.getByRole("listitem").filter({ hasText: title })).toBeVisible();
  };

  await addSource("City Paper");
  await page.getByRole("tab", { name: "Facts" }).click();
  await panel.getByLabel("Kind of fact").selectOption("AWARD");
  await panel.getByLabel("Award", { exact: true }).fill("Gold medal");
  await panel.getByLabel("Awarded by").fill("Watercolour Society");
  await panel.getByRole("button", { name: "Add fact" }).click();
  await cite("City Paper");
  await expect(fact.getByText("Needs more sources")).toBeVisible();
  await fact.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(fact.getByRole("alert")).toContainText("This fact needs more sources");

  await addSource("Art Weekly");
  await cite("Art Weekly");
  await expect(fact.getByText("Confirmed")).toBeVisible();
  await fact.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(fact.getByText("Approved", { exact: true })).toBeVisible();

  expect((await page.goto("/artists/test-painter"))?.status()).toBe(404);

  await page.goto("/admin/profiles");
  await page.getByRole("link", { name: "Test Painter" }).click();
  await page.getByRole("button", { name: "Rename" }).click();
  await page.getByLabel("Artist name").fill("Best Painter");
  await page.getByRole("button", { name: "Save name" }).click();
  await expect(page.getByRole("heading", { name: "Best Painter" })).toBeVisible();
  await page.getByRole("button", { name: "Delete profile" }).click();
  await page.getByRole("button", { name: "Yes, delete" }).click();
  await expect(page.getByText("No profiles yet.")).toBeVisible();
});
