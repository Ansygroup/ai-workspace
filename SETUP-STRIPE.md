# Stripe Setup — Step by Step

The agent can't log into your Stripe account. You do this part manually; it takes ~5 minutes.

## Step 1: Get your API test keys

1. Open https://dashboard.stripe.com/test/apikeys
2. If Stripe asks you to log in, do so (use email + password, or Google)
3. Make sure the toggle in the top-right says **"Test mode"** (orange/yellow). If it says "Live", click it to switch.
4. Under **Standard keys**, you'll see two rows:
   - **Publishable key** — starts with `pk_test_...` (visible by default)
   - **Secret key** — starts with `sk_test_...` (hidden, click "Reveal test key" to show it)
5. Copy both and send them to the agent:
   ```
   STRIPE_SECRET_KEY=sk_test_...
   STRIPE_PUBLISHABLE_KEY=pk_test_...
   ```

## Step 2: Create the two products

1. Open https://dashboard.stripe.com/test/products
2. Click **"+ Add product"**
3. Create **Pro**:
   - Name: `Pro`
   - Description: `Unlimited AI prompts, 10 workspaces, code-aware chat`
   - Pricing model: **Standard pricing**
   - Price: `19.00 USD`
   - Billing period: **Monthly**
   - Click "Add product"
   - On the product page, copy the **API ID** (starts with `price_...`) — send it as `STRIPE_PRICE_PRO_MONTHLY=`
4. Create **Team** (same process):
   - Price: `49.00 USD`, monthly
   - Send the `price_...` as `STRIPE_PRICE_TEAM_MONTHLY=`

## Step 3: Set up the webhook

1. Open https://dashboard.stripe.com/test/webhooks
2. Click **"+ Add endpoint"**
3. Endpoint URL: `http://localhost:3000/api/stripe/webhook`
   (For now use localhost; we'll update to your Vercel URL after deploy.)
4. Click **"Select events"** → choose:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
5. Click **"Add endpoint"**
6. On the new endpoint's page, click **"Reveal"** under **Signing secret**
7. Copy the `whsec_...` value — send it as `STRIPE_WEBHOOK_SECRET=`

## Step 4: Send all five values to the agent

In one chat reply, send:

```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRICE_PRO_MONTHLY=price_...
STRIPE_PRICE_TEAM_MONTHLY=price_...
```

## What happens next

The agent will:

1. Write them into `.env.local`
2. Boot the dev server
3. `curl -X POST http://localhost:3000/api/stripe/checkout -d "priceId=price_..."` (with a logged-in session cookie — first needs Supabase auth, so this requires Supabase keys too)
4. Verify the webhook handler responds correctly to a `customer.subscription.created` event (using a Stripe CLI replay)
5. Update the STATUS.md with "✅ Stripe verified"

## Why the agent can't do this

- The agent has no Stripe account and can't create one (would need your email/SSN/ID for KYC)
- The agent's browser tools are cloud-based (no credits) or local-only (no Chrome/Edge in default profile)
- Logging into your Stripe would also be a security violation — agents should not hold user credentials

## Test card numbers

Once live, use these in checkout to test:

- **Success:** `4242 4242 4242 4242` (any future expiry, any CVC, any ZIP)
- **Decline:** `4000 0000 0000 0002`
- **Requires 3DS:** `4000 0027 6000 3184`
