import { cn } from "@/lib/utils";

type AlertProps = {
  tone?: "error" | "success" | "info";
  children: string;
};

const toneClasses = {
  error: "border-[#6d3b48] bg-[#2a1d28] text-[#f0c2cc]",
  success: "border-[#3d5a4a] bg-[#1c2822] text-[#b7d7c4]",
  info: "border-border bg-background text-muted",
};

export function Alert({ tone = "info", children }: AlertProps) {
  return (
    <div className={cn("rounded-xl border px-3 py-2 text-sm leading-6", toneClasses[tone])}>
      {children}
    </div>
  );
}
