"use client";

import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { RefillRequestedBadge } from "@/components/assignments/RefillRequestedBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate } from "@/lib/utils";
import type { Assignment } from "@/types";

type ProductReorderListProps = {
  assignments: Assignment[];
  clientNames: Record<string, string>;
  archived?: boolean;
};

export function ProductReorderList({ assignments, clientNames, archived = false }: ProductReorderListProps) {
  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={RefreshCw}
        title={archived ? "No archived orders" : "No products to reorder"}
        description={
          archived
            ? "Orders you mark as handled will appear here."
            : "When a client requests a refill in the iOS app, that product and its assignment details will appear here."
        }
      />
    );
  }

  return (
    <div className="grid gap-3">
      {assignments.map((assignment) => (
        <Card key={assignment.id} className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium text-foreground">{assignment.productSnapshot.name}</p>
              <p className="mt-1 text-sm text-muted">
                {clientNames[assignment.clientId] ?? "Unavailable client"}
              </p>
              <p className="mt-1 text-sm text-muted">
                {assignment.productSnapshot.brand || "No brand"} · {assignment.productSnapshot.category || "No category"}
              </p>
              <div className="mt-2">
                {archived ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-muted">
                    Handled {formatShortDate(assignment.updatedAt)}
                  </span>
                ) : (
                  <RefillRequestedBadge requestedAt={assignment.reorderRequestedAt} />
                )}
              </div>
            </div>
            <Link href={`/assignments/${assignment.id}`}>
              <Button variant="secondary" size="sm">
                View assignment
              </Button>
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Dosage</p>
              <p className="mt-1 text-sm text-foreground">
                {[assignment.dosage, assignment.dosageUnit].filter(Boolean).join(" ") || "—"}
              </p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Frequency</p>
              <p className="mt-1 text-sm text-foreground">{assignment.frequency || "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Recommended time</p>
              <p className="mt-1 text-sm text-foreground">{assignment.recommendedTime || "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Duration</p>
              <p className="mt-1 text-sm text-foreground">{assignment.duration || "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Start date</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(assignment.startDate)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">End date</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(assignment.endDate)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Requested</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(assignment.reorderRequestedAt)}</p>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Instructions</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {assignment.instructions || "—"}
              </p>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
}
