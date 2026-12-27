import { ClipboardList } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatActivityTime } from "@/lib/utils";
import type { ActivityItem } from "@/types";

export function ClientActivityList({ items }: { items: ActivityItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No client activity yet"
        description="Creation and update events for this client will appear here."
      />
    );
  }

  return (
    <Card>
      <h3 className="text-base font-semibold text-foreground">Activity</h3>
      <div className="mt-4 space-y-3">
        {items.map((item) => (
          <div key={item.id} className="rounded-xl border border-border bg-background px-3 py-3">
            <p className="text-sm text-foreground">{item.message}</p>
            <p className="mt-1 text-xs text-muted">{formatActivityTime(item.createdAt)}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}
