import type { InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
};

export function Input({ id, label, error, className, ...props }: InputProps) {
  const inputId = id ?? props.name;

  return (
    <label className="block space-y-2" htmlFor={inputId}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <input
        id={inputId}
        className={cn(
          "h-11 w-full rounded-xl border bg-background px-3 text-sm text-foreground outline-none transition-colors duration-200 placeholder:text-muted/70 focus:border-accent",
          error ? "border-[#c9788a]" : "border-border",
          className,
        )}
        {...props}
      />
      {error ? <span className="block text-sm text-[#e8a0b0]">{error}</span> : null}
    </label>
  );
}
