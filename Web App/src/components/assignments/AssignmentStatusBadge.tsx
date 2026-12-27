import { cn } from "@/lib/utils";
import type { AssignmentStatus } from "@/types";

const STATUS_STYLES: Record<AssignmentStatus, string> = {
  active: "border-[#3d5a4a] bg-[#1c2822] text-[#b7d7c4]",
  completed: "border-border bg-background text-muted",
  discontinued: "border-[#5a4a3d] bg-[#28221c] text-[#d7c4b7]",
};

export function AssignmentStatusBadge({ status }: { status: AssignmentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2.5 py-1 text-xs font-medium capitalize",
        STATUS_STYLES[status],
      )}
    >
      {status}
    </span>
  );
}
