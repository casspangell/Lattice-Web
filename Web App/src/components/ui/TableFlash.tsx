import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type TableFlashProps = {
  flashKey: number;
  children: ReactNode;
  className?: string;
};

export function TableFlash({ flashKey, children, className }: TableFlashProps) {
  return (
    <div className={cn("relative", className)}>
      {children}
      {flashKey > 0 ? (
        <div
          key={flashKey}
          aria-hidden="true"
          className="animate-sort-flash pointer-events-none absolute inset-0 z-20 rounded-2xl bg-accent-secondary"
        />
      ) : null}
    </div>
  );
}
