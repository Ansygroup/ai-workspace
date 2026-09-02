"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log to console so dev sees it; production should send to Sentry etc.
    console.error("Page error:", error);
  }, [error]);

  return (
    <main className="container py-32 text-center">
      <p className="text-6xl font-bold text-danger">500</p>
      <h1 className="text-3xl font-bold mt-4">Something went wrong</h1>
      <p className="text-muted-fg mt-2 max-w-md mx-auto">
        {error.message || "An unexpected error occurred. Please try again."}
      </p>
      {error.digest && (
        <p className="text-xs text-muted-fg mt-2 font-mono">Error ID: {error.digest}</p>
      )}
      <div className="mt-8 flex items-center justify-center gap-3">
        <Button onClick={reset}>Try again</Button>
        <Link href="/">
          <Button variant="ghost">Back to home</Button>
        </Link>
      </div>
    </main>
  );
}
