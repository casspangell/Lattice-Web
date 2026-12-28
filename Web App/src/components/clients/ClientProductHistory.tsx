"use client";

import { useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";
import { AssignmentStatusBadge } from "@/components/assignments/AssignmentStatusBadge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Modal } from "@/components/ui/Modal";
import { hasActiveDuplicate } from "@/lib/assignments";
import { formatShortDate } from "@/lib/utils";
import type { Assignment } from "@/types";

type ClientProductHistoryProps = {
  assignments: Assignment[];
  onMakeActive: (assignment: Assignment) => Promise<boolean>;
  busy?: boolean;
};

function assignmentSortTime(assignment: Assignment): number {
  return assignment.startDate?.getTime() ?? assignment.createdAt?.getTime() ?? 0;
}

export function ClientProductHistory({
  assignments,
  onMakeActive,
  busy = false,
}: ClientProductHistoryProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const selected = assignments.find((assignment) => assignment.id === selectedId) ?? null;

  if (assignments.length === 0) {
    return (
      <EmptyState
        icon={History}
        title="No product history yet"
        description="Every product assigned to this client will appear here with its start and end dates."
      />
    );
  }

  const orderedAssignments = [...assignments].sort(
    (left, right) => assignmentSortTime(right) - assignmentSortTime(left),
  );

  async function makeSelectedActive() {
    if (!selected || selected.status === "active") {
      return;
    }

    const updated = await onMakeActive(selected);

    if (updated) {
      setDuplicateOpen(false);
      setSelectedId(null);
    }
  }

  function requestMakeActive() {
    if (!selected || selected.status === "active") {
      return;
    }

    if (hasActiveDuplicate(assignments, selected.clientId, selected.productId, selected.id)) {
      setDuplicateOpen(true);
      return;
    }

    void makeSelectedActive();
  }

  return (
    <>
      <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Start date</th>
              <th className="px-4 py-3 font-medium">End date</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {orderedAssignments.map((assignment) => (
              <tr
                key={assignment.id}
                className="cursor-pointer border-b border-border last:border-b-0 hover:bg-background/60"
                onClick={() => setSelectedId(assignment.id)}
              >
                <td className="px-4 py-3">
                  <p className="font-medium text-foreground">{assignment.productSnapshot.name}</p>
                  <p className="mt-1 text-muted">
                    {assignment.productSnapshot.brand || "No brand"} ·{" "}
                    {assignment.productSnapshot.category || "No category"}
                  </p>
                </td>
                <td className="px-4 py-3 text-muted">{formatShortDate(assignment.startDate)}</td>
                <td className="px-4 py-3 text-muted">{formatShortDate(assignment.endDate)}</td>
                <td className="px-4 py-3">
                  <AssignmentStatusBadge status={assignment.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {orderedAssignments.map((assignment) => (
          <Card
            key={assignment.id}
            className="cursor-pointer"
            onClick={() => setSelectedId(assignment.id)}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">{assignment.productSnapshot.name}</p>
                <p className="mt-1 text-sm text-muted">
                  {formatShortDate(assignment.startDate)} – {formatShortDate(assignment.endDate)}
                </p>
              </div>
              <AssignmentStatusBadge status={assignment.status} />
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        title={selected?.productSnapshot.name ?? "Product history"}
        description={
          selected?.status === "active"
            ? "This product is already active for this client."
            : "Review this assignment and restore it as an active product if needed."
        }
        onClose={() => {
          if (!busy) {
            setDuplicateOpen(false);
            setSelectedId(null);
          }
        }}
      >
        {selected ? (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <AssignmentStatusBadge status={selected.status} />
              <p className="text-sm text-muted">
                {selected.productSnapshot.brand || "No brand"} ·{" "}
                {selected.productSnapshot.category || "No category"}
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">Start date</p>
                <p className="mt-1 text-sm text-foreground">{formatShortDate(selected.startDate)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">End date</p>
                <p className="mt-1 text-sm text-foreground">{formatShortDate(selected.endDate)}</p>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href={`/assignments/${selected.id}`}>
                <Button variant="secondary">View assignment</Button>
              </Link>
              {selected.status !== "active" ? (
                <Button onClick={requestMakeActive} disabled={busy}>
                  {busy ? "Saving..." : "Make active"}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={duplicateOpen}
        title="Make active anyway?"
        description={`${selected?.productSnapshot.name ?? "This product"} already has an active assignment for this client. Making this history item active will create another active assignment.`}
        confirmLabel="Make active"
        confirmVariant="primary"
        busy={busy}
        onConfirm={() => void makeSelectedActive()}
        onClose={() => setDuplicateOpen(false)}
      />
    </>
  );
}
