"use client";

import Link from "next/link";
import { Package } from "lucide-react";
import { AssignmentStatusBadge } from "@/components/assignments/AssignmentStatusBadge";
import { RefillRequestedBadge } from "@/components/assignments/RefillRequestedBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { formatShortDate } from "@/lib/utils";
import type { Assignment } from "@/types";

type AssignedProductsProps = {
  assignments: Assignment[];
  onArchive: (assignment: Assignment) => void;
  onActivate: (assignment: Assignment) => void;
};

export function AssignedProducts({ assignments, onArchive, onActivate }: AssignedProductsProps) {
  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={Package}
        title="No assigned products"
        description="Assign a catalog product to this client. Custom dosage stays on the assignment and does not change the catalog product."
      />
    );
  }

  const orderedAssignments = [...assignments].sort(
    (left, right) => Number(right.reorderRequested) - Number(left.reorderRequested),
  );

  return (
    <div className="grid gap-3">
      {orderedAssignments.map((assignment) => (
        <Card key={assignment.id} className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-medium text-foreground">{assignment.productSnapshot.name}</p>
              <p className="mt-1 text-sm text-muted">
                {assignment.productSnapshot.brand || "No brand"} · {assignment.productSnapshot.category || "No category"}
              </p>
              {assignment.reorderRequested ? (
                <div className="mt-2">
                  <RefillRequestedBadge requestedAt={assignment.reorderRequestedAt} />
                </div>
              ) : null}
            </div>
            <AssignmentStatusBadge status={assignment.status} />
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
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Start date</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(assignment.startDate)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">End date</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(assignment.endDate)}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/assignments/${assignment.id}`}>
              <Button variant="secondary" size="sm">
                View
              </Button>
            </Link>
            <Link href={`/assignments/${assignment.id}?edit=1`}>
              <Button variant="secondary" size="sm">
                Edit
              </Button>
            </Link>
            {assignment.status === "active" ? (
              <Button variant="secondary" size="sm" onClick={() => onArchive(assignment)}>
                Archive
              </Button>
            ) : (
              <Button variant="secondary" size="sm" onClick={() => onActivate(assignment)}>
                Activate
              </Button>
            )}
          </div>
        </Card>
      ))}
    </div>
  );
}
