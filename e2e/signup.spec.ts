import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import he from "../src/lib/i18n/dictionaries/he";

// A brand-new visitor: no saved session.
test.use({ storageState: { cookies: [], origins: [] } });

const MAILPIT = process.env.E2E_MAILPIT_URL ?? "http://127.0.0.1:54324";

async function confirmationLink(email: string): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:"${email}"`)}`);
    const list = (await res.json()) as { messages?: { ID: string }[] };
    const id = list.messages?.[0]?.ID;
    if (id) {
      const msg = (await (await fetch(`${MAILPIT}/api/v1/message/${id}`)).json()) as { HTML: string };
      const href = msg.HTML.match(/href="([^"]*\/auth\/confirm\?[^"]*)"/)?.[1];
      if (href) return href.replace(/&amp;/g, "&");
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("confirmation email not received");
}

test("open sign-up: register → confirm by email → private empty account, no AI", async ({ page, baseURL }) => {
  const email = `signup-${Date.now().toString(36)}@jobtrack.test`;
  const password = `Signup${Date.now()}x`;

  await page.goto("/login");
  await page.getByRole("link", { name: he.auth.signupLink }).click();
  await expect(page).toHaveURL(/\/signup$/);
  await page.getByLabel(he.auth.fullName).fill("משתמשת חדשה");
  await page.getByLabel(he.auth.email).fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.locator("input[name=confirm]").fill(password);
  await page.getByRole("button", { name: he.auth.signupSubmit }).click();
  await expect(page.getByText(he.auth.checkEmail)).toBeVisible();

  // Cannot sign in before confirming the email.
  await page.goto("/login");
  await page.getByLabel(he.auth.email).fill(email);
  await page.getByLabel(he.auth.password).fill(password);
  await page.getByRole("button", { name: he.auth.loginSubmit }).click();
  await expect(page.getByText(he.auth.emailNotConfirmed)).toBeVisible();

  // The emailed link works (token_hash flow). Local SiteURL is :3000; the test server runs elsewhere.
  const link = new URL(await confirmationLink(email));
  await page.goto(`${baseURL}${link.pathname}${link.search}`);
  await expect(page).toHaveURL(new RegExp(`${baseURL}/?$`));

  // A new account is private and empty: the other user's jobs are invisible.
  await expect(page.getByText(he.dashboard.emptyTitle)).toBeVisible();
  await page.goto("/jobs");
  await expect(page.getByText(he.jobs.empty)).toBeVisible();

  // AI is reserved for approved emails (AI_ALLOWED_EMAILS) — the owner's key is not shared.
  await page.goto("/jobs/new");
  await page.getByRole("tab", { name: he.importJob.methodUrl }).click();
  await expect(page.getByLabel(he.ai.useAi).first()).toBeDisabled();
  await expect(page.getByText(he.ai.unavailable).first()).toBeVisible();

  // Clean up the test account.
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
  const { data } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const created = data.users.find((u) => u.email === email);
  if (created) await admin.auth.admin.deleteUser(created.id);
});
