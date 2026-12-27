import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hideLabel?: boolean;
};

export function Input({ id, label, error, hideLabel = false, className, ...props }: InputProps) {
  const inputId = id ?? props.name;

  return (
    <label className="block space-y-2" htmlFor={inputId}>
      {hideLabel ? <span className="sr-only">{label}</span> : <span className="text-sm font-medium text-foreground">{label}</span>}
      <input
        id={inputId}
        className={cn(
          "h-11 w-full rounded-xl border bg-background px-3 text-sm text-foreground outline-none transition-colors duration-200 placeholder:text-muted/70 focus:border-accent",
          error ? "border-danger-input" : "border-border",
          className,
        )}
        {...props}
      />
      {error ? <span className="block text-sm text-danger">{error}</span> : null}
    </label>
  );
}
