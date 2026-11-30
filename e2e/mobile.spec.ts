import { test, expect } from "@playwright/test";
import he from "../src/lib/i18n/dictionaries/he";

// 10. The app is usable on a phone: no horizontal overflow, mobile navigation works.
for (const path of ["/", "/jobs", "/jobs/new", "/companies", "/cvs", "/followups", "/analytics", "/settings"]) {
  test(`no horizontal overflow on ${path}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator("main")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });
}

test("mobile navigation opens from the side matching RTL and navigates", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: he.nav.menu }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet).toBeVisible();
  const vw = page.viewportSize()!.width;
  // In RTL the drawer is anchored to the right edge (poll: it slides in).
  await expect.poll(async () => {
    const box = await sheet.boundingBox();
    return box ? Math.round(box.x + box.width) : 0;
  }).toBeGreaterThanOrEqual(vw - 1);
  await sheet.getByRole("link", { name: he.nav.jobs }).click();
  await expect(page).toHaveURL(/\/jobs$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(he.jobs.title);
});
