import type { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

type StatCardProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  loading?: boolean;
  selected?: boolean;
  onClick?: () => void;
};

export function StatCard({
  label,
  value,
  icon: Icon,
  loading = false,
  selected = false,
  onClick,
}: StatCardProps) {
  const content = (
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
          {loading ? "—" : value}
        </p>
      </div>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-background text-accent-secondary">
        <Icon className="h-4 w-4" />
      </div>
    </div>
  );

  if (!onClick) {
    return <Card className="transition-colors duration-200 hover:border-accent/40">{content}</Card>;
  }

  return (
    <button type="button" onClick={onClick} className="w-full text-left">
      <Card
        className={cn(
          "transition-colors duration-200 hover:border-accent/40",
          selected && "border-accent/60 bg-hover",
        )}
      >
        {content}
      </Card>
    </button>
  );
}
