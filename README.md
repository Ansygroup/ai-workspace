# AI Workspace

A focused, code-aware AI chat product. Users get 5 free prompts/day; paid plans unlock unlimited. Built on Next.js 14 + Supabase + Stripe.

![CI](https://github.com/ansygroup/ai-workspace/workflows/CI/badge.svg)
![License](https://img.shields.io/badge/license-Private-red)
![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-blue)
![Tests](https://img.shields.io/badge/tests-39_passing-brightgreen)
![Integration checks](https://img.shields.io/badge/integration-19_passing-brightgreen)

## Features

- 🔐 **Auth** — email/password + Google OAuth (Supabase)
- 💬 **Streaming chat** — any OpenAI-compatible provider (OpenAI, OpenRouter, Groq, …)
- 📁 **Workspaces & projects** — every chat is saved, searchable, never lost
- 💳 **Subscriptions** — Pro $19/mo, Team $49/mo via Stripe Checkout
- 🛡️ **RLS** — Postgres row-level security isolates every user's data
- 📊 **Admin dashboard** — `/admin` for any email in `ADMIN_EMAILS`
- ⏰ **Daily cron** — prunes old usage events (Vercel Cron)

## Stack

- **Next.js 14** (App Router, TypeScript)
- **Tailwind CSS** + lucide-react icons
- **Supabase** (Auth + Postgres + RLS)
- **Stripe** (Checkout + Customer Portal + Webhooks)
- **Vercel** (hosting + cron)

## Quick start

```bash
pnpm install
cp .env.example .env.local      # fill in keys (see below)
pnpm db:push                    # apply SQL migrations to Supabase
pnpm dev                        # http://localhost:3000
```

### Required env vars

| Key                                             | Where to get it                                       |
| ----------------------------------------------- | ----------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                      | Supabase project settings → API                       |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY`                 | same                                                  |
| `SUPABASE_SERVICE_ROLE_KEY`                     | same (server-only, never expose)                      |
| `STRIPE_SECRET_KEY`                             | Stripe dashboard → API keys (test mode)               |
| `STRIPE_PUBLISHABLE_KEY`                        | same                                                  |
| `STRIPE_WEBHOOK_SECRET`                         | `stripe listen` prints it; or set in Stripe dashboard |
| `STRIPE_PRICE_PRO_MONTHLY`                      | Create Pro $19/mo product → copy price ID             |
| `STRIPE_PRICE_TEAM_MONTHLY`                     | Create Team $49/mo product → copy price ID            |
| `OPENAI_API_KEY` (or any OpenAI-compatible key) | optional — chat shows a friendly message if missing   |
| `ADMIN_EMAILS`                                  | your email, comma-separated, for `/admin`             |

See `DEPLOY.md` for the production deploy walkthrough.

## Architecture

```
src/
├── app/
│   ├── (marketing)         # /, /pricing — public
│   ├── login, signup       # auth flows
│   ├── auth/callback       # OAuth/magic-link return URL
│   ├── app/                # authed dashboard (middleware-gated)
│   │   ├── page.tsx        # dashboard home
│   │   ├── workspace/[id]  # projects inside a workspace
│   │   ├── project/[id]    # chat client (streaming)
│   │   └── settings        # plan & billing
│   ├── admin/              # ADMIN_EMAILS only
│   └── api/                # server routes
│       ├── auth/logout
│       ├── workspaces, projects (CRUD)
│       ├── chat            # streaming, tier-gated
│       ├── stripe/{checkout,portal,webhook}
│       └── cron/daily-reset
├── components/             # ui/* (Button, Card, Input, Badge) + marketing/dashboard
├── lib/
│   ├── env.ts              # Zod-validated env + tier helpers
│   ├── supabase/{client,server}.ts
│   ├── stripe/client.ts
│   ├── usage.ts            # daily limit + tier check
│   └── ai/client.ts        # streaming OpenAI-compatible proxy
└── middleware.ts           # auth gate
supabase/migrations/        # idempotent SQL
scripts/                    # db-push, db-status, stripe-fixtures
```

## How tier gating works

- `usage_events` is an append-only log of every prompt attempt.
- `getUserTierAndCount(userId)` reads the most recent `subscriptions` row → tier.
- For free users, the count of `usage_events` in the current UTC day must be < `FREE_TIER_DAILY_PROMPTS` (default 5).
- Paid users have no limit. The daily cron prunes >90-day-old events to bound storage.

## Testing payments locally

```bash
# In one terminal:
pnpm stripe:listen
# In another:
pnpm dev
# Use card 4242 4242 4242 4242, any future expiry, any CVC.
```

## License

Private — your project. Don't ship without your own LICENSE.

## Status

- **Build:** clean (0 TypeScript errors, 23 routes, 87 kB JS)
- **Tests:** 39 unit + 8 Stripe + 11 Supabase = 58 offline checks
- **CI:** runs on every push (`.github/workflows/ci.yml`)
- **Commits:** see `git log`
- **Awaiting:** real Supabase/Stripe/OpenAI keys (see `SETUP-SUPABASE.md` + `SETUP-STRIPE.md`)
