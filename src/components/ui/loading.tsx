import { Loader2 } from "lucide-react";

export function Loading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
        <p className="text-sm text-muted-fg">Loading…</p>
      </div>
    </div>
  );
}
