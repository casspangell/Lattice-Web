import { cn } from "@/lib/utils";
import type { ClientStatus, ProductStatus } from "@/types";

const STATUS_STYLES: Record<ClientStatus | ProductStatus, string> = {
  active: "border-[#3d5a4a] bg-[#1c2822] text-[#b7d7c4]",
  inactive: "border-border bg-background text-muted",
  archived: "border-[#5a4a3d] bg-[#28221c] text-[#d7c4b7]",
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
