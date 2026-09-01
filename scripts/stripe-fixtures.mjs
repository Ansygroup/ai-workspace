#!/usr/bin/env node
/**
 * Print the Stripe test fixture values to copy into .env.local.
 *  - sk_test_... and pk_test_... keys
 *  - webhook secret (whsec_...) — must be set after `stripe listen`
 *  - the two recurring prices you need to create in the dashboard
 */
console.log("Stripe test setup checklist:\n");
console.log("1. Get API keys:");
console.log("   https://dashboard.stripe.com/test/apikeys");
console.log("   → STRIPE_SECRET_KEY=sk_test_...");
console.log("   → STRIPE_PUBLISHABLE_KEY=pk_test_...\n");
console.log("2. Create two recurring products in the dashboard:");
console.log("   • 'Pro'  — $19/month recurring  → copy price_... to STRIPE_PRICE_PRO_MONTHLY");
console.log("   • 'Team' — $49/month recurring  → copy price_... to STRIPE_PRICE_TEAM_MONTHLY\n");
console.log("3. Run `pnpm stripe:listen` in another terminal, then copy the");
console.log("   whsec_... it prints into STRIPE_WEBHOOK_SECRET.\n");
console.log("4. Use card 4242 4242 4242 4242 in test mode checkout.\n");
