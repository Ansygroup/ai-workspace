#!/usr/bin/env node
/**
 * Quick connectivity check: pings the Supabase REST endpoint and reports
 * which tables are present. Useful after `db:push` to confirm.
 */
const ref = process.env.SUPABASE_PROJECT_REF;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!ref || !key) {
  console.error("✗ Set SUPABASE_PROJECT_REF and SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const url = `https://${ref}.supabase.co/rest/v1/`;
const tables = ["profiles", "workspaces", "projects", "messages", "subscriptions", "usage_events"];

const res = await fetch(url, {
  headers: { apikey: key, Authorization: `Bearer ${key}` },
});
if (!res.ok) {
  console.error("✗ Could not reach Supabase:", res.status, res.statusText);
  process.exit(1);
}

console.log("→ Tables on project", ref + ":");
for (const t of tables) {
  const r = await fetch(`${url}${t}?select=id&limit=1`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });
  console.log(`  ${r.ok ? "✓" : "✗"} ${t.padEnd(20)} (${r.status})`);
}
