"use client";

import { useMemo, useState } from "react";
import { History, UserPlus, Users } from "lucide-react";
import { ClientDirectory } from "@/components/clients/ClientDirectory";
import { ClientForm } from "@/components/clients/ClientForm";
import { StatCard } from "@/components/dashboard/StatCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { TableFlash } from "@/components/ui/TableFlash";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useTableFlash } from "@/hooks/useTableFlash";
import {
  archiveClient,
  createClient,
  deleteClient,
  restoreClient,
  updateClient,
} from "@/lib/clients";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { getClientFullName } from "@/lib/utils";
import type { Client, ClientInput } from "@/types";

type StatusFilter = "all" | "active" | "inactive" | "archived";
type SortOption = "name-asc" | "name-desc" | "date-desc" | "date-asc";

export default function ClientsPage() {
  const { user } = useAuth();
  const { clients, loading, error } = useClients(user?.uid);
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("name-asc");
  const { flashKey, flashTable } = useTableFlash();
  const [formOpen, setFormOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [archivingClient, setArchivingClient] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);

  const query = search.trim().toLowerCase();

  const visibleClients = useMemo(() => {
    return clients
      .filter((client) => {
        if (statusFilter === "all") {
          return client.status !== "archived";
        }

        return client.status === statusFilter;
      })
      .filter((client) => {
        if (!query) {
          return true;
        }

        return [client.firstName, client.lastName, client.email]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((left, right) => {
        if (sort === "name-asc" || sort === "name-desc") {
          const comparison = getClientFullName(left.firstName, left.lastName).localeCompare(
            getClientFullName(right.firstName, right.lastName),
          );
          return sort === "name-asc" ? comparison : -comparison;
        }

        const leftTime = left.createdAt?.getTime() ?? 0;
        const rightTime = right.createdAt?.getTime() ?? 0;
        return sort === "date-desc" ? rightTime - leftTime : leftTime - rightTime;
      });
  }, [clients, query, sort, statusFilter]);

  const pastClients = useMemo(() => {
    return clients
      .filter((client) => client.status === "archived")
      .filter((client) => {
        if (!query) {
          return true;
        }

        return [client.firstName, client.lastName, client.email]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((left, right) => (right.updatedAt?.getTime() ?? 0) - (left.updatedAt?.getTime() ?? 0));
  }, [clients, query]);

  const totalClients = clients.filter((client) => client.status !== "archived").length;
  const activeClients = clients.filter((client) => client.status === "active").length;

  async function handleCreate(input: ClientInput) {
    if (!user) {
      return;
    }

    setSaving(true);

    try {
      await createClient(user.uid, input);
      setFormOpen(false);
      notify("success", "Client added.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(input: ClientInput) {
    if (!user || !editingClient) {
      return;
    }

    setSaving(true);

    try {
      await updateClient(user.uid, editingClient.id, input);
      setEditingClient(null);
      notify("success", "Client updated.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!user || !archivingClient) {
      return;
    }

    setSaving(true);

    try {
      await archiveClient(user.uid, archivingClient.id);
      setArchivingClient(null);
      notify("success", "Client archived.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore(client: Client) {
    if (!user) {
      return;
    }

    try {
      await restoreClient(user.uid, client.id);
      notify("success", "Client restored.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    }
  }

  async function handleDelete() {
    if (!user || !deletingClient) {
      return;
    }

    setSaving(true);

    try {
      await deleteClient(user.uid, deletingClient.id);
      setDeletingClient(null);
      notify("success", "Client deleted.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Clients</h2>
          <p className="mt-2 text-sm text-muted">
            Search, filter, and manage the people in your workspace.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <UserPlus className="h-4 w-4" />
          Add Client
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Total Clients" value={totalClients} icon={Users} loading={loading} />
        <StatCard label="Active Clients" value={activeClients} icon={UserPlus} loading={loading} />
      </section>

      <div className="grid gap-3 lg:grid-cols-[1fr_180px_200px]">
        <Input
          label="Search"
          name="search"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            flashTable();
          }}
          placeholder="Search by name or email"
        />
        <Select
          label="Status"
          name="statusFilter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as StatusFilter);
            flashTable();
          }}
        >
          <option value="all">All current</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="archived">Archived</option>
        </Select>
        <Select
          label="Sort"
          name="sort"
          value={sort}
          onChange={(event) => {
            const nextSort = event.target.value as SortOption;
            if (nextSort === sort) {
              return;
            }

            setSort(nextSort);
            flashTable();
          }}
        >
          <option value="name-asc">Name A-Z</option>
          <option value="name-desc">Name Z-A</option>
          <option value="date-desc">Newest first</option>
          <option value="date-asc">Oldest first</option>
        </Select>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <Spinner label="Loading clients" /> : null}

      {!loading && visibleClients.length === 0 ? (
        <EmptyState
          icon={Users}
          title={clients.length === 0 ? "No clients yet" : "No matching clients"}
          description={
            clients.length === 0
              ? "Add your first client to start building the directory."
              : "Try a different search term or status filter."
          }
        />
      ) : null}

      {!loading && visibleClients.length > 0 ? (
        <TableFlash flashKey={flashKey}>
          <ClientDirectory
            clients={visibleClients}
            onEdit={setEditingClient}
            onArchive={setArchivingClient}
            onRestore={handleRestore}
            onDelete={setDeletingClient}
          />
        </TableFlash>
      ) : null}

      {!loading && statusFilter !== "archived" ? (
        <div>
          <h3 className="mb-3 text-base font-semibold text-foreground">History</h3>
          {pastClients.length === 0 ? (
            <EmptyState
              icon={History}
              title={query ? "No matching past clients" : "No past clients yet"}
              description={
                query
                  ? "Try a different search term to find an archived client."
                  : "Archived clients will appear here. Their profiles and product history are kept."
              }
            />
          ) : (
            <ClientDirectory
              clients={pastClients}
              onEdit={setEditingClient}
              onArchive={setArchivingClient}
              onRestore={handleRestore}
              onDelete={setDeletingClient}
            />
          )}
        </div>
      ) : null}

      <Modal
        open={formOpen}
        title="Add Client"
        description="Create a client profile in your workspace."
        onClose={() => setFormOpen(false)}
      >
        <ClientForm
          submitLabel="Add Client"
          busy={saving}
          onSubmit={handleCreate}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={Boolean(editingClient)}
        title="Edit Client"
        description="Update this client's details and status."
        onClose={() => setEditingClient(null)}
      >
        {editingClient ? (
          <ClientForm
            key={editingClient.id}
            initialClient={editingClient}
            submitLabel="Save changes"
            busy={saving}
            onSubmit={handleUpdate}
            onCancel={() => setEditingClient(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(archivingClient)}
        title="Archive client"
        description={
          archivingClient
            ? `${getClientFullName(archivingClient.firstName, archivingClient.lastName)} will be removed from the current directory. Their information and history will be kept.`
            : ""
        }
        confirmLabel="Archive client"
        busy={saving}
        onConfirm={() => void handleArchive()}
        onClose={() => setArchivingClient(null)}
      />

      <ConfirmDialog
        key={deletingClient?.id ?? "delete-client"}
        open={Boolean(deletingClient)}
        title="Delete client"
        description={
          deletingClient
            ? `This will permanently delete ${getClientFullName(deletingClient.firstName, deletingClient.lastName)}. Existing assignments will be kept as historical records. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete client"
        requireAcknowledgement
        busy={saving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeletingClient(null)}
      />
    </div>
  );
}
