import { RefreshCw } from "lucide-react";
import { formatRelativeTime } from "@/lib/utils";

type RefillRequestedBadgeProps = {
  requestedAt: Date | null;
};

export function RefillRequestedBadge({ requestedAt }: RefillRequestedBadgeProps) {
  const relativeTime = formatRelativeTime(requestedAt);

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-refill-border bg-refill-bg px-2.5 py-1 text-xs font-medium text-refill">
      <RefreshCw className="h-3 w-3" />
      Refill requested
      {relativeTime ? <span className="font-normal opacity-80">· {relativeTime}</span> : null}
    </span>
  );
}
