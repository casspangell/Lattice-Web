"use client";

import { useRouter } from "next/navigation";
import { ClientActionsMenu } from "@/components/clients/ClientActionsMenu";
import { StatusBadge } from "@/components/clients/StatusBadge";
import { Card } from "@/components/ui/Card";
import { formatShortDate, getClientFullName } from "@/lib/utils";
import type { Client } from "@/types";

type ClientDirectoryProps = {
  clients: Client[];
  onEdit: (client: Client) => void;
  onArchive: (client: Client) => void;
  onRestore: (client: Client) => void;
  onDelete: (client: Client) => void;
};

export function ClientDirectory({
  clients,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: ClientDirectoryProps) {
  const router = useRouter();

  return (
    <>
      <div className="relative z-10 hidden overflow-visible rounded-2xl border border-border bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Email</th>
              <th className="px-4 py-3 font-medium">Phone</th>
              <th className="px-4 py-3 font-medium">Date added</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {clients.map((client) => (
              <tr
                key={client.id}
                className="relative z-0 cursor-pointer border-b border-border last:border-b-0 hover:bg-background/60 has-[[data-menu-open=true]]:z-50"
                onClick={() => router.push(`/clients/${client.id}`)}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {getClientFullName(client.firstName, client.lastName)}
                </td>
                <td className="px-4 py-3 text-muted">{client.email || "—"}</td>
                <td className="px-4 py-3 text-muted">{client.phone || "—"}</td>
                <td className="px-4 py-3 text-muted">{formatShortDate(client.createdAt)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={client.status} />
                </td>
                <td className="relative z-10 px-4 py-3" onClick={(event) => event.stopPropagation()}>
                  <ClientActionsMenu
                    client={client}
                    onEdit={onEdit}
                    onArchive={onArchive}
                    onRestore={onRestore}
                    onDelete={onDelete}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-3 md:hidden">
        {clients.map((client) => (
          <Card
            key={client.id}
            className="cursor-pointer"
            onClick={() => router.push(`/clients/${client.id}`)}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">
                  {getClientFullName(client.firstName, client.lastName)}
                </p>
                <p className="mt-1 text-sm text-muted">{client.email || "No email"}</p>
                <p className="mt-1 text-sm text-muted">{client.phone || "No phone"}</p>
                <p className="mt-2 text-xs text-muted">Added {formatShortDate(client.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-3" onClick={(event) => event.stopPropagation()}>
                <StatusBadge status={client.status} />
                <ClientActionsMenu
                  client={client}
                  onEdit={onEdit}
                  onArchive={onArchive}
                  onRestore={onRestore}
                  onDelete={onDelete}
                />
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
