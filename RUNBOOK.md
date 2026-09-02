# Production Runbook — AI Workspace

Operations guide for the deployed app. Read this BEFORE you ship.

## Pre-deploy checklist

### Code quality

- [x] `pnpm typecheck` passes (0 errors)
- [x] `pnpm test` passes (61 unit tests)
- [x] `pnpm stripe:test` passes (8 wiring checks, offline)
- [x] `pnpm db:test` passes (11 wiring checks, offline)
- [x] `pnpm build` produces 28 routes, ~87 kB First Load JS
- [x] Pre-commit hooks active (prettier, integration tests, commitlint)
- [x] CI workflow `.github/workflows/ci.yml` runs all of the above on push

### Security

- [x] CSP header (`Content-Security-Policy`) — restricts scripts, frames, connections
- [x] HSTS (`Strict-Transport-Security`) — 1 year, includeSubDomains, preload-ready
- [x] `X-Frame-Options: DENY` — clickjacking protection
- [x] `X-Content-Type-Options: nosniff`
- [x] `Referrer-Policy: strict-origin-when-cross-origin`
- [x] `Permissions-Policy` — camera/mic/geolocation disabled
- [x] Row Level Security on every Supabase table
- [x] Service role key server-only (never sent to client)
- [x] Stripe webhook verifies signature before any DB write
- [x] Per-IP rate limit on `/api/chat` (30 req/min)
- [x] All API routes check authentication before action

### Reliability

- [x] Error boundaries: `app/error.tsx`, `app/global-error.tsx`
- [x] Custom 404 page (`app/not-found.tsx`)
- [x] Loading states via Suspense (`app/loading.tsx`)
- [x] Vercel cron: `/api/cron/daily-reset` prunes >90-day usage events
- [x] Health endpoint at `/api/health` reports subsystem status

### Observability

- [x] Structured error logging via `console.error` (replace with Sentry/Logflare in production)
- [x] `X-Prompts-Remaining` header on chat responses
- [x] Admin usage chart at `/admin`
- [x] Stripe events visible at https://dashboard.stripe.com/events

## Deploy steps

### 1. Repository

```bash
gh repo create ansygroup/ai-workspace --private --source=. --remote=origin
git push -u origin main
```

### 2. Vercel

1. https://vercel.com/new → Import `ansygroup/ai-workspace`
2. Vercel auto-detects Next.js. Verify:
   - Build Command: `next build` (from `vercel.json`)
   - Install Command: `pnpm install --ignore-scripts` (from `vercel.json`)
3. Add environment variables (Production scope):
   ```
   NEXT_PUBLIC_SUPABASE_URL
   NEXT_PUBLIC_SUPABASE_ANON_KEY
   SUPABASE_SERVICE_ROLE_KEY
   STRIPE_SECRET_KEY
   STRIPE_PUBLISHABLE_KEY
   STRIPE_WEBHOOK_SECRET
   STRIPE_PRICE_PRO_MONTHLY
   STRIPE_PRICE_TEAM_MONTHLY
   OPENAI_API_KEY
   ADMIN_EMAILS
   CRON_SECRET
   ```
4. Deploy. Watch build logs.

### 3. Supabase

```bash
export SUPABASE_PROJECT_REF=xxxxxxxx
export SUPABASE_ACCESS_TOKEN=sbp_...
pnpm db:push          # applies 3 migrations
pnpm db:status        # confirms 8 tables
```

### 4. Stripe

1. Update webhook endpoint URL to `https://<your-app>.vercel.app/api/stripe/webhook`
2. Verify events arrive: https://dashboard.stripe.com/events

### 5. Verify deployment

```bash
# Health check (should return ok:true, all subsystems:true)
curl https://<your-app>.vercel.app/api/health

# Test signup (creates a free user)
open https://<your-app>.vercel.app/signup

# Test admin (only ADMIN_EMAILS)
open https://<your-app>.vercel.app/admin

# Test a paid checkout (use 4242 4242 4242 4242 in test mode)
open https://<your-app>.vercel.app/pricing
```

## Post-deploy monitoring

### Daily

- Check `/admin` for new signups, active subscriptions
- Check Stripe dashboard for failed payments
- Check Vercel logs for any 500 errors

### Weekly

- Run a backfill of usage stats
- Review top users by prompt volume
- Check storage growth in Supabase

### Monthly

- Prune old `usage_events` (cron does this at 90 days, but verify)
- Review Stripe revenue vs. cost (compute, Supabase, Vercel)
- Check Vercel bandwidth usage (free tier: 100 GB/month)

## Incident response

### "AI not configured" in chat

- Check `OPENAI_API_KEY` in Vercel env
- Verify the key works: `curl https://api.openai.com/v1/models -H "Authorization: Bearer $OPENAI_API_KEY"`
- Roll back the env var change if it broke something

### "Webhook signature invalid" from Stripe

- Re-copy the webhook secret from Stripe dashboard
- Update `STRIPE_WEBHOOK_SECRET` in Vercel
- Trigger a test event: Stripe dashboard → Webhooks → Send test event

### "Auth not configured" on /app

- Check `SUPABASE_SERVICE_ROLE_KEY` and the two `NEXT_PUBLIC_*` Supabase vars
- Verify the Supabase project isn't paused (free tier pauses after 1 week of inactivity)

### Rate-limited 429

- Either legitimate traffic spike (scale up) or someone hammering `/api/chat`
- Check Vercel logs for the source IP
- The limit is 30/min per IP; raise it in `lib/rate-limit.ts` if needed

### Database connection errors

- Supabase free tier pauses; resume from the dashboard
- Check connection pooler: Supabase Settings → Database → Connection pooling → use the pooler URL (`?pgbouncer=true`)

## Scaling

When you outgrow Vercel free tier:

- Move rate limiting to Upstash Redis (replace `Map` in `lib/rate-limit.ts` with Redis INCR)
- Move Supabase to a paid plan (or self-host on Fly.io / Render)
- Move cron jobs to a dedicated worker (Inngest, Trigger.dev, or Vercel Cron stays)
- Add a CDN (Cloudflare) in front of Vercel for static assets
- Add error tracking (Sentry) — replace `console.error` in `app/error.tsx` and `app/api/stripe/webhook/route.ts`

## Cost expectations (1000 free users, 5% Pro conversion)

- **Vercel**: Free (100 GB bandwidth, hobby plan)
- **Supabase**: Free (500 MB DB, plenty for messages)
- **Stripe**: 2.9% + 30¢ per transaction (~$5-10/month for 50 Pro users)
- **OpenAI**: Depends on usage; ~$0.01-0.10 per prompt with `gpt-4o-mini`
  - 1000 free users × 5 prompts/day × 30 days = 150,000 free prompts/month
  - 50 Pro users × 100 prompts/day × 30 days = 150,000 paid prompts/month
  - Total: ~300,000 prompts/month → roughly $3,000/month on gpt-4o-mini
- **Total burn at 1000 free + 50 Pro**: ~$3,000/month, revenue: 50 × $19 = $950/month
- **Path to profitability**: optimize to gpt-3.5-turbo or self-hosted model, or raise Pro price

## Backup strategy

- **Supabase**: Free tier has 7-day point-in-time recovery. Enable on paid plan.
- **Stripe**: Subscriptions are recreated via webhooks; daily reconciliation script recommended.
- **Code**: Git is the source of truth. This repo has 7+ commits, all on main.

## When to escalate

- Open an issue in the repo for non-urgent bugs
- For prod outages: check Vercel status (status.vercel.com) and Supabase status (status.supabase.com) first
- For Stripe webhook failures: check Stripe status (status.stripe.com) and the Stripe dashboard logs
