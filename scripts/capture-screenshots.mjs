#!/usr/bin/env node
// Captures README screenshots of the demo account (run `npm run demo:seed` first).
// Usage: npm run screenshots   — expects a production server on SCREENSHOT_URL (default http://localhost:3210)
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const base = process.env.SCREENSHOT_URL || "http://localhost:3210";
const email = process.env.DEMO_EMAIL || "demo@jobtrack.test";
const password = process.env.DEMO_PASSWORD;
if (!password) {
  console.error("DEMO_PASSWORD missing in .env.local");
  process.exit(1);
}
const out = "docs/screenshots";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

async function session(viewport, locale, deviceScaleFactor = 1, isMobile = false) {
  const context = await browser.newContext({ viewport, deviceScaleFactor, isMobile, hasTouch: isMobile, locale: "he-IL", timezoneId: "Asia/Jerusalem" });
  await context.addCookies([{ name: "jt_locale", value: locale, url: base }]);
  const page = await context.newPage();
  await page.goto(`${base}/login`);
  await page.locator('input[name="email"]').fill(email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((u) => !u.pathname.startsWith("/login"), { timeout: 60_000 });
  return { context, page };
}

async function shot(page, path, file, { full = false, prepare } = {}) {
  await page.goto(`${base}${path}`, { waitUntil: "networkidle" });
  if (prepare) await prepare(page);
  await page.waitForTimeout(800); // let charts finish their entry animation
  await page.screenshot({ path: `${out}/${file}`, fullPage: full });
  console.log(`saved ${out}/${file}`);
}

// Desktop, Hebrew (RTL)
{
  const { context, page } = await session({ width: 1440, height: 900 }, "he");
  await shot(page, "/", "dashboard-he.png");
  await shot(page, "/jobs", "jobs-table-he.png");
  await shot(page, "/jobs?view=kanban", "kanban-he.png");
  await shot(page, "/analytics", "analytics-he.png");
  await shot(page, "/interviews", "interviews-he.png");
  // Job page with status history
  await page.goto(`${base}/jobs`, { waitUntil: "networkidle" });
  const href = await page.getByRole("link", { name: "Full-Stack Developer (React/Node)" }).first().getAttribute("href");
  await shot(page, `${href}?tab=history`, "job-history-he.png");
  await shot(page, "/jobs/new", "add-job-he.png", {
    prepare: async (p) => {
      await p.getByRole("tab", { name: "מקישור" }).click();
    },
  });
  await context.close();
}

// Desktop, English (LTR)
{
  const { context, page } = await session({ width: 1440, height: 900 }, "en");
  await shot(page, "/", "dashboard-en.png");
  await context.close();
}

// Mobile, Hebrew
{
  const { context, page } = await session({ width: 390, height: 844 }, "he", 2, true);
  await shot(page, "/", "mobile-dashboard-he.png");
  await shot(page, "/jobs", "mobile-jobs-he.png");
  await context.close();
}

await browser.close();
