# Supabase Setup — Step by Step

The agent can't log into your Supabase account. You do this part manually; it takes ~5 minutes.

## Step 1: Create a project

1. Open https://app.supabase.com
2. Sign in (or create a free account — GitHub login is fastest)
3. Click **"New project"**
4. Fill in:
   - **Name**: `ai-workspace` (or anything)
   - **Database password**: Pick a strong one, save it in your password manager — you won't need it again but Supabase will warn you if you lose it
   - **Region**: Choose the closest to you (e.g. `West EU (Ireland)` for Egypt/Middle East, or `Central US (Iowa)` for the Americas)
5. Click **"Create new project"**
6. Wait 1–2 minutes for provisioning (the UI shows progress)

## Step 2: Copy your API keys

When provisioning finishes:

1. Go to **Settings → API** in the left sidebar
2. Copy these three values and send them to the agent:

```
NEXT_PUBLIC_SUPABASE_URL = https://____________________.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=***    (anon public — safe to expose)
SUPABASE_SERVICE_ROLE_KEY=***       (service_role — server-only, never expose)
```

⚠ The `service_role` key bypasses Row Level Security. Treat it like a database password.

## Step 3: Create a Management API access token

1. Open https://supabase.com/dashboard/account/tokens
2. Click **"Generate new token"**
3. Name it `ai-workspace-deploy` (or anything)
4. Copy the token (starts with `sbp_...`) — send it as `SUPABASE_ACCESS_TOKEN=...`

## Step 4: Find your Project Ref

It's the subdomain in your Supabase URL:
`https://app.supabase.com/project/`<u>**abcdefghijk**</u>`/settings/api`

Send: `SUPABASE_PROJECT_REF=abcdefghijk`

## Step 5: Send all 5 values to the agent

In one chat reply:

```
SUPABASE_PROJECT_REF=______________
SUPABASE_ACCESS_TOKEN=sbp___...____
SUPABASE_URL=https://______________.supabase.co
SUPABASE_ANON_KEY=eyJ___...____
SUPABASE_SERVICE_ROLE_KEY=eyJ___...____
```

## What happens next

The agent will:

1. Write them into `.env.local` (replacing the `placeholder.*` values)
2. Run `pnpm db:push` — sends the SQL migration to your project via the Management API (creates 6 tables, all RLS policies, triggers)
3. Run `pnpm db:status` — verifies all 6 tables are present
4. Run `pnpm build` — confirms the project still compiles
5. Boot `pnpm dev` and curl `/api/health` — should now show `supabase: true`
6. Update `STATUS.md` with "✅ Supabase verified"

## What the migration creates

- `profiles` table (auto-populated on signup via `handle_new_user` trigger)
- `workspaces` table (user-owned)
- `projects` table (child of workspace)
- `messages` table (chat history per project)
- `subscriptions` table (one row per Stripe subscription)
- `usage_events` table (append-only prompt log)
- All RLS policies (users see only their own data)
- `touch_updated_at` triggers
- Indexes on user_id columns for fast lookups

## If you want to use Google OAuth (optional)

1. Go to **Authentication → Providers** in Supabase dashboard
2. Click **Google** → Enable
3. Create OAuth credentials at https://console.cloud.google.com/apis/credentials
   - Application type: **Web application**
   - Authorized redirect URI: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. Copy the Client ID and Secret back into Supabase
5. The login page will show "Continue with Google" automatically

## Why the agent can't do this

Same reason as Stripe: the agent has no Supabase account, can't create one (would need your email + KYC), and logging into your existing account is forbidden by the agent's hard constraints (AGENTS.md: "NEVER enter user's financial/social accounts").

## Cost

Supabase free tier:

- 500 MB database
- 1 GB file storage
- 2 GB bandwidth
- 50,000 monthly active users
- Unlimited API requests

This is more than enough for v0.1 of AI Workspace. You'll only need to upgrade when you hit the 500 MB DB limit (~50,000 messages, give or take).
