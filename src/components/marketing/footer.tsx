import { env } from "@/lib/env";

export function MarketingFooter() {
  return (
    <footer className="border-t mt-24">
      <div className="container py-8 text-sm text-muted-fg flex flex-col sm:flex-row items-center justify-between gap-4">
        <p>
          © {new Date().getFullYear()} {env.NEXT_PUBLIC_APP_NAME}.
        </p>
        <div className="flex gap-4">
          <a href="/pricing" className="hover:text-fg">
            Pricing
          </a>
          <a href="/login" className="hover:text-fg">
            Sign in
          </a>
        </div>
      </div>
    </footer>
  );
}
