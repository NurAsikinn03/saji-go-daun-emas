import { cn } from "@/lib/utils";

export function Logo({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className={light ? "fill-gold" : "fill-primary"} />
        <path
          d="M14 46C14 26 28 14 50 14c0 22-12 36-32 36"
          className={light ? "fill-leaf" : "fill-gold"}
        />
        <path
          d="M14 50C22 38 32 28 46 18"
          className={light ? "stroke-gold" : "stroke-primary"}
          strokeWidth="3"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span className="font-display text-xl font-semibold tracking-tight">
        Saji<span className="text-gold">Go</span>
      </span>
    </span>
  );
}
