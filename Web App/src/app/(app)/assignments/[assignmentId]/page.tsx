"use client";

import { Suspense, use, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AssignmentConfigForm } from "@/components/assignments/AssignmentConfigForm";
import { AssignmentStatusBadge } from "@/components/assignments/AssignmentStatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import {
  datesAreInvalid,
  draftFromAssignment,
  extraFieldsForProduct,
  getAssignment,
  updateAssignment,
} from "@/lib/assignments";
import { getClient } from "@/lib/clients";
import { getProduct } from "@/lib/products";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { PRODUCT_FIELD_DEFINITIONS } from "@/lib/productFields";
import { formatActivityTime, formatShortDate, getClientFullName } from "@/lib/utils";
import type { Assignment, AssignmentDraft, AssignmentStatus, Client, Product } from "@/types";

function AssignmentDetailContent({
  params,
}: {
  params: Promise<{ assignmentId: string }>;
}) {
  const { assignmentId } = use(params);
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { notify } = useToast();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState<AssignmentDraft | null>(null);
  const [status, setStatus] = useState<AssignmentStatus>("active");
  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    getAssignment(user.uid, assignmentId)
      .then(async (nextAssignment) => {
        if (cancelled) {
          return;
        }

        if (!nextAssignment) {
          setError("This assignment could not be found.");
          return;
        }

        const [nextClient, nextProduct] = await Promise.all([
          getClient(user.uid, nextAssignment.clientId),
          getProduct(user.uid, nextAssignment.productId),
        ]);

        if (cancelled) {
          return;
        }

        setAssignment(nextAssignment);
        setDraft(draftFromAssignment(nextAssignment));
        setStatus(nextAssignment.status);
        setClient(nextClient);
        setProduct(nextProduct);
      })
      .catch((loadError: unknown) => {
        if (!cancelled) {
          setError(getFirestoreErrorMessage(loadError));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [assignmentId, user]);

  async function save(nextStatus = status) {
    if (!user || !assignment || !draft) {
      return;
    }

    if (!draft.startDate) {
      setError("Add a start date before saving.");
      return;
    }

    if (datesAreInvalid(draft.startDate, draft.endDate)) {
      setError("The end date cannot be before the start date.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      const clientName = client
        ? getClientFullName(client.firstName, client.lastName)
        : "an unavailable client";
      await updateAssignment(user.uid, assignment.id, draft, nextStatus, clientName);
      const refreshed = await getAssignment(user.uid, assignment.id);
      setAssignment(refreshed);
      if (refreshed) {
        setDraft(draftFromAssignment(refreshed));
        setStatus(refreshed.status);
      }
      setEditing(false);
      notify("success", "Assignment updated.");
    } catch (saveError) {
      setError(getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading assignment" />;
  }

  if (error && !assignment) {
    return (
      <div className="space-y-4">
        <Alert tone="error">{error}</Alert>
        <Link href="/assignments" className="text-sm text-accent-secondary">
          Back to assignments
        </Link>
      </div>
    );
  }

  if (!assignment || !draft) {
    return null;
  }

  const clientName = client
    ? getClientFullName(client.firstName, client.lastName)
    : "Unavailable client";

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/assignments"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to assignments
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold text-foreground">{assignment.productSnapshot.name}</h2>
            <AssignmentStatusBadge status={assignment.status} />
          </div>
          <p className="mt-2 text-sm text-muted">{clientName}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setEditing((current) => !current)}>
            {editing ? "Cancel edit" : "Edit assignment"}
          </Button>
          {assignment.status === "active" ? (
            <>
              <Button variant="secondary" onClick={() => void save("completed")} disabled={saving}>
                Mark completed
              </Button>
              <Button variant="secondary" onClick={() => void save("discontinued")} disabled={saving}>
                Discontinue
              </Button>
            </>
          ) : null}
        </div>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {!client ? (
        <Alert tone="info">The original client record is no longer available. This assignment history is preserved.</Alert>
      ) : null}
      {!product ? (
        <Alert tone="info">The original catalog product is no longer available. This assignment still uses its saved snapshot.</Alert>
      ) : null}

      <Card className="space-y-4">
        {editing ? (
          <>
            <AssignmentConfigForm draft={draft} onChange={setDraft} />
            <Select
              label="Status"
              name="assignmentStatus"
              value={status}
              onChange={(event) => setStatus(event.target.value as AssignmentStatus)}
            >
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="discontinued">Discontinued</option>
            </Select>
            <Button onClick={() => void save()} disabled={saving}>
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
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
            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Instructions</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{assignment.instructions || "—"}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Additional instructions</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {assignment.additionalInstructions || "—"}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Notes</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">{assignment.notes || "—"}</p>
            </div>
            {extraFieldsForProduct(assignment.productSnapshot).map((field) => (
              <div key={field} className="sm:col-span-2">
                <p className="text-xs uppercase tracking-[0.16em] text-muted">
                  {PRODUCT_FIELD_DEFINITIONS[field].label}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {assignment.fieldValues[field] || "—"}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">Assignment history</h3>
        {assignment.history.length === 0 ? (
          <p className="text-sm text-muted">No history has been recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {[...assignment.history].reverse().map((event) => (
              <div key={event.id} className="rounded-xl border border-border bg-background px-3 py-3">
                <p className="text-sm text-foreground capitalize">{event.type.replaceAll("_", " ")}</p>
                <p className="mt-1 text-xs text-muted">{formatActivityTime(event.createdAt)}</p>
                {event.previousValue || event.newValue ? (
                  <p className="mt-2 text-sm text-muted">
                    {event.previousValue || "—"} → {event.newValue || "—"}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function AssignmentDetailPage({
  params,
}: {
  params: Promise<{ assignmentId: string }>;
}) {
  return (
    <Suspense fallback={<Spinner label="Loading assignment" />}>
      <AssignmentDetailContent params={params} />
    </Suspense>
  );
}
