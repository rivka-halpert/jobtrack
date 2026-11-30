#!/usr/bin/env node
// Restores a backup made by `npm run backup` into a Supabase project that already has the schema
// (run `npx supabase db push --remote` on a fresh project first).
// Usage: npm run restore -- backups/<folder> --yes            (target: RESTORE_SUPABASE_URL / RESTORE_SUPABASE_SERVICE_ROLE_KEY)
//        npm run restore -- backups/<folder> --yes --to-local  (target: the local stack, for testing)
// Users are recreated with their original IDs and must set a new password via "Forgot password".
import { createClient } from "@supabase/supabase-js";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative } from "node:path";

const TABLE_ORDER = [
  "companies", "contacts", "cv_versions", "jobs", "job_contacts", "job_cv_snapshots", "status_history",
  "interviews", "interview_questions", "interview_documents", "tasks", "reminders", "notifications", "audit_logs",
];
const MIME = { ".pdf": "application/pdf", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", ".png": "image/png", ".jpg": "image/jpeg", ".txt": "text/plain" };

const args = process.argv.slice(2);
const dir = args.find((a) => !a.startsWith("--"));
const toLocal = args.includes("--to-local");
if (!dir || !existsSync(join(dir ?? "", "manifest.json"))) {
  console.error("Usage: npm run restore -- backups/<folder> --yes [--to-local]");
  process.exit(1);
}
if (!args.includes("--yes")) {
  console.error("Restoring writes users, data and files into the target project. Re-run with --yes to confirm.");
  process.exit(1);
}
const url = toLocal ? process.env.NEXT_PUBLIC_SUPABASE_URL : process.env.RESTORE_SUPABASE_URL;
const key = toLocal ? process.env.SUPABASE_SERVICE_ROLE_KEY : process.env.RESTORE_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing RESTORE_SUPABASE_URL / RESTORE_SUPABASE_SERVICE_ROLE_KEY in .env.local (or use --to-local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
const read = (f) => JSON.parse(readFileSync(join(dir, f), "utf8"));
const must = (r, what) => {
  if (r.error) throw new Error(`${what}: ${r.error.message}`);
  return r.data;
};

// Safety: never overwrite existing accounts.
const users = read("users.json");
const existing = new Set();
for (let page = 1; ; page++) {
  const d = must(await db.auth.admin.listUsers({ page, perPage: 1000 }), "list target users");
  d.users.forEach((u) => { existing.add(u.id); existing.add(u.email); });
  if (d.users.length < 1000) break;
}
const clash = users.filter((u) => existing.has(u.id) || existing.has(u.email));
if (clash.length) {
  console.error(`Target already has ${clash.length} of these accounts (${clash.map((u) => u.email).join(", ")}). Restore only into a project without them.`);
  process.exit(1);
}

console.log(`Restoring ${users.length} users into ${new URL(url).host}…`);
for (const u of users) {
  must(
    await db.auth.admin.createUser({ id: u.id, email: u.email, email_confirm: Boolean(u.email_confirmed_at), user_metadata: u.user_metadata }),
    `user ${u.email}`,
  );
}
const ids = users.map((u) => u.id);

// profiles / user_settings rows were created by the signup trigger — overwrite them with the backed-up values.
for (const table of ["profiles", "user_settings"]) {
  const rows = read(`data/${table}.json`).filter((r) => ids.includes(r.id ?? r.user_id));
  if (rows.length) must(await db.from(table).upsert(rows), table);
  console.log(`• ${table}: ${rows.length}`);
}

const ownRows = (table) => read(`data/${table}.json`).filter((r) => ids.includes(r.user_id));
for (const table of TABLE_ORDER) {
  const rows = ownRows(table);
  if (table === "status_history") {
    // inserting jobs wrote "now" history rows via the trigger: replace them with the real history
    const jobIds = ownRows("jobs").map((j) => j.id);
    for (let i = 0; i < jobIds.length; i += 200) must(await db.from("status_history").delete().in("job_id", jobIds.slice(i, i + 200)), "clear trigger history");
  }
  for (let i = 0; i < rows.length; i += 500) must(await db.from(table).insert(rows.slice(i, i + 500)), table);
  console.log(`• ${table}: ${rows.length}`);
}

function walk(root) {
  if (!existsSync(root)) return [];
  return readdirSync(root).flatMap((n) => {
    const p = join(root, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
for (const bucket of ["cvs", "cv-snapshots", "interview-docs"]) {
  const root = join(dir, "storage", bucket);
  const files = walk(root).filter((f) => ids.includes(relative(root, f).split(/[\\/]/)[0]));
  for (const f of files) {
    const path = relative(root, f).split("\\").join("/");
    must(
      await db.storage.from(bucket).upload(path, readFileSync(f), { contentType: MIME[extname(f).toLowerCase()] ?? "application/octet-stream", upsert: false }),
      `upload ${bucket}/${path}`,
    );
  }
  console.log(`• files ${bucket}: ${files.length}`);
}
console.log("\nRestore complete. Users must set a new password via “שכחת סיסמה?” on the login page.");
