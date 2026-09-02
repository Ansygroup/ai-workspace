# Deploy to Vercel

This guide gets you from a fresh clone to a live product in ~15 minutes.

## 0. One-click deploy (fastest)

If you have all your API keys ready, you can deploy with one click:

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/YOUR-USERNAME/ai-workspace&env=NEXT_PUBLIC_SUPABASE_URL,NEXT_PUBLIC_SUPABASE_ANON_KEY,SUPABASE_SERVICE_ROLE_KEY,STRIPE_SECRET_KEY,STRIPE_PUBLISHABLE_KEY,STRIPE_WEBHOOK_SECRET,STRIPE_PRICE_PRO_MONTHLY,STRIPE_PRICE_TEAM_MONTHLY,OPENAI_API_KEY,ADMIN_EMAILS,CRON_SECRET&envDescription=API%20keys%20required%20to%20run%20AI%20Workspace&envLink=https%3A%2F%2Fgithub.com%2FYOUR-USERNAME%2Fai-workspace%2Fblob%2Fmain%2FDEPLOY.md)

Click the button above. Vercel will:

1. Clone the repo
2. Prompt you to fill in env vars
3. Run the build
4. Deploy to a preview URL
5. Run the CI tests on every push

> Note: the one-click button URL above uses a placeholder `YOUR-USERNAME`. After you push this repo to GitHub, replace it in this README with your actual GitHub username.

## 0a. Prerequisites

- Vercel account (free tier works, 100 deploys/day)
- Supabase project (free tier works)
- Stripe account (test mode is enough to start)
- Optional: OpenAI / OpenRouter / Groq key for the chat

## 1. Supabase setup

1. Create a project at https://app.supabase.com
2. **Settings → API** — copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY` ⚠ server-only
3. **Settings → Database** — copy the project ref (the subdomain) for `SUPABASE_PROJECT_REF`
4. **Account → Access Tokens** — create a personal access token → `SUPABASE_ACCESS_TOKEN`
5. **Authentication → Providers** — enable Email and (optionally) Google:
   - For Google: create OAuth credentials at https://console.cloud.google.com/apis/credentials
   - Authorized redirect URI: `https://<REF>.supabase.co/auth/v1/callback`
6. Push the schema:
   ```bash
   pnpm install --ignore-scripts
   export SUPABASE_PROJECT_REF=xxxxxxxx
   export SUPABASE_ACCESS_TOKEN=sbp_...
   pnpm db:push
   pnpm db:status     # confirm 6 tables present
   ```

## 2. Stripe setup

1. **Developers → API keys** (test mode) — copy:
   - Secret key → `STRIPE_SECRET_KEY`
   - Publishable key → `STRIPE_PUBLISHABLE_KEY`
2. **Products → Add product** — create two recurring products:
   - **Pro** — $19/month recurring
   - **Team** — $49/month recurring
     Copy each `price_...` ID to `STRIPE_PRICE_PRO_MONTHLY` / `STRIPE_PRICE_TEAM_MONTHLY`.
3. **Developers → Webhooks → Add endpoint**
   - Endpoint URL: `https://<your-vercel-domain>/api/stripe/webhook`
   - Events to send: `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`
   - Copy the signing secret → `STRIPE_WEBHOOK_SECRET`
4. (For local testing)
   ```bash
   pnpm stripe:listen
   # copy the whsec_... it prints into STRIPE_WEBHOOK_SECRET in .env.local
   ```

## 3. Vercel deploy

### Option A: One-click (recommended)

Click the deploy button at the top of this file. Vercel will handle the rest.

### Option B: CLI

1. Install: `npm i -g vercel`
2. Login: `vercel login`
3. From the project root:
   ```bash
   vercel
   ```
4. In the Vercel dashboard for the project, add every env var from `.env.example` (use **Production**, **Preview**, and **Development** scopes so the webhook works in every env).
5. Add one more env var: `CRON_SECRET` (any random string — protects `/api/cron/daily-reset`).
6. Push to `main` (or `vercel --prod`) to deploy.

## 4. Verify

- `https://<your-app>.vercel.app/` — landing renders
- `https://<your-app>.vercel.app/api/health` — `{ ok: true, supabase: true, stripe: true, ai: true }`
- `https://<your-app>.vercel.app/signup` — create a user, confirm email, sign in
- `https://<your-app>.vercel.app/pricing` — click Subscribe → uses test card 4242 4242 4242 4242
- `https://<your-app>.vercel.app/admin` — works for emails in `ADMIN_EMAILS`
- Check the Stripe dashboard → Events for the webhook delivery status

## 5. Going live (production)

- Repeat steps 1–2 with **live** Stripe keys and a real product
- Set `NEXT_PUBLIC_APP_URL` to the production domain
- Update the Stripe webhook endpoint to the production URL
- Switch `OPENAI_BASE_URL` and key to your production endpoint
- Set up a custom domain in Vercel
- Add a Privacy Policy and ToS (link from the marketing footer)
- Apply for Stripe payouts

## Troubleshooting

- **Webhook 400 "Invalid signature"** — webhook secret mismatch. Re-copy from Stripe dashboard after every key rotation.
- **RLS error on insert** — check that the user is signed in and the migration ran. `pnpm db:status` confirms tables.
- **Chat returns "AI not configured"** — `OPENAI_API_KEY` missing. Set it and redeploy.
- **OAuth callback 404** — add the redirect URL to both Supabase and Google console.
- **Vercel install fails** — `vercel.json` uses `pnpm install --ignore-scripts` to skip pnpm 11's strict postinstall check. If you fork the project, keep this flag.
