"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Global error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-bg text-fg">
        <main className="container py-32 text-center">
          <p className="text-6xl font-bold text-danger">500</p>
          <h1 className="text-3xl font-bold mt-4">Application error</h1>
          <p className="text-muted-fg mt-2 max-w-md mx-auto">
            The application hit an unrecoverable error. Reloading usually fixes it.
          </p>
          <div className="mt-8">
            <Button onClick={reset}>Reload</Button>
          </div>
        </main>
      </body>
    </html>
  );
}
