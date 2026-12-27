import { cn } from "@/lib/utils";
import type { MessageStatus } from "@/types";

const STATUS_LABELS: Record<MessageStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
};

export function MessageStatusBadge({ status }: { status: MessageStatus }) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em]",
        status === "read" || status === "delivered"
          ? "border-accent/40 bg-accent/15 text-accent-secondary"
          : status === "failed"
            ? "border-danger-border bg-danger-bg text-danger"
            : "border-border bg-background text-muted",
      )}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
