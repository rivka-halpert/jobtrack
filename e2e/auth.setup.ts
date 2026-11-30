import { test as setup, expect } from "@playwright/test";
import he from "../src/lib/i18n/dictionaries/he";

const authFile = "e2e/.auth/user.json";

setup("1. user logs in", async ({ page }) => {
  const email = process.env.E2E_EMAIL;
  const password = process.env.E2E_PASSWORD;
  if (!email || !password) throw new Error("Set E2E_EMAIL / E2E_PASSWORD in .env.local and run `npm run e2e:setup`");

  // Unauthenticated visitors are redirected to the login page.
  await page.goto("/jobs");
  await expect(page).toHaveURL(/\/login\?next=%2Fjobs/);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  // Wrong password shows a generic error.
  await page.getByLabel(he.auth.email).fill(email);
  await page.getByLabel(he.auth.password).fill("definitely-wrong-123");
  await page.getByRole("button", { name: he.auth.loginSubmit }).click();
  await expect(page.getByRole("alert").filter({ hasText: he.auth.invalidCredentials })).toBeVisible();

  await page.getByLabel(he.auth.password).fill(password);
  await page.getByRole("button", { name: he.auth.loginSubmit }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await page.context().storageState({ path: authFile });
});
