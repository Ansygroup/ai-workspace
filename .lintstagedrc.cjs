/** @type {import('lint-staged').Config} */
module.exports = {
  // TypeScript / TSX — format only, lint on push (not pre-commit) to keep it fast.
  "**/*.{ts,tsx}": (files) => {
    const f = files.filter((p) => !p.includes("node_modules") && !p.includes(".next"));
    if (f.length === 0) return [];
    return [`prettier --write ${f.map((p) => `"${p}"`).join(" ")}`];
  },
  // SQL migrations
  "supabase/**/*.sql": () => ["node scripts/supabase-integration-test.mjs"],
  // Stripe integration check on changes
  "src/app/api/stripe/**/*.{ts,tsx}": () => ["node scripts/stripe-integration-test.mjs"],
  // JSON / Markdown
  "**/*.{json,md,yml,yaml}": (files) => {
    const f = files.filter((p) => !p.includes("node_modules") && !p.includes("pnpm-lock"));
    if (f.length === 0) return [];
    return [`prettier --write ${f.map((p) => `"${p}"`).join(" ")}`];
  },
};
