import { cn } from "@/lib/utils";

export function Badge({
  className,
  variant = "muted",
  children,
}: {
  className?: string;
  variant?: "muted" | "accent" | "success" | "warn";
  children: React.ReactNode;
}) {
  const v =
    variant === "accent"
      ? "badge-accent"
      : variant === "success"
        ? "badge-success"
        : variant === "warn"
          ? "badge-warn"
          : "badge-muted";
  return <span className={cn(v, className)}>{children}</span>;
}
