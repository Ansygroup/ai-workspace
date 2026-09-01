#!/usr/bin/env node
/**
 * Apply the SQL migration in supabase/migrations/ to your Supabase project
 * using the Management API. Requires:
 *   - SUPABASE_PROJECT_REF
 *   - SUPABASE_ACCESS_TOKEN  (personal access token from supabase.com/dashboard/account/tokens)
 *
 * The Mgmt API is server-side only — never call it from the browser.
 * We send the SQL as a single batch; for a fresh project this is fine.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = join(__dirname, "..", "supabase", "migrations");

const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;

if (!ref || !token) {
  console.error("\n✗ Missing env vars.");
  console.error("  Set SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN, then re-run.");
  console.error("\n  Get the ref from your Supabase project URL:");
  console.error("    https://app.supabase.com/project/<REF>/settings/api");
  console.error("  Get the access token at:");
  console.error("    https://supabase.com/dashboard/account/tokens\n");
  process.exit(1);
}

const files = readdirSync(MIGRATIONS_DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort();

if (files.length === 0) {
  console.log("No migration files found in", MIGRATIONS_DIR);
  process.exit(0);
}

console.log(`→ Found ${files.length} migration file(s):`);
for (const f of files) console.log(`   • ${f}`);

const url = `https://api.supabase.com/v1/projects/${ref}/database/query`;

for (const f of files) {
  const sql = readFileSync(join(MIGRATIONS_DIR, f), "utf8");
  console.log(`\n→ Applying ${f} (${sql.length} bytes)…`);
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(`✗ Failed: ${res.status} ${res.statusText}`);
    console.error(text);
    process.exit(1);
  }
  console.log(`✓ ${f} applied`);
}

console.log("\n✓ All migrations applied.\n");
console.log("Next: enable Email auth in Supabase dashboard → Authentication → Providers.");
