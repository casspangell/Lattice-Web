import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  hideLabel?: boolean;
};

export function Textarea({ id, label, hideLabel = false, className, ...props }: TextareaProps) {
  const textareaId = id ?? props.name;

  return (
    <label className="block space-y-2" htmlFor={textareaId}>
      {hideLabel ? <span className="sr-only">{label}</span> : <span className="text-sm font-medium text-foreground">{label}</span>}
      <textarea
        id={textareaId}
        className={cn(
          "min-h-28 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors duration-200 placeholder:text-muted/70 focus:border-accent",
          className,
        )}
        {...props}
      />
    </label>
  );
}
