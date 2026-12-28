import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "restore" | "archive";
type ButtonSize = "sm" | "md" | "lg";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
};

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-secondary hover:text-background disabled:hover:bg-accent disabled:hover:text-white",
  secondary:
    "border border-border bg-card text-foreground hover:border-accent/60 hover:bg-hover",
  ghost: "text-muted hover:bg-card hover:text-foreground",
  danger: "border border-border bg-transparent text-danger hover:bg-danger-bg",
  restore:
    "bg-[#f08a24] text-white hover:bg-[#d9771c] disabled:hover:bg-[#f08a24] disabled:hover:text-white",
  archive:
    "bg-[#f08a24]/50 text-white hover:bg-[#d9771c]/50 disabled:hover:bg-[#f08a24]/50 disabled:hover:text-white",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-sm",
  lg: "h-12 px-5 text-base",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-60",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    />
  );
}
