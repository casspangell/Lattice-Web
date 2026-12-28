"use client";

import { useLayoutEffect, useRef, useState } from "react";
import {
  ClipboardList,
  Package,
  PackagePlus,
  PackageX,
  UserPlus,
  UserRoundPen,
  UserRoundX,
  type LucideIcon,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatActivityTime } from "@/lib/utils";
import type { ActivityItem, ActivityType } from "@/types";

const VISIBLE_ACTIVITY_COUNT = 3;
const ACTIVITY_GAP_PX = 12;

const ACTIVITY_ICONS: Record<ActivityType, LucideIcon> = {
  account_created: UserPlus,
  client_created: UserPlus,
  client_updated: UserRoundPen,
  client_archived: UserRoundX,
  client_deleted: UserRoundX,
  product_created: Package,
  product_updated: Package,
  product_archived: PackageX,
  product_deleted: PackageX,
  product_assigned: ClipboardList,
  assignment_updated: ClipboardList,
  assignment_completed: ClipboardList,
  assignment_discontinued: ClipboardList,
  refill_handled: PackagePlus,
};

type RecentActivityProps = {
  items: ActivityItem[];
  loading?: boolean;
};

export function RecentActivity({ items, loading = false }: RecentActivityProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();
  const canScroll = !loading && items.length > VISIBLE_ACTIVITY_COUNT;

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list || !canScroll) {
      setMaxHeight(undefined);
      return;
    }

    const measureVisibleHeight = () => {
      const visibleItems = Array.from(list.children).slice(0, VISIBLE_ACTIVITY_COUNT) as HTMLElement[];
      const nextMaxHeight = visibleItems.reduce((height, item, index) => {
        return height + item.offsetHeight + (index > 0 ? ACTIVITY_GAP_PX : 0);
      }, 0);
      setMaxHeight(nextMaxHeight);
    };

    measureVisibleHeight();

    const observer = new ResizeObserver(measureVisibleHeight);
    observer.observe(list);
    for (const child of Array.from(list.children).slice(0, VISIBLE_ACTIVITY_COUNT)) {
      observer.observe(child);
    }

    return () => observer.disconnect();
  }, [canScroll, items]);

  if (!loading && items.length === 0) {
    return (
      <EmptyState
        icon={ClipboardList}
        title="No recent activity"
        description="Client updates, catalog changes, and product assignments will appear here as you start using Lattice."
      />
    );
  }

  return (
    <Card>
      <h2 className="text-base font-semibold text-foreground">Recent activity</h2>
      <p className="mt-1 text-sm text-muted">Latest changes in your workspace.</p>
      <div
        ref={listRef}
        className={`mt-5 space-y-3 ${canScroll ? "overflow-y-auto overscroll-contain pr-1" : ""}`}
        style={maxHeight ? { maxHeight } : undefined}
        tabIndex={canScroll ? 0 : undefined}
        aria-label={canScroll ? "Recent activity" : undefined}
      >
        {loading
          ? Array.from({ length: VISIBLE_ACTIVITY_COUNT }).map((_, index) => (
              <div key={index} className="h-14 animate-pulse rounded-xl bg-background" />
            ))
          : items.map((item) => {
              const Icon = ACTIVITY_ICONS[item.type] ?? ClipboardList;

              return (
                <div
                  key={item.id}
                  className="flex items-start gap-3 rounded-xl border border-border bg-background px-3 py-3"
                >
                  <span className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-card text-accent-secondary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm text-foreground">{item.message}</p>
                    <p className="mt-1 text-xs text-muted">{formatActivityTime(item.createdAt)}</p>
                  </div>
                </div>
              );
            })}
      </div>
    </Card>
  );
}
