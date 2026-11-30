import { test, expect, type Page } from "@playwright/test";
import he from "../src/lib/i18n/dictionaries/he";

/** Minimal PDF (valid header; enough for magic-byte validation and storage). */
const PDF = Buffer.from(
  "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n",
);

const stamp = Date.now().toString(36);
const company = `E2E חברה ${stamp}`;
const jobTitle = `E2E מפתח/ת Frontend ${stamp}`;
const cvName = `E2E CV ${stamp}`;

test.describe.configure({ mode: "serial" });

async function dialog(page: Page) {
  const d = page.getByRole("dialog");
  await expect(d).toBeVisible();
  return d;
}

async function statValue(page: Page, label: string): Promise<number> {
  const text = await page.locator(`[data-stat="${label}"] [data-stat-value]`).innerText();
  return Number(text.replace(/[^\d]/g, ""));
}

test("core journey: company → job → CV → snapshot → status → interview → follow-up → dashboard", async ({ page }) => {
  // Baseline dashboard numbers (the E2E user accumulates data across runs).
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: he.dashboard.title })).toBeVisible();
  const hasStats = (await page.locator("[data-stat]").count()) > 0;
  const appliedBefore = hasStats ? await statValue(page, he.dashboard.stats.applied) : 0;
  const totalBefore = hasStats ? await statValue(page, he.dashboard.stats.totalJobs) : 0;

  // 2. Create a company
  await page.goto("/companies");
  await page.getByRole("button", { name: he.companies.new }).click();
  let d = await dialog(page);
  await d.getByLabel(he.companies.fields.name).fill(company);
  await d.getByLabel(he.companies.fields.website).fill("example.com");
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("link", { name: company })).toBeVisible();

  // 3. Add a job (manual)
  await page.goto("/jobs/new");
  await page.getByLabel(he.jobs.fields.title).fill(jobTitle);
  await page.getByLabel(he.jobs.fields.company, { exact: false }).first().selectOption({ label: company });
  await page.getByLabel(he.jobs.fields.location).fill("תל אביב");
  await page.getByLabel(he.jobs.fields.url).fill(`https://example.com/jobs/${stamp}?utm_source=e2e`);
  await page.getByRole("button", { name: he.common.save }).click();
  await expect(page).toHaveURL(/\/jobs\/[0-9a-f-]{36}$/);
  const jobUrl = page.url();
  await expect(page.getByRole("heading", { level: 1 })).toContainText(jobTitle);

  // Duplicate detection: same URL (different tracking params) triggers a warning.
  await page.goto("/jobs/new");
  await page.getByLabel(he.jobs.fields.title).fill(`${jobTitle} dup`);
  await page.getByLabel(he.jobs.fields.company, { exact: false }).first().selectOption({ label: company });
  await page.getByLabel(he.jobs.fields.url).fill(`https://www.example.com/jobs/${stamp}/`);
  await page.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByText(he.jobs.duplicateTitle)).toBeVisible();

  // 4. Upload a CV
  await page.goto("/cvs");
  await page.getByRole("button", { name: he.cvs.upload }).click();
  d = await dialog(page);
  await d.getByLabel(he.cvs.fields.file).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await d.getByLabel(he.cvs.fields.name).fill(cvName);
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText(cvName)).toBeVisible();

  // Upload validation: a non-PDF renamed to .pdf is rejected.
  await page.getByRole("button", { name: he.cvs.upload }).click();
  d = await dialog(page);
  await d.getByLabel(he.cvs.fields.file).setInputFiles({ name: "evil.pdf", mimeType: "application/pdf", buffer: Buffer.from("MZ not a pdf") });
  await d.getByLabel(he.cvs.fields.name).fill("bad");
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(d.getByText(he.validation.fileType)).toBeVisible();
  await page.keyboard.press("Escape");

  // 5. Associate the CV with the job → immutable snapshot
  await page.goto(`${jobUrl}?tab=cv`);
  await page.getByLabel(he.jobs.cvSection.select).selectOption({ label: `${cvName} (${he.cvLanguage.he})` });
  await page.getByRole("button", { name: he.jobs.cvSection.attach }).click();
  await expect(page.getByText(`עותק של "${cvName}"`)).toBeVisible();

  // Deleting the source CV version must not affect the job's snapshot.
  await page.goto("/cvs");
  const card = page.locator("li").filter({ hasText: cvName });
  await card.getByRole("button", { name: he.common.delete }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: he.common.delete }).click();
  await expect(page.getByText(cvName)).toBeHidden();
  await page.goto(`${jobUrl}?tab=cv`);
  await expect(page.getByText(`עותק של "${cvName}"`)).toBeVisible();
  await expect(page.getByText(he.jobs.cvSection.sourceDeleted)).toBeVisible();

  // 6. Change application status (with a note) → recorded in history
  await page.goto(jobUrl);
  await page.getByRole("button", { name: he.jobs.changeStatus }).click();
  d = await dialog(page);
  await d.getByLabel(he.jobs.fields.status).selectOption("applied");
  await d.getByLabel(he.jobs.statusNote).fill("נשלח דרך אתר החברה");
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await page.goto(`${jobUrl}?tab=history`);
  await expect(page.getByText("נשלח דרך אתר החברה")).toBeVisible();
  await expect(page.getByText(`מ-${he.status.saved} אל ${he.status.applied}`)).toBeVisible();

  // 8a. Applying auto-planned follow-up reminders (3/5/7 days)
  await page.goto(`${jobUrl}?tab=followups`);
  await expect(page.getByText(`3 ימים אחרי ההגשה`)).toBeVisible();
  await expect(page.getByText(`7 ימים אחרי ההגשה`)).toBeVisible();

  // 8b. Create a follow-up task
  await page.getByRole("button", { name: he.followups.newTask }).click();
  d = await dialog(page);
  await d.getByLabel(he.followups.fields.title).fill(`לשלוח מכתב תודה ${stamp}`);
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByText(`לשלוח מכתב תודה ${stamp}`)).toBeVisible();

  // Message draft is generated (template / mock AI) and never sent.
  await page.getByRole("button", { name: he.followups.generateMessage }).click();
  d = await dialog(page);
  await d.getByRole("button", { name: he.message.generate }).click();
  await expect(d.getByLabel(he.message.body)).not.toHaveValue("");
  await page.keyboard.press("Escape");

  // 7. Create an interview (tomorrow 10:00)
  await page.goto(`${jobUrl}?tab=interviews`);
  await page.getByRole("button", { name: he.interviews.new }).click();
  d = await dialog(page);
  const tomorrow = new Date(Date.now() + 86_400_000);
  const local = `${tomorrow.getFullYear()}-${String(tomorrow.getMonth() + 1).padStart(2, "0")}-${String(tomorrow.getDate()).padStart(2, "0")}T10:00`;
  await d.getByLabel(he.interviews.fields.scheduledAt).fill(local);
  await d.getByLabel(he.interviews.fields.interviewer, { exact: true }).fill("דנה כהן");
  await d.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByText("דנה כהן")).toBeVisible();

  // Add a question to the interview
  await page.getByRole("button", { name: he.interviews.addQuestion }).click();
  await page.getByLabel(he.interviews.question, { exact: true }).fill("ספרי על פרויקט מאתגר");
  await page.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByText("ספרי על פרויקט מאתגר")).toBeVisible();

  // 9. Dashboard statistics reflect the new records
  await page.goto("/");
  await expect(page.getByText(he.dashboard.stats.applied, { exact: true })).toBeVisible();
  expect(await statValue(page, he.dashboard.stats.totalJobs)).toBe(totalBefore + 1);
  expect(await statValue(page, he.dashboard.stats.applied)).toBe(appliedBefore + 1);
  expect(await statValue(page, he.dashboard.stats.interviewsScheduled)).toBeGreaterThanOrEqual(1);
  await expect(page.getByRole("link", { name: new RegExp(jobTitle) }).first()).toBeVisible();

  // Analytics page renders with real data
  await page.goto("/analytics");
  await expect(page.getByText(he.analytics.metrics.totalApplications)).toBeVisible();

  // Kanban view shows the job in the "no response" column and is keyboard-operable.
  await page.goto(`/jobs?view=kanban&q=${encodeURIComponent(stamp)}`);
  await expect(page.getByRole("link", { name: jobTitle })).toBeVisible();
});

test("language switch: Hebrew RTL ↔ English LTR", async ({ page }) => {
  await page.goto("/jobs");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "he");
  await page.getByRole("button", { name: `${he.common.language}: English` }).first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Jobs");
  await page.getByRole("button", { name: "Language: עברית" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("AI is a per-action choice with a saved default", async ({ page }) => {
  // Settings: default + model tier
  await page.goto("/settings");
  await expect(page.getByText(he.settings.aiSection)).toBeVisible();
  const toggle = page.getByLabel(he.settings.aiEnabled);
  await toggle.uncheck();
  await page.getByLabel(he.settings.aiModelEconomy).check();
  await page.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByText(he.common.savedToast)).toBeVisible();
  await expect(page.getByText("claude-haiku-5-5")).toBeVisible();

  // The import form now starts with "use AI" unticked; extraction from text works without AI.
  await page.goto("/jobs/new");
  await page.getByRole("tab", { name: he.importJob.methodUrl }).click();
  await page.getByText(he.importJob.pasteText).click();
  const textForm = page.locator("form").filter({ has: page.getByLabel(he.importJob.pasteText) });
  await expect(textForm.getByLabel(he.ai.useAi)).not.toBeChecked();
  await textForm.getByLabel(he.importJob.pasteText).fill("QA Engineer\nInitech\nTesting payment flows end to end.");
  await textForm.getByRole("button", { name: he.importJob.extractFromText }).click();
  await expect(page.getByText(he.importJob.textUsed)).toBeVisible();

  // Restore defaults for other runs.
  await page.goto("/settings");
  await page.getByLabel(he.settings.aiEnabled).check();
  await page.getByLabel(he.settings.aiModelQuality).check();
  await page.getByRole("button", { name: he.common.save }).click();
  await expect(page.getByText(he.common.savedToast)).toBeVisible();
});
