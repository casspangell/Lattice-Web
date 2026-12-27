import { cn } from "@/lib/utils";

type AlertProps = {
  tone?: "error" | "success" | "info";
  children: string;
};

const toneClasses = {
  error: "border-danger-border bg-danger-bg text-danger",
  success: "border-success-border bg-success-bg text-success",
  info: "border-border bg-background text-muted",
};

export function Alert({ tone = "info", children }: AlertProps) {
  return (
    <div className={cn("rounded-xl border px-3 py-2 text-sm leading-6", toneClasses[tone])}>
      {children}
    </div>
  );
}
