import { cn } from "@/lib/utils";
import type { MessageSenderType, MessageStatus } from "@/types";

const STATUS_LABELS: Record<MessageStatus, string> = {
  draft: "Draft",
  scheduled: "Scheduled",
  sent: "Sent",
  delivered: "Delivered",
  read: "Read",
  failed: "Failed",
};

type MessageStatusBadgeProps = {
  status: MessageStatus;
  senderType?: MessageSenderType;
  marking?: boolean;
  threadUnread?: boolean;
  onMarkRead?: () => void;
};

export function MessageStatusBadge({
  status,
  senderType,
  marking = false,
  threadUnread = false,
  onMarkRead,
}: MessageStatusBadgeProps) {
  const unread = senderType === "client" && (status === "sent" || status === "delivered");
  const showThreadUnread = threadUnread && status === "read";

  if (unread) {
    return (
      <button
        type="button"
        className="inline-flex shrink-0 rounded-full border border-[#d6b400] bg-[#f5d90a] px-2.5 py-1 text-[11px] font-semibold text-[#1c1826] transition-colors hover:bg-[#e6cb08] disabled:cursor-not-allowed disabled:opacity-60"
        onClick={onMarkRead}
        disabled={marking || !onMarkRead}
      >
        {marking ? "Marking..." : "Mark as read"}
      </button>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em]",
        showThreadUnread
          ? "border-[#f08a24]/70 bg-[#f08a24]/15 text-[#f08a24]"
          : status === "read" || status === "delivered"
            ? "border-accent/40 bg-accent/15 text-accent-secondary"
            : status === "failed"
              ? "border-danger-border bg-danger-bg text-danger"
              : "border-border bg-background text-muted",
      )}
    >
      {showThreadUnread ? "Unread" : STATUS_LABELS[status]}
    </span>
  );
}
