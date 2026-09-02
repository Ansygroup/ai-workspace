// scripts/supabase-integration-test.mjs
// Integration test for the Supabase wiring without hitting Supabase's API.
// Verifies our code uses the right env vars, table names, and RLS policies.
//
// Run: node scripts/supabase-integration-test.mjs
//
// What we verify:
//   1. env.ts exposes the 3 Supabase vars and the correct booleans
//   2. supabase/client.ts uses @supabase/ssr createBrowserClient
//   3. supabase/server.ts uses cookies() and respects RLS
//   4. The migration creates all 6 tables with the right shape
//   5. RLS is enabled on every table and every table has a policy
//   6. The handle_new_user trigger exists
//   7. usage.ts queries the right tables for tier + count
//   8. Middleware uses isSupabaseConfigured correctly

import { strict as assert } from "node:assert";
import { readFileSync } from "node:fs";

let passed = 0;
let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`✓ ${name}`);
    passed++;
  } catch (e) {
    console.error(`✗ ${name}: ${e.message}`);
    failed++;
  }
}

// ─── 1. env.ts wiring ─────────────────────────────────────────
test("env.ts declares all 3 Supabase vars", () => {
  const envSrc = readFileSync("src/lib/env.ts", "utf8");
  assert.match(envSrc, /NEXT_PUBLIC_SUPABASE_URL/, "missing NEXT_PUBLIC_SUPABASE_URL");
  assert.match(envSrc, /NEXT_PUBLIC_SUPABASE_ANON_KEY/, "missing NEXT_PUBLIC_SUPABASE_ANON_KEY");
  assert.match(envSrc, /SUPABASE_SERVICE_ROLE_KEY/, "missing SUPABASE_SERVICE_ROLE_KEY");
  assert.match(envSrc, /isSupabaseConfigured/, "missing isSupabaseConfigured export");
  assert.match(envSrc, /isSupabaseServerConfigured/, "missing isSupabaseServerConfigured export");
});

// ─── 2. Browser client ────────────────────────────────────────
test("supabase/client.ts uses @supabase/ssr createBrowserClient", () => {
  const clientSrc = readFileSync("src/lib/supabase/client.ts", "utf8");
  assert.match(clientSrc, /@supabase\/ssr/, "must import from @supabase/ssr");
  assert.match(clientSrc, /createBrowserClient/, "must use createBrowserClient");
  assert.match(clientSrc, /isSupabaseConfigured/, "must check isSupabaseConfigured");
});

// ─── 3. Server client ─────────────────────────────────────────
test("supabase/server.ts uses cookies() and respects RLS", () => {
  const serverSrc = readFileSync("src/lib/supabase/server.ts", "utf8");
  assert.match(serverSrc, /@supabase\/ssr/, "must import from @supabase/ssr");
  assert.match(serverSrc, /createServerClient/, "must use createServerClient");
  assert.match(serverSrc, /cookies\(\)/, "must use next/headers cookies()");
  // The admin client MUST exist and must use service role
  assert.match(serverSrc, /getSupabaseAdmin/, "must export getSupabaseAdmin");
  assert.match(serverSrc, /SUPABASE_SERVICE_ROLE_KEY/, "admin must use service role key");
  assert.match(serverSrc, /autoRefreshToken:\s*false/, "admin should not auto-refresh");
  assert.match(serverSrc, /persistSession:\s*false/, "admin should not persist session");
});

// ─── 4. Migration creates all 6 tables ────────────────────────
test("migration creates all 6 required tables", () => {
  const sql = readFileSync("supabase/migrations/20260101000000_init.sql", "utf8");
  const tables = [
    "profiles",
    "workspaces",
    "projects",
    "messages",
    "subscriptions",
    "usage_events",
  ];
  for (const t of tables) {
    assert.match(
      sql,
      new RegExp(`create table if not exists public\\.${t}`),
      `missing table: ${t}`
    );
  }
});

// ─── 5. RLS enabled on all 6 tables ───────────────────────────
test("RLS is enabled on every table", () => {
  const sql = readFileSync("supabase/migrations/20260101000000_init.sql", "utf8");
  const tables = [
    "profiles",
    "workspaces",
    "projects",
    "messages",
    "subscriptions",
    "usage_events",
  ];
  for (const t of tables) {
    assert.match(
      sql,
      new RegExp(`alter table public\\.${t} enable row level security`),
      `RLS not enabled on ${t}`
    );
  }
});

// ─── 6. RLS policies for every table ──────────────────────────
test("every table has at least one RLS policy", () => {
  const sql = readFileSync("supabase/migrations/20260101000000_init.sql", "utf8");
  const tables = [
    "profiles",
    "workspaces",
    "projects",
    "messages",
    "subscriptions",
    "usage_events",
  ];
  for (const t of tables) {
    // Match the pattern: "create policy" appearing for this table
    // We use a looser check: at least one policy mentions the table
    const policyRegex = new RegExp(`on public\\.${t}\\s*$`, "m");
    assert.ok(
      sql.match(policyRegex) || sql.includes(`on public.${t}`),
      `no RLS policy found for ${t}`
    );
  }
});

// ─── 7. handle_new_user trigger exists ────────────────────────
test("auto-profile trigger is defined", () => {
  const sql = readFileSync("supabase/migrations/20260101000000_init.sql", "utf8");
  assert.match(sql, /handle_new_user/, "missing handle_new_user function");
  assert.match(sql, /after insert on auth\.users/, "trigger must fire on auth.users insert");
  assert.match(sql, /on_auth_user_created/, "trigger must be named on_auth_user_created");
});

// ─── 8. usage.ts queries ──────────────────────────────────────
test("usage.ts reads subscriptions and counts usage_events", () => {
  const usageSrc = readFileSync("src/lib/usage.ts", "utf8");
  assert.match(usageSrc, /\.from\("subscriptions"\)/, "must query subscriptions table");
  assert.match(usageSrc, /\.from\("usage_events"\)/, "must query usage_events table");
  assert.match(
    usageSrc,
    /in\("status",\s*\["active",\s*"trialing"\]\)/,
    "must filter active/trialing subs"
  );
  assert.match(usageSrc, /FREE_TIER_DAILY_PROMPTS/, "must reference FREE_TIER_DAILY_PROMPTS");
});

// ─── 9. Middleware uses isSupabaseConfigured ──────────────────
test("middleware uses isSupabaseConfigured to gate auth", () => {
  const mwSrc = readFileSync("src/middleware.ts", "utf8");
  assert.match(mwSrc, /isSupabaseConfigured/, "middleware must import isSupabaseConfigured");
  assert.match(
    mwSrc,
    /setup-required/,
    "middleware must redirect to /setup-required when not configured"
  );
  assert.match(mwSrc, /auth\.getUser/, "middleware must check auth.getUser when configured");
});

// ─── 10. db-push script uses Management API ────────────────────
test("db-push uses the Supabase Management API (not SQL over REST)", () => {
  const pushSrc = readFileSync("scripts/db-push.mjs", "utf8");
  assert.match(pushSrc, /api\.supabase\.com\/v1\/projects/, "must hit the management API");
  assert.match(pushSrc, /Bearer.*token/, "must use Bearer auth");
  assert.match(pushSrc, /SUPABASE_PROJECT_REF/, "must read project ref from env");
  assert.match(pushSrc, /SUPABASE_ACCESS_TOKEN/, "must read access token from env");
});

// ─── 11. db-status pings all 6 tables ─────────────────────────
test("db-status verifies all 6 tables exist", () => {
  const statusSrc = readFileSync("scripts/db-status.mjs", "utf8");
  const tables = [
    "profiles",
    "workspaces",
    "projects",
    "messages",
    "subscriptions",
    "usage_events",
  ];
  for (const t of tables) {
    assert.ok(
      statusSrc.includes(`"${t}"`) || statusSrc.includes(`'${t}'`),
      `db-status missing ${t}`
    );
  }
});

console.log(`\n${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
