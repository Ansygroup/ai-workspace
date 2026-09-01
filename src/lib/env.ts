import { z } from "zod";

const envSchema = z.object({
  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url().optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1).optional(),

  // Stripe
  STRIPE_SECRET_KEY: z.string().min(1).optional(),
  STRIPE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().min(1).optional(),
  STRIPE_PRICE_TEAM_MONTHLY: z.string().min(1).optional(),

  // App
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_APP_NAME: z.string().default("AI Workspace"),

  // AI
  OPENAI_API_KEY: z.string().min(1).optional(),
  OPENAI_BASE_URL: z.string().url().default("https://api.openai.com/v1"),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),

  // Admin
  ADMIN_EMAILS: z.string().default(""),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("❌ Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment variables");
}

export const env = parsed.data;

export const isSupabaseConfigured = Boolean(
  env.NEXT_PUBLIC_SUPABASE_URL && env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

export const isSupabaseServerConfigured = Boolean(
  isSupabaseConfigured && env.SUPABASE_SERVICE_ROLE_KEY
);

export const isStripeConfigured = Boolean(
  env.STRIPE_SECRET_KEY && env.STRIPE_PUBLISHABLE_KEY
);

export const isStripeWebhookConfigured = Boolean(env.STRIPE_WEBHOOK_SECRET);

export const isAIConfigured = Boolean(env.OPENAI_API_KEY);

export const adminEmails = (env.ADMIN_EMAILS || "")
  .split(",")
  .map((e) => e.trim().toLowerCase())
  .filter(Boolean);

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails.includes(email.toLowerCase());
}

export const pricing = {
  pro: {
    name: "Pro",
    priceId: env.STRIPE_PRICE_PRO_MONTHLY,
    price: 19,
    interval: "month" as const,
    features: [
      "Unlimited AI prompts",
      "10 workspaces",
      "Code-aware responses",
      "Export to markdown",
      "Email support",
    ],
  },
  team: {
    name: "Team",
    priceId: env.STRIPE_PRICE_TEAM_MONTHLY,
    price: 49,
    interval: "month" as const,
    features: [
      "Everything in Pro",
      "5 team seats",
      "Shared workspaces",
      "Priority support",
      "Usage analytics",
    ],
  },
};

export const FREE_TIER_DAILY_PROMPTS = 5;
