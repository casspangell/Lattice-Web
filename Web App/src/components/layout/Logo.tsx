import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  compact?: boolean;
};

export function Logo({ href = "/dashboard", compact = false }: LogoProps) {
  const mark = (
    <span className="flex items-center gap-3">
      <span className="grid h-9 w-9 grid-cols-2 gap-1 rounded-xl border border-border bg-background p-1.5">
        <span className="rounded-sm bg-accent" />
        <span className="rounded-sm bg-accent-secondary" />
        <span className="rounded-sm bg-accent-secondary" />
        <span className="rounded-sm bg-accent" />
      </span>
      {compact ? null : (
        <span className="text-lg font-semibold tracking-tight text-foreground">Lattice</span>
      )}
    </span>
  );

  return (
    <Link href={href} className={cn("inline-flex items-center")} aria-label="Lattice home">
      {mark}
    </Link>
  );
}
