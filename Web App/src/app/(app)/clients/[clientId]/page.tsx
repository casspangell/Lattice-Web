"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AssignProductFlow } from "@/components/assignments/AssignProductFlow";
import { AssignedProducts } from "@/components/clients/AssignedProducts";
import { ClientActivityList } from "@/components/clients/ClientActivityList";
import { ClientProductHistory } from "@/components/clients/ClientProductHistory";
import { ClientForm } from "@/components/clients/ClientForm";
import { StatusBadge } from "@/components/clients/StatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/ToastProvider";
import { useAssignments } from "@/hooks/useAssignments";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useProducts } from "@/hooks/useProducts";
import { draftFromAssignment, hasActiveDuplicate, updateAssignment } from "@/lib/assignments";
import {
  archiveClient,
  deleteClient,
  getClient,
  restoreClient,
  updateClient,
  updateClientNotes,
} from "@/lib/clients";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { getClientActivity } from "@/lib/firestore";
import { formatShortDate, getClientFullName } from "@/lib/utils";
import type { ActivityItem, Assignment, Client, ClientInput } from "@/types";

export default function ClientProfilePage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = use(params);
  const { user } = useAuth();
  const { clients } = useClients(user?.uid);
  const { products } = useProducts(user?.uid);
  const { assignments } = useAssignments(user?.uid);
  const router = useRouter();
  const { notify } = useToast();
  const [client, setClient] = useState<Client | null>(null);
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [historyBusy, setHistoryBusy] = useState(false);
  const [activateTarget, setActivateTarget] = useState<Assignment | null>(null);
  const [activateDuplicateOpen, setActivateDuplicateOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    Promise.all([getClient(user.uid, clientId), getClientActivity(user.uid, clientId)])
      .then(([nextClient, nextActivity]) => {
        if (cancelled) {
          return;
        }

        setClient(nextClient);
        setNotes(nextClient?.notes ?? "");
        setActivity(nextActivity);
        setError(nextClient ? null : "This client could not be found.");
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
  }, [clientId, user]);

  async function reload() {
    if (!user) {
      return;
    }

    const [nextClient, nextActivity] = await Promise.all([
      getClient(user.uid, clientId),
      getClientActivity(user.uid, clientId),
    ]);
    setClient(nextClient);
    setNotes(nextClient?.notes ?? "");
    setActivity(nextActivity);
  }

  async function handleUpdate(input: ClientInput) {
    if (!user || !client) {
      return;
    }

    setSaving(true);

    try {
      await updateClient(user.uid, client.id, input);
      await reload();
      setEditOpen(false);
      notify("success", "Client updated.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleNotesSave() {
    if (!user || !client) {
      return;
    }

    setSaving(true);

    try {
      await updateClientNotes(user.uid, client.id, notes);
      await reload();
      notify("success", "Notes saved.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!user || !client) {
      return;
    }

    setSaving(true);

    try {
      await archiveClient(user.uid, client.id);
      setArchiveOpen(false);
      notify("success", "Client archived.");
      router.push("/clients");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore() {
    if (!user || !client) {
      return;
    }

    setSaving(true);

    try {
      await restoreClient(user.uid, client.id);
      await reload();
      notify("success", "Client restored.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!user || !client) {
      return;
    }

    setSaving(true);

    try {
      await deleteClient(user.uid, client.id);
      setDeleteOpen(false);
      notify("success", "Client deleted.");
      router.push("/clients");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading client" />;
  }

  if (error || !client) {
    return (
      <div className="space-y-4">
        <Alert tone="error">{error ?? "This client could not be found."}</Alert>
        <Link href="/clients" className="text-sm text-accent-secondary">
          Back to clients
        </Link>
      </div>
    );
  }

  const fullName = getClientFullName(client.firstName, client.lastName);
  const clientAssignments = assignments.filter((assignment) => assignment.clientId === client.id);

  async function updateAssignmentStatus(assignment: Assignment, status: Assignment["status"]) {
    if (!user) {
      return;
    }

    try {
      await updateAssignment(user.uid, assignment.id, draftFromAssignment(assignment), status, fullName);
      await reload();
      notify("success", status === "active" ? "Order activated." : "Order archived.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    }
  }

  async function makeHistoryAssignmentActive(assignment: Assignment) {
    if (!user) {
      return false;
    }

    setHistoryBusy(true);

    try {
      await updateAssignment(user.uid, assignment.id, draftFromAssignment(assignment), "active", fullName);
      await reload();
      notify("success", "Order activated.");
      return true;
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
      return false;
    } finally {
      setHistoryBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/clients"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to clients
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold text-foreground">{fullName}</h2>
            <StatusBadge status={client.status} />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {client.status !== "archived" ? (
            <Button onClick={() => setAssignOpen(true)}>Assign Product</Button>
          ) : null}
          {client.status !== "archived" ? (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          ) : (
            <Button variant="restore" onClick={() => void handleRestore()} disabled={saving}>
              Restore
            </Button>
          )}
          {client.status !== "archived" ? (
            <Button variant="secondary" onClick={() => setArchiveOpen(true)}>
              Archive
            </Button>
          ) : null}
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.1fr_0.9fr]">
        <Card className="space-y-4">
          <h3 className="text-base font-semibold text-foreground">Personal information</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Name</p>
              <p className="mt-1 text-sm text-foreground">{fullName}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Status</p>
              <p className="mt-1 text-sm text-foreground capitalize">{client.status}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Email</p>
              <p className="mt-1 text-sm text-foreground">{client.email || "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Phone</p>
              <p className="mt-1 text-sm text-foreground">{client.phone || "—"}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Date added</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(client.createdAt)}</p>
            </div>
            <div>
              <p className="text-xs uppercase tracking-[0.16em] text-muted">Last updated</p>
              <p className="mt-1 text-sm text-foreground">{formatShortDate(client.updatedAt)}</p>
            </div>
          </div>
        </Card>

        <Card className="space-y-4">
          <h3 className="text-base font-semibold text-foreground">Notes</h3>
          <Textarea
            label="General notes"
            name="notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
          />
          <Button onClick={() => void handleNotesSave()} disabled={saving}>
            {saving ? "Saving..." : "Save notes"}
          </Button>
        </Card>
      </div>

      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-foreground">Assigned products</h3>
          {client.status !== "archived" ? (
            <Button variant="secondary" onClick={() => setAssignOpen(true)}>
              Assign Product
            </Button>
          ) : null}
        </div>
        <AssignedProducts
          assignments={clientAssignments}
          onArchive={(assignment) => void updateAssignmentStatus(assignment, "discontinued")}
          onActivate={(assignment) => {
            if (hasActiveDuplicate(clientAssignments, assignment.clientId, assignment.productId, assignment.id)) {
              setActivateTarget(assignment);
              setActivateDuplicateOpen(true);
              return;
            }

            void updateAssignmentStatus(assignment, "active");
          }}
        />
      </div>

      <div>
        <h3 className="mb-3 text-base font-semibold text-foreground">History</h3>
        <ClientProductHistory
          assignments={clientAssignments}
          onMakeActive={makeHistoryAssignmentActive}
          busy={historyBusy}
        />
      </div>

      <ClientActivityList items={activity} />

      <Modal
        open={editOpen}
        title="Edit Client"
        description="Update this client's details and status."
        onClose={() => setEditOpen(false)}
      >
        <ClientForm
          key={client.updatedAt?.toISOString() ?? client.id}
          initialClient={client}
          submitLabel="Save changes"
          busy={saving}
          onSubmit={handleUpdate}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      {user && client.status !== "archived" ? (
        <AssignProductFlow
          open={assignOpen}
          uid={user.uid}
          clients={clients}
          products={products}
          assignments={assignments}
          defaultClientId={client.id}
          onClose={() => {
            setAssignOpen(false);
            void reload();
          }}
        />
      ) : null}

      <ConfirmDialog
        open={archiveOpen}
        title="Archive client"
        description={`${fullName} will be removed from the current directory. Their information and history will be kept.`}
        confirmLabel="Archive client"
        busy={saving}
        onConfirm={() => void handleArchive()}
        onClose={() => setArchiveOpen(false)}
      />

      <ConfirmDialog
        key={deleteOpen ? `delete-${client.id}` : "delete-closed"}
        open={deleteOpen}
        title="Delete client"
        description={`This will permanently delete ${fullName}. Existing assignments will be kept as historical records. This cannot be undone.`}
        confirmLabel="Delete client"
        requireAcknowledgement
        busy={saving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteOpen(false)}
      />

      <ConfirmDialog
        open={activateDuplicateOpen}
        title="Activate anyway?"
        description={`${activateTarget?.productSnapshot.name ?? "This product"} already has an active assignment for this client. Activating this order will create another active assignment.`}
        confirmLabel="Activate"
        confirmVariant="primary"
        busy={historyBusy}
        onConfirm={() => {
          if (!activateTarget) {
            return;
          }

          void updateAssignmentStatus(activateTarget, "active");
          setActivateDuplicateOpen(false);
          setActivateTarget(null);
        }}
        onClose={() => {
          setActivateDuplicateOpen(false);
          setActivateTarget(null);
        }}
      />
    </div>
  );
}
