#!/usr/bin/env node
// Creates (or updates the password of) the JobTrack owner account.
// Sign-ups are disabled in Supabase, so this is the only way to create a user.
//
// Usage:
//   npm run user:create -- you@example.com "a-strong-password1"
//   npm run e2e:setup              (reads E2E_EMAIL / E2E_PASSWORD from .env.local)
//
// Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.
import { createClient } from "@supabase/supabase-js";

const args = process.argv.slice(2);
let email;
let password;
if (args[0] === "--from-env") {
  email = process.env[args[1]];
  password = process.env[args[2]];
} else {
  [email, password] = args;
}

if (!email || !password) {
  console.error("Usage: npm run user:create -- <email> <password>");
  process.exit(1);
}
if (password.length < 10 || !/[a-zA-Z]/.test(password) || !/\d/.test(password)) {
  console.error("Password must be at least 10 characters and contain letters and digits.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

const { data: list, error: listError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
if (listError) {
  console.error("Could not list users:", listError.message);
  process.exit(1);
}
const existing = list.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());

if (existing) {
  const { error } = await admin.auth.admin.updateUserById(existing.id, { password, email_confirm: true });
  if (error) {
    console.error("Could not update user:", error.message);
    process.exit(1);
  }
  console.log(`Updated password for existing user ${email}`);
} else {
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    console.error("Could not create user:", error.message);
    process.exit(1);
  }
  console.log(`Created user ${email}`);
}
