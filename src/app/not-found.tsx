import Link from "next/link";
import { Button } from "@/components/ui/button";
import { MarketingHeader } from "@/components/marketing/header";
import { MarketingFooter } from "@/components/marketing/footer";

export default function NotFound() {
  return (
    <>
      <MarketingHeader />
      <main className="container py-32 text-center">
        <p className="text-6xl font-bold text-accent">404</p>
        <h1 className="text-3xl font-bold mt-4">Page not found</h1>
        <p className="text-muted-fg mt-2 max-w-md mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/">
            <Button>Back to home</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="ghost">See pricing</Button>
          </Link>
        </div>
      </main>
      <MarketingFooter />
    </>
  );
}
