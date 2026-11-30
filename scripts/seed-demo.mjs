#!/usr/bin/env node
// Seeds a FICTIONAL demo account for README screenshots. LOCAL SUPABASE ONLY.
// Usage: npm run demo:seed            (reads .env.local; DEMO_EMAIL / DEMO_PASSWORD)
// All companies, people and jobs below are invented. Re-running replaces the demo data.
import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "node:crypto";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.DEMO_EMAIL || "demo@jobtrack.test";
const password = process.env.DEMO_PASSWORD;
if (!url || !key || !password) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY or DEMO_PASSWORD in .env.local");
  process.exit(1);
}
// Safety: never write demo data into a cloud project.
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url)) {
  console.error(`Refusing to seed demo data into a non-local Supabase (${new URL(url).host}).`);
  process.exit(1);
}

const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const must = (r, what) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};
const DAY = 86_400_000;
const now = Date.now();
const daysAgo = (d, hour = 9) => {
  const t = new Date(now - d * DAY);
  t.setUTCHours(hour - 2, 0, 0, 0);
  return t.toISOString();
};
const dateAgo = (d) => new Date(now - d * DAY).toISOString().slice(0, 10);
const inDays = (d, hour = 10) => daysAgo(-d, hour);

// ---------- user ----------
const list = must(await db.auth.admin.listUsers({ page: 1, perPage: 1000 }), "list users");
let user = list.users.find((u) => u.email === email);
if (!user) {
  user = must(await db.auth.admin.createUser({ email, password, email_confirm: true }), "create user").user;
} else {
  must(await db.auth.admin.updateUserById(user.id, { password, email_confirm: true }), "update user");
}
const uid = user.id;

// ---------- wipe previous demo data ----------
for (const bucket of ["cvs", "cv-snapshots", "interview-docs"]) {
  const top = must(await db.storage.from(bucket).list(uid, { limit: 1000 }), `list ${bucket}`);
  const paths = [];
  for (const entry of top) {
    if (entry.id) paths.push(`${uid}/${entry.name}`);
    else {
      const inner = must(await db.storage.from(bucket).list(`${uid}/${entry.name}`, { limit: 1000 }), "list inner");
      for (const f of inner) paths.push(`${uid}/${entry.name}/${f.name}`);
    }
  }
  if (paths.length) must(await db.storage.from(bucket).remove(paths), `remove ${bucket}`);
}
for (const table of ["notifications", "reminders", "tasks", "jobs", "contacts", "cv_versions", "companies", "audit_logs"]) {
  must(await db.from(table).delete().eq("user_id", uid), `wipe ${table}`);
}

must(await db.from("profiles").update({ full_name: "נועה לוי" }).eq("id", uid), "profile");
must(
  await db.from("user_settings").update({ locale: "he", ai_enabled: true, followup_intervals: [3, 5, 7] }).eq("user_id", uid),
  "settings",
);

// ---------- companies (fictional) ----------
const companyDefs = [
  { key: "nova", name: "נובה סייבר", industry: "סייבר", website: "https://nova-cyber.example" },
  { key: "quantra", name: "Quantra", industry: "פינטק", website: "https://quantra.example" },
  { key: "arbel", name: "ארבל פיננסים", industry: "פינטק", website: "https://arbel.example" },
  { key: "kesher", name: "קשר בריאות דיגיטלית", industry: "בריאות דיגיטלית", website: "https://kesher-health.example" },
  { key: "pixel", name: "Pixelwave", industry: "גיימינג", website: "https://pixelwave.example" },
  { key: "northlight", name: "Northlight AI", industry: "בינה מלאכותית", website: "https://northlight.example" },
  { key: "shaked", name: "שקד מערכות", industry: "תוכנה ארגונית", website: "https://shaked.example" },
  { key: "cedar", name: "Cedar Logistics", industry: "לוגיסטיקה", website: "https://cedar.example" },
  { key: "tamar", name: "תמר מדיה", industry: "מדיה", website: "https://tamar-media.example" },
];
const companies = must(
  await db
    .from("companies")
    .insert(companyDefs.map((c) => ({ name: c.name, industry: c.industry, website: c.website, user_id: uid })))
    .select("id, name"),
  "companies",
);
const cid = Object.fromEntries(companyDefs.map((c) => [c.key, companies.find((x) => x.name === c.name).id]));

// ---------- jobs ----------
// path: list of [status, daysAgo] — the status history, oldest first.
const jobDefs = [
  { c: "nova", title: "מפתח/ת Frontend בכיר/ה", source: "linkedin", category: "Frontend", location: "תל אביב", wa: "hybrid", sal: [28000, 34000], path: [["saved", 64], ["applied", 62], ["initial_contact", 58], ["phone_interview", 55], ["technical_interview", 47], ["final_interview", 38], ["offer", 30]] },
  { c: "quantra", title: "Full-Stack Developer (React/Node)", source: "referral", category: "Full-Stack", location: "רמת גן", wa: "hybrid", sal: [26000, 32000], path: [["applied", 41], ["initial_contact", 36], ["phone_interview", 33], ["technical_interview", 25], ["home_assignment", 18], ["final_interview", 6]] },
  { c: "arbel", title: "מפתח/ת React", source: "alljobs", category: "Frontend", location: "הרצליה", wa: "onsite", path: [["applied", 33], ["application_received", 32], ["initial_contact", 24], ["phone_interview", 19], ["technical_interview", 9]] },
  { c: "kesher", title: "Frontend Engineer", source: "company_website", category: "Frontend", location: "ירושלים", wa: "remote", sal: [24000, 29000], path: [["applied", 22], ["waiting_response", 21]] },
  { c: "pixel", title: "UI Developer", source: "linkedin", category: "Frontend", location: "חיפה", wa: "hybrid", path: [["applied", 52], ["initial_contact", 45], ["rejected", 38]] },
  { c: "northlight", title: "Full-Stack Engineer, AI Products", source: "linkedin", category: "Full-Stack", location: "תל אביב", wa: "hybrid", sal: [30000, 38000], path: [["applied", 12], ["initial_contact", 7], ["phone_interview", 2]] },
  { c: "shaked", title: "מפתח/ת Full-Stack (.NET/React)", source: "drushim", category: "Full-Stack", location: "פתח תקווה", wa: "onsite", path: [["applied", 9], ["waiting_response", 8]] },
  { c: "cedar", title: "Frontend Developer", source: "recruiter", category: "Frontend", location: "מודיעין", wa: "hybrid", path: [["applied", 75], ["application_received", 74], ["rejected", 61]] },
  { c: "tamar", title: "מפתח/ת Web", source: "facebook", category: "Frontend", location: "תל אביב", wa: "remote", path: [["applied", 6], ["application_received", 5]] },
  { c: "quantra", title: "QA Automation Engineer", source: "job_board", category: "QA", location: "רמת גן", wa: "hybrid", path: [["applied", 28], ["initial_contact", 23], ["withdrawn", 20]] },
  { c: "nova", title: "Data Analyst", source: "linkedin", category: "Data", location: "תל אביב", wa: "hybrid", path: [["saved", 3]] },
  { c: "northlight", title: "Product Engineer", source: "company_website", category: "Full-Stack", location: "תל אביב", wa: "hybrid", path: [["saved", 1]] },
  { c: "kesher", title: "React Native Developer", source: "referral", category: "Mobile", location: "ירושלים", wa: "remote", path: [["applied", 47], ["waiting_response", 46], ["closed", 15]] },
  { c: "arbel", title: "מפתח/ת Node.js", source: "linkedin", category: "Backend", location: "הרצליה", wa: "hybrid", path: [["applied", 16], ["initial_contact", 11], ["waiting_decision", 4]] },
];

const descriptions = {
  Frontend: "פיתוח ממשקי משתמש מתקדמים ב-React ו-TypeScript, עבודה צמודה עם צוותי מוצר ועיצוב, והקפדה על נגישות וביצועים.",
  "Full-Stack": "פיתוח פיצ'רים מקצה לקצה — ממשק, שרת ומסד נתונים — בסביבת ענן, כולל כתיבת בדיקות ו-Code Review.",
  QA: "בניית תשתית בדיקות אוטומטיות (Playwright) ושילובן ב-CI.",
  Data: "ניתוח נתוני מוצר, בניית דשבורדים והפקת תובנות לצוותי המוצר.",
  Mobile: "פיתוח אפליקציה ב-React Native ל-iOS ול-Android.",
  Backend: "פיתוח שירותי Node.js ו-API בענן, עבודה עם PostgreSQL ו-Redis.",
};

const jobRows = jobDefs.map((j) => {
  const first = j.path[0];
  const last = j.path.at(-1);
  const appliedStep = j.path.find(([s]) => s !== "saved");
  return {
    user_id: uid,
    company_id: cid[j.c],
    title: j.title,
    description: descriptions[j.category],
    requirements: "• ניסיון של 3+ שנים\n• TypeScript\n• עבודה בצוות ויכולת למידה עצמית",
    location: j.location,
    work_arrangement: j.wa,
    salary_min: j.sal?.[0] ?? null,
    salary_max: j.sal?.[1] ?? null,
    source: j.source,
    category: j.category,
    url: `https://careers.example/${randomUUID().slice(0, 8)}`,
    status: last[0],
    applied_at: appliedStep ? dateAgo(appliedStep[1]) : null,
    created_at: daysAgo(first[1], 8),
    updated_at: daysAgo(last[1], 12),
    status_changed_at: daysAgo(last[1], 12),
  };
});
const jobs = must(await db.from("jobs").insert(jobRows).select("id, title, company_id"), "jobs");
const jobId = (i) => jobs.find((x) => x.title === jobDefs[i].title && x.company_id === cid[jobDefs[i].c]).id;

// Replace the trigger-written "now" history with the realistic timeline.
must(await db.from("status_history").delete().eq("user_id", uid), "wipe history");
const notes = { offer: "התקבלה הצעה בכתב 🎉", technical_interview: "ראיון טכני עם ראש הצוות", rejected: "התקבל מייל דחייה מנומס", home_assignment: "מטלה: דשבורד ב-React, 3 ימים" };
const history = jobDefs.flatMap((j, i) =>
  j.path.map(([status, d], k) => ({
    user_id: uid,
    job_id: jobId(i),
    from_status: k === 0 ? null : j.path[k - 1][0],
    to_status: status,
    note: k > 0 ? (notes[status] ?? null) : null,
    changed_at: daysAgo(d, 10 + k),
  })),
);
must(await db.from("status_history").insert(history), "history");

// ---------- contacts ----------
const contacts = must(
  await db
    .from("contacts")
    .insert([
      { user_id: uid, company_id: cid.nova, full_name: "דנה אברהם", position: "מגייסת טכנית", email: "dana@nova-cyber.example", phone: "050-0000001" },
      { user_id: uid, company_id: cid.quantra, full_name: "Michael Green", position: "Engineering Manager", email: "michael@quantra.example", linkedin_url: "https://www.linkedin.com/in/example" },
      { user_id: uid, company_id: cid.arbel, full_name: "יוסי מזרחי", position: "ראש צוות פיתוח", email: "yossi@arbel.example" },
      { user_id: uid, company_id: cid.northlight, full_name: "Maya Stern", position: "Talent Partner", email: "maya@northlight.example" },
    ])
    .select("id, company_id"),
  "contacts",
);
must(
  await db.from("job_contacts").insert(
    [[0, cid.nova], [1, cid.quantra], [2, cid.arbel], [5, cid.northlight]].map(([i, c]) => ({
      user_id: uid,
      job_id: jobId(i),
      contact_id: contacts.find((x) => x.company_id === c).id,
    })),
  ),
  "job_contacts",
);

// ---------- CV versions + immutable snapshots ----------
const pdf = (title) =>
  Buffer.from(`%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\n% ${title}\ntrailer<</Root 1 0 R>>\n%%EOF\n`);
const cvDefs = [
  { name: "קורות חיים — Frontend (עברית)", language: "he", category: "Frontend", tags: ["React", "TypeScript"], is_default: true, file: "CV-Frontend-HE.pdf" },
  { name: "CV — Full-Stack (English)", language: "en", category: "Full-Stack", tags: ["Node.js", "React", "PostgreSQL"], is_default: false, file: "CV-FullStack-EN.pdf" },
  { name: "קורות חיים — כללי", language: "he", category: null, tags: [], is_default: false, file: "CV-General-HE.pdf" },
];
const cvRows = [];
for (const [i, c] of cvDefs.entries()) {
  const bytes = pdf(c.name);
  const id = randomUUID();
  const path = `${uid}/${id}.pdf`;
  must(await db.storage.from("cvs").upload(path, bytes, { contentType: "application/pdf" }), "upload cv");
  cvRows.push({
    id, user_id: uid, name: c.name, language: c.language, category: c.category, tags: c.tags, is_default: c.is_default,
    description: i === 0 ? "גרסה ממוקדת לתפקידי Frontend" : null,
    storage_path: path, file_name: c.file, mime_type: "application/pdf", size_bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"), created_at: daysAgo(80 - i * 20),
  });
}
must(await db.from("cv_versions").insert(cvRows), "cv_versions");
for (const [jobIndex, cvIndex] of [[0, 0], [1, 1], [2, 0], [5, 1], [3, 0]]) {
  const cv = cvRows[cvIndex];
  const id = randomUUID();
  const path = `${uid}/${jobId(jobIndex)}/${id}.pdf`;
  const bytes = pdf(cv.name);
  must(await db.storage.from("cv-snapshots").upload(path, bytes, { contentType: "application/pdf" }), "upload snapshot");
  must(
    await db.from("job_cv_snapshots").insert({
      id, user_id: uid, job_id: jobId(jobIndex), cv_version_id: cv.id, version_name: cv.name, language: cv.language,
      storage_path: path, file_name: cv.file_name, mime_type: "application/pdf", size_bytes: bytes.length, sha256: cv.sha256,
      created_at: daysAgo(jobDefs[jobIndex].path.find(([s]) => s !== "saved")[1]),
    }),
    "snapshot",
  );
}

// ---------- interviews ----------
const interviews = must(
  await db
    .from("interviews")
    .insert([
      { user_id: uid, job_id: jobId(1), interview_type: "onsite", stage: "ראיון סופי", scheduled_at: inDays(2, 11), duration_minutes: 90, interviewer_name: "Michael Green", interviewer_position: "Engineering Manager", location: "רמת גן, קומה 12", preparation_notes: "לחזור על פרויקט הדשבורד ועל עקרונות System Design." },
      { user_id: uid, job_id: jobId(5), interview_type: "video", stage: "שיחת היכרות", scheduled_at: inDays(4, 15), duration_minutes: 45, interviewer_name: "Maya Stern", interviewer_position: "Talent Partner", meeting_url: "https://meet.example/abc-defg" },
      { user_id: uid, job_id: jobId(2), interview_type: "technical", stage: "ראיון מקצועי", scheduled_at: daysAgo(9, 14), duration_minutes: 60, interviewer_name: "יוסי מזרחי", interviewer_position: "ראש צוות פיתוח", feedback: "שיחה טובה, שאלות על React ו-State Management.", improvement_points: "לתרגל שאלות על ביצועים ו-memoization.", next_steps: "ממתינה לתשובה עד סוף השבוע." },
      { user_id: uid, job_id: jobId(0), interview_type: "technical", stage: "ראיון טכני", scheduled_at: daysAgo(47, 10), duration_minutes: 75, interviewer_name: "דנה אברהם", feedback: "עבר מצוין." },
    ])
    .select("id, job_id"),
  "interviews",
);
const past = interviews.find((x) => x.job_id === jobId(2));
must(
  await db.from("interview_questions").insert([
    { user_id: uid, interview_id: past.id, position: 0, question: "איך היית משפרת ביצועים של רשימה עם אלפי פריטים?", answer: "וירטואליזציה, memoization ופיצול רינדור." },
    { user_id: uid, interview_id: past.id, position: 1, question: "ספרי על באג מאתגר שפתרת", answer: "דליפת זיכרון ב-useEffect — ניקוי listeners." },
  ]),
  "questions",
);

// ---------- follow-ups & tasks ----------
must(
  await db.from("reminders").insert([
    { user_id: uid, job_id: jobId(3), type: "follow_up", title: "מעקב אחרי Frontend Engineer ב-קשר בריאות דיגיטלית", message: "7 ימים אחרי ההגשה", due_at: daysAgo(1, 9), offset_days: 7 },
    { user_id: uid, job_id: jobId(6), type: "follow_up", title: "מעקב אחרי מפתח/ת Full-Stack ב-שקד מערכות", message: "5 ימים אחרי ההגשה", due_at: inDays(0, 18), offset_days: 5 },
    { user_id: uid, job_id: jobId(8), type: "follow_up", title: "מעקב אחרי מפתח/ת Web ב-תמר מדיה", message: "3 ימים אחרי ההגשה", due_at: inDays(1, 9), offset_days: 3 },
    { user_id: uid, job_id: jobId(13), type: "custom", title: "לשלוח המלצות ממנהלת קודמת", due_at: inDays(2, 9) },
  ]),
  "reminders",
);
must(
  await db.from("tasks").insert([
    { user_id: uid, job_id: jobId(1), title: "להכין מצגת על פרויקט הגמר", due_at: inDays(1, 20) },
    { user_id: uid, job_id: null, title: "לעדכן את פרופיל ה-LinkedIn", due_at: daysAgo(2, 20) },
    { user_id: uid, job_id: jobId(0), title: "לבקש פירוט תנאים בכתב", completed_at: daysAgo(28) },
  ]),
  "tasks",
);

console.log(`Demo account ready: ${email} (${jobs.length} jobs, ${companies.length} companies, ${interviews.length} interviews)`);
