import { cn } from "@/lib/utils";
import type { ClientStatus, ProductStatus } from "@/types";

const STATUS_STYLES: Record<ClientStatus | ProductStatus, string> = {
  active: "border-success-border bg-success-bg text-success",
  inactive: "border-border bg-background text-muted",
  archived: "border-caution-border bg-caution-bg text-caution",
};

export function StatusBadge({ status }: { status: ClientStatus | ProductStatus }) {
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
