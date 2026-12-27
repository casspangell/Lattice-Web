import type { SelectHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
};

export function Select({ id, label, className, children, ...props }: SelectProps) {
  const selectId = id ?? props.name;

  return (
    <label className="block space-y-2" htmlFor={selectId}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <select
        id={selectId}
        className={cn(
          "h-11 w-full appearance-none rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none transition-colors duration-200 focus:border-accent",
          className,
        )}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}
