"use client";

import { Suspense, use, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AssignmentConfigForm } from "@/components/assignments/AssignmentConfigForm";
import { AssignmentStatusBadge } from "@/components/assignments/AssignmentStatusBadge";
import { RefillRequestedBadge } from "@/components/assignments/RefillRequestedBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import {
  datesAreInvalid,
  draftFromAssignment,
  extraFieldsForProduct,
  getAssignment,
  hasActiveDuplicate,
  listAssignments,
  resolveReorderRequest,
  subscribeToAssignment,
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
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const { notify } = useToast();
  const [assignment, setAssignment] = useState<Assignment | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [draft, setDraft] = useState<AssignmentDraft | null>(null);
  const [status, setStatus] = useState<AssignmentStatus>("active");
  const [editing, setEditing] = useState(searchParams.get("edit") === "1");
  const editingRef = useRef(editing);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [confirmHandledOpen, setConfirmHandledOpen] = useState(false);
  const [confirmActivateOpen, setConfirmActivateOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    editingRef.current = editing;
  }, [editing]);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;
    let relatedLoaded = false;

    const unsubscribe = subscribeToAssignment(
      user.uid,
      assignmentId,
      (nextAssignment) => {
        if (cancelled) {
          return;
        }

        if (!nextAssignment) {
          setAssignment(null);
          setError("This assignment could not be found.");
          setLoading(false);
          return;
        }

        setAssignment(nextAssignment);
        setError(null);
        setDraft((current) =>
          !current || !editingRef.current ? draftFromAssignment(nextAssignment) : current,
        );
        setStatus((current) =>
          !relatedLoaded || !editingRef.current ? nextAssignment.status : current,
        );

        if (relatedLoaded) {
          setLoading(false);
          return;
        }

        relatedLoaded = true;

        void Promise.all([
          getClient(user.uid, nextAssignment.clientId),
          getProduct(user.uid, nextAssignment.productId),
        ])
          .then(([nextClient, nextProduct]) => {
            if (cancelled) {
              return;
            }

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
      },
      (loadError) => {
        if (!cancelled) {
          setError(getFirestoreErrorMessage(loadError));
          setLoading(false);
        }
      },
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [assignmentId, user]);

  async function save(nextStatus = status) {
    if (!user || !assignment || !draft) {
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
      setConfirmActivateOpen(false);
      notify(
        "success",
        nextStatus === "discontinued"
          ? "Order archived."
          : nextStatus === "active" && assignment.status !== "active"
            ? "Order activated."
            : "Assignment updated.",
      );
    } catch (saveError) {
      setError(getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function requestActivate() {
    if (!user || !assignment) {
      return;
    }

    setError(null);

    try {
      const existing = await listAssignments(user.uid);

      if (hasActiveDuplicate(existing, assignment.clientId, assignment.productId, assignment.id)) {
        setConfirmActivateOpen(true);
        return;
      }

      await save("active");
    } catch (activateError) {
      setError(getFirestoreErrorMessage(activateError));
    }
  }

  async function markRefillHandled() {
    if (!user || !assignment) {
      return;
    }

    setResolving(true);
    setError(null);

    try {
      const clientName = client
        ? getClientFullName(client.firstName, client.lastName)
        : "an unavailable client";
      await resolveReorderRequest(
        user.uid,
        assignment.id,
        clientName,
        assignment.productSnapshot.name,
      );
      setConfirmHandledOpen(false);
      notify("success", "Order archived.");
      router.push("/products?orders=archived");
    } catch (resolveError) {
      setError(getFirestoreErrorMessage(resolveError));
    } finally {
      setResolving(false);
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
          <Button
            variant="secondary"
            onClick={() => {
              if (editing) {
                setDraft(draftFromAssignment(assignment));
                setStatus(assignment.status);
                setError(null);
              }
              setEditing((current) => !current);
            }}
          >
            {editing ? "Cancel edit" : "Edit assignment"}
          </Button>
          {assignment.status === "active" ? (
            <Button variant="secondary" onClick={() => void save("discontinued")} disabled={saving}>
              Archive
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => void requestActivate()} disabled={saving}>
              Activate
            </Button>
          )}
        </div>
      </div>

      {assignment.reorderRequested ? (
        <div className="rounded-2xl border border-refill-border bg-refill-bg px-4 py-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-2">
              <RefillRequestedBadge requestedAt={assignment.reorderRequestedAt} />
              <p className="text-sm text-foreground">
                {clientName} requested a refill of {assignment.productSnapshot.name} on{" "}
                {formatShortDate(assignment.reorderRequestedAt)}.
              </p>
            </div>
            <Button onClick={() => setConfirmHandledOpen(true)} disabled={resolving}>
              Mark as handled
            </Button>
          </div>
        </div>
      ) : assignment.reorderRequestedAt ? (
        <div className="rounded-2xl border border-border bg-card px-4 py-4">
          <p className="text-sm text-foreground">This order is in the archived orders list.</p>
          <Link href="/products?orders=archived" className="mt-2 inline-block text-sm text-accent-secondary hover:text-foreground">
            View archived orders
          </Link>
        </div>
      ) : null}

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
              {status === "completed" ? <option value="completed">Completed</option> : null}
              <option value="discontinued">Archived Orders</option>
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
                <p className="text-sm text-foreground capitalize">
                  {event.type === "discontinued" ? "Archived Orders" : event.type.replaceAll("_", " ")}
                </p>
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

      <ConfirmDialog
        open={confirmHandledOpen}
        title="Mark refill as handled"
        description={`This clears the refill request for ${assignment.productSnapshot.name}. The client can request another refill later.`}
        confirmLabel="Mark as handled"
        confirmVariant="primary"
        busy={resolving}
        onConfirm={() => void markRefillHandled()}
        onClose={() => setConfirmHandledOpen(false)}
      />

      <ConfirmDialog
        open={confirmActivateOpen}
        title="Activate anyway?"
        description={`${assignment.productSnapshot.name} already has an active assignment for this client. Activating this order will create another active assignment.`}
        confirmLabel="Activate"
        confirmVariant="primary"
        busy={saving}
        onConfirm={() => void save("active")}
        onClose={() => setConfirmActivateOpen(false)}
      />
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
