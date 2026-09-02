# GitHub Push & Vercel Deploy — Step by Step

## Step 1: Create the GitHub repo

1. Open https://github.com/new
2. Fill in:
   - **Owner**: your personal account (or an org)
   - **Repository name**: `ai-workspace`
   - **Description**: `AI Workspace — code-aware chat SaaS (Next.js 14 + Supabase + Stripe)`
   - **Visibility**: Private (recommended for an unreleased product)
   - **Initialize**: ❌ Do NOT add README, .gitignore, or license (we already have them)
3. Click **Create repository**

## Step 2: Authenticate git locally

You need to authenticate git to push. Pick ONE of these methods:

### Option A: GitHub CLI (recommended)

In a new terminal (NOT through the agent — `gh auth login` needs your browser):

```bash
gh auth login
# Choose: GitHub.com → HTTPS → Yes (authenticate git) → Login with browser
# A browser tab opens. Authorize. Done.
```

Then back in this chat, send me the message **"gh auth done"** and I'll continue.

### Option B: Personal Access Token (PAT)

1. Go to https://github.com/settings/tokens/new
2. Fill in:
   - **Note**: `ai-workspace-push`
   - **Expiration**: 90 days (or your preference)
   - **Scopes**: `repo` (full control of private repositories)
3. Click **Generate token**
4. Copy the token (starts with `ghp_...`)

Then send me:

```
GITHUB_USERNAME=your-username
GITHUB_REPO=ai-workspace
GITHUB_TOKEN=ghp_...
```

I'll use these to push. The token is used for the URL only and not stored anywhere.

## Step 3: Push

After auth, the agent will:

1. Add the remote: `git remote add origin https://github.com/<USER>/ai-workspace.git`
2. Push: `git push -u origin main`
3. Verify: open the repo URL in your browser

## Step 4: Connect to Vercel

Two options:

### Option 4a: One-click (easiest)

1. Open https://vercel.com/new
2. Click **"Import Git Repository"**
3. Search for `ai-workspace` in your account
4. Click **Import**
5. Vercel detects Next.js automatically and fills in:
   - Build Command: `next build` (from `vercel.json`)
   - Install Command: `pnpm install --ignore-scripts`
6. Add every env var from `.env.example` in the Environment Variables section:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `STRIPE_SECRET_KEY`
   - `STRIPE_PUBLISHABLE_KEY`
   - `STRIPE_WEBHOOK_SECRET`
   - `STRIPE_PRICE_PRO_MONTHLY`
   - `STRIPE_PRICE_TEAM_MONTHLY`
   - `OPENAI_API_KEY` (or leave blank for "AI not configured" mode)
   - `ADMIN_EMAILS` (your email, comma-separated)
   - `CRON_SECRET` (any random string)
7. Click **Deploy**
8. Vercel builds, runs CI, deploys to a preview URL
9. Promote to production when you're ready (Deployments → ⋯ → Promote to Production)

### Option 4b: Vercel CLI (after `gh auth login`)

In a new terminal:

```bash
vercel login
# Browser opens, authorize

cd ~/repos/ai-workspace
vercel
# Follow the prompts. Vercel will detect the project from vercel.json.
# Add env vars in the Vercel dashboard later.
vercel --prod
```

## Step 5: Update Stripe webhook URL

Once you have a Vercel URL (`https://ai-workspace-<hash>.vercel.app`):

1. Open https://dashboard.stripe.com/test/webhooks
2. Click your existing endpoint
3. Update the URL to: `https://<your-vercel-app>.vercel.app/api/stripe/webhook`
4. Click **Update endpoint**

## Step 6: Verify

- `https://<your-app>.vercel.app/` — landing renders
- `https://<your-app>.vercel.app/api/health` — JSON status (Supabase/Stripe/AI all `true`)
- `https://<your-app>.vercel.app/signup` — create an account
- `https://<your-app>.vercel.app/pricing` — click Subscribe (uses Stripe test card `4242 4242 4242 4242`)
- `https://<your-app>.vercel.app/admin` — only your email (in `ADMIN_EMAILS`) gets in
- Check Vercel Dashboard → Logs for any startup errors
- Check Stripe Dashboard → Events for webhook delivery

## Why the agent can't do this

- `gh auth login` opens a browser tab for OAuth — agent has no interactive browser
- `vercel login` does the same
- PATs are sensitive secrets; sending them in chat is fine, but the agent should only use them for the explicit push, not store them
- Vercel team selection, billing setup, and DNS configuration all need your Vercel account context
