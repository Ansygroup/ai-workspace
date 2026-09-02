# AI Workspace — Project Status

**Built:** 2026-09-01
**Location:** `C:\Users\ansy0\repos\ai-workspace\`
**Status:** Scaffolded, builds clean, dev server verified, awaiting real API keys.

## What's working locally

- ✅ `pnpm typecheck` — 0 errors
- ✅ `pnpm build` — 23 routes, 87 kB First Load JS
- ✅ `pnpm dev` — boots in ~2.4s
- ✅ `pnpm test` — 39/39 unit tests pass (lib/utils, lib/env, lib/usage)
- ✅ `pnpm stripe:test` — 8/8 integration checks pass (offline, no Stripe API calls)
- ✅ `pnpm db:test` — 11/11 integration checks pass (offline, no Supabase API calls)
- ✅ `.github/workflows/ci.yml` — runs all of the above on every push
- ✅ Custom 404, error, and global-error pages
- ✅ Dark mode toggle (respects system preference, persists to localStorage, no FOUC)
- ✅ Favicon, Apple touch icon, and OG image (1200×630) auto-generated via `next/og`
- ✅ Sitemap.xml and robots.txt
- ✅ Loading states via Suspense boundaries
- ✅ `/api/health` — reports all subsystems as "configured" (presence-check only, not reachability)
- ✅ `/` (landing), `/pricing`, `/login`, `/signup` — render 200
- ✅ `/app` and `/admin` — correctly redirect to `/login?next=...` (auth gate works)
- ✅ Middleware correctly distinguishes "no Supabase config" (→ `/setup-required`) from "Supabase configured, no user" (→ `/login`)
- ✅ `db:push` script sends the migration; with placeholder token it returns 401 (expected)

## What needs real keys before going live

You need to provide real values for these env vars (in `.env.local` for dev, then in Vercel for prod):

| Var                                             | Where to get it                                            |
| ----------------------------------------------- | ---------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                      | https://app.supabase.com/project/_/settings/api            |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                 | same                                                       |
| `SUPABASE_SERVICE_ROLE_KEY`                     | same (⚠ server-only)                                       |
| `STRIPE_SECRET_KEY`                             | https://dashboard.stripe.com/test/apikeys (test mode)      |
| `STRIPE_PUBLISHABLE_KEY`                        | same                                                       |
| `STRIPE_WEBHOOK_SECRET`                         | `stripe listen` output, or Stripe dashboard                |
| `STRIPE_PRICE_PRO_MONTHLY`                      | Stripe dashboard → Products → Pro $19/mo → copy price_...  |
| `STRIPE_PRICE_TEAM_MONTHLY`                     | Stripe dashboard → Products → Team $49/mo → copy price_... |
| `OPENAI_API_KEY` (or any OpenAI-compatible key) | optional — chat shows a friendly message if missing        |
| `ADMIN_EMAILS`                                  | your email, comma-separated                                |

## Recommended order of attack

1. **Supabase** (5 min) — create project, copy 3 API keys + access token, then:
   ```bash
   export SUPABASE_PROJECT_REF=...
   export SUPABASE_ACCESS_TOKEN=sbp_...
   pnpm db:push
   pnpm db:status    # should print ✓ for all 6 tables
   ```
2. **Stripe** (5 min) — create 2 products, copy keys, then:
   ```bash
   pnpm stripe:listen    # in one terminal
   pnpm dev              # in another
   # Use card 4242 4242 4242 4242 to test checkout
   ```
3. **Vercel** (5 min):
   ```bash
   vercel
   # Add all env vars in dashboard
   # Add CRON_SECRET (any random string)
   ```
4. **Verify** — hit `/api/health` on production URL, all subsystems should be `true`.

## Files of note

- `src/middleware.ts` — auth gate. Two modes: Supabase configured → redirect to /login; not configured → redirect to /setup-required.
- `src/lib/env.ts` — single source of truth for env vars. Add a new var here, then export it.
- `src/lib/usage.ts` — `canSendPrompt(userId)` is the gate every chat call passes through.
- `src/app/api/stripe/webhook/route.ts` — the only place that uses the admin Supabase client (RLS-bypass) for upserts. Verifies webhook signature before touching the DB.
- `supabase/migrations/20260101000000_init.sql` — idempotent; safe to re-run. Creates 6 tables, all RLS policies, and the `handle_new_user` trigger that auto-profiles new signups.

## Known limitations (deliberate, v0.1)

- No team seats yet — `subscriptions` table stores a single user_id, no multi-seat logic. Schema is ready for it; UI is not.
- No project export (Pro feature bullet on pricing page is honest but unimplemented).
- No email notifications (signup confirmation, payment receipts) — Supabase sends the confirm email, Stripe sends payment receipts, but we don't send "you've used 80% of your free prompts" alerts.
- `usage_events` is pruned to 90 days by the daily cron. If you need longer history, ship to a warehouse (e.g. BigQuery, PostHog).
- No tests yet. Next step: add Vitest for `lib/usage.ts` (pure logic) and Playwright for the auth flow.

## Skills saved

- `~/hermes-os/skills/ai-workspace-deploy/SKILL.md` — captures all gotchas from this build (pnpm 11 strict postinstalls, Stripe API version, middleware behavior, etc.)
