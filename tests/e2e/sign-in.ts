import { expect, type Page } from "@playwright/test";
import { password } from "./accounts";

export async function signIn(page: Page, email: string) {
  await page.goto("/auth/login");
  await page.getByPlaceholder("you@example.com").fill(email);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).not.toHaveURL(/auth\/login/);
}
