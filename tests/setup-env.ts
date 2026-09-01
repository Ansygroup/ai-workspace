// Runs BEFORE any test module is imported.
// Sets env vars so env.ts can parse them successfully.
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://test.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test_anon";
process.env.SUPABASE_SERVICE_ROLE_KEY = "test_service";
process.env.STRIPE_SECRET_KEY = "sk_test_x";
process.env.STRIPE_PUBLISHABLE_KEY = "pk_test_x";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_x";
process.env.STRIPE_PRICE_PRO_MONTHLY = "price_pro_x";
process.env.STRIPE_PRICE_TEAM_MONTHLY = "price_team_x";
process.env.NEXT_PUBLIC_APP_URL = "http://localhost:3000";
process.env.NEXT_PUBLIC_APP_NAME = "AI Workspace";
process.env.OPENAI_BASE_URL = "https://api.openai.com/v1";
process.env.OPENAI_MODEL = "gpt-4o-mini";
process.env.OPENAI_API_KEY = "sk-test-x";
process.env.ADMIN_EMAILS = "admin@example.com,owner@example.com";
