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
