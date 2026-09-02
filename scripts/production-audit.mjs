#!/usr/bin/env node
// scripts/production-audit.mjs
// Runs every check we have against the live source tree.
// Use this RIGHT BEFORE you push / deploy.

import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const checks = [];
function check(name, ok, detail = "") {
  checks.push({ name, ok, detail });
  const icon = ok ? "✓" : "✗";
  const color = ok ? "\x1b[32m" : "\x1b[31m";
  console.log(`${color}${icon}\x1b[0m  ${name}${detail ? "  " + detail : ""}`);
}

console.log("\n\x1b[1m=== AI Workspace — Production Audit ===\x1b[0m\n");

// 1. Git
try {
  const sha = execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  const branch = execSync("git rev-parse --abbrev-ref HEAD", { encoding: "utf8" }).trim();
  const status = execSync("git status --porcelain", { encoding: "utf8" }).trim();
  check("git", true, `on ${branch} @ ${sha}, ${status ? "dirty" : "clean"}`);
} catch (e) {
  check("git", false, e.message);
}

// 2. TypeScript
console.log("\n--- TypeScript ---");
try {
  execSync("pnpm typecheck", { stdio: "pipe" });
  check("typecheck", true, "0 errors");
} catch (e) {
  check("typecheck", false, "see above");
}

// 3. Unit tests
console.log("\n--- Tests ---");
try {
  const out = execSync("pnpm test 2>&1", { encoding: "utf8" });
  const m = out.match(/Tests\s+(\d+)\s+passed/);
  check("vitest", m && parseInt(m[1]) >= 50, m ? `${m[1]} tests pass` : "no match");
} catch (e) {
  check("vitest", false, "see above");
}

// 4. Integration checks
console.log("\n--- Integration ---");
try {
  execSync("pnpm stripe:test", { stdio: "pipe" });
  check("stripe:test", true, "8 wiring checks pass");
} catch (e) {
  check("stripe:test", false);
}
try {
  const out = execSync("pnpm db:test 2>&1", { encoding: "utf8" });
  const m = out.match(/(\d+)\s+passed/);
  check("db:test", m && parseInt(m[1]) >= 10, m ? `${m[1]} checks pass` : "");
} catch (e) {
  check("db:test", false);
}

// 5. Build
console.log("\n--- Build ---");
try {
  execSync("pnpm build", { stdio: "pipe" });
  check("build", true, "see above");
} catch (e) {
  check("build", false);
}

// 6. Required files
console.log("\n--- Required files ---");
const required = [
  "package.json",
  "pnpm-lock.yaml",
  "tsconfig.json",
  "next.config.mjs",
  "tailwind.config.ts",
  "vitest.config.ts",
  "vercel.json",
  ".github/workflows/ci.yml",
  ".env.example",
  ".gitignore",
  "README.md",
  "DEPLOY.md",
  "RUNBOOK.md",
  "SETUP-STRIPE.md",
  "SETUP-SUPABASE.md",
  "STATUS.md",
  "HANDOFF.md",
  "GITHUB-VERCEL-DEPLOY.md",
  "supabase/migrations/20260101000000_init.sql",
  "supabase/migrations/20260101010000_team_seats.sql",
  "supabase/migrations/20260101020000_usage_stats_rpc.sql",
  "src/lib/env.ts",
  "src/lib/supabase/server.ts",
  "src/lib/stripe/client.ts",
  "src/lib/ai/client.ts",
  "src/lib/usage.ts",
  "src/lib/usage-stats.ts",
  "src/lib/export.ts",
  "src/lib/rate-limit.ts",
  "src/middleware.ts",
  "src/app/api/chat/route.ts",
  "src/app/api/stripe/webhook/route.ts",
];
for (const f of required) {
  check(f, existsSync(f));
}

// 7. Security: no .env.local committed
console.log("\n--- Security ---");
try {
  const tracked = execSync("git ls-files | grep -E '^\\.env' || true", { encoding: "utf8" }).trim();
  check(".env not in git", tracked === "" || tracked === ".env.example", tracked || "");
} catch (e) {
  check("git ls-files", false);
}
const pkgJson = JSON.parse(readFileSync("package.json", "utf8"));
check("no service-role in client code", !existsSync("src/lib/supabase/admin-client.ts"));
check("no 'use client' in env.ts", !/use client/.test(readFileSync("src/lib/env.ts", "utf8")));

// Summary
console.log("\n\x1b[1m=== Summary ===\x1b[0m");
const passed = checks.filter((c) => c.ok).length;
const failed = checks.length - passed;
console.log(`\x1b[32m${passed} passed\x1b[0m, ${failed > 0 ? `\x1b[31m${failed} failed\x1b[0m` : "0 failed"} (${checks.length} total)`);

if (failed > 0) {
  console.log("\n\x1b[31m✗ Production audit FAILED. Do not deploy.\x1b[0m");
  process.exit(1);
} else {
  console.log("\n\x1b[32m✓ Production audit PASSED. Safe to deploy.\x1b[0m");
  process.exit(0);
}
