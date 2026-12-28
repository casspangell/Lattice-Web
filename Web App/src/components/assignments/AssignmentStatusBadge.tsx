import { cn } from "@/lib/utils";
import type { AssignmentStatus } from "@/types";

const STATUS_STYLES: Record<AssignmentStatus, string> = {
  active: "border-success-border bg-success-bg text-success",
  completed: "border-border bg-background text-muted",
  discontinued: "border-caution-border bg-caution-bg text-caution",
};

const STATUS_LABELS: Record<AssignmentStatus, string> = {
  active: "Active",
  completed: "Completed",
  discontinued: "Archived Orders",
};

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-1 text-xs font-medium",
        STATUS_STYLES[status],
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
