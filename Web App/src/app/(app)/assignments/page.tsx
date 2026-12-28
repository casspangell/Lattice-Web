"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ClipboardList } from "lucide-react";
import { AssignProductFlow } from "@/components/assignments/AssignProductFlow";
import { AssignmentStatusBadge } from "@/components/assignments/AssignmentStatusBadge";
import { RefillRequestedBadge } from "@/components/assignments/RefillRequestedBadge";
import { StatCard } from "@/components/dashboard/StatCard";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Spinner } from "@/components/ui/Spinner";
import { TableFlash } from "@/components/ui/TableFlash";
import { useAssignments } from "@/hooks/useAssignments";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useProducts } from "@/hooks/useProducts";
import { useTableFlash } from "@/hooks/useTableFlash";
import { parseDateInput } from "@/lib/assignments";
import { formatShortDate, getClientFullName } from "@/lib/utils";
import type { AssignmentStatus } from "@/types";

type StatusFilter = "all" | AssignmentStatus;
type RefillFilter = "all" | "requested";

function AssignmentsPageContent() {
  const { user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { clients } = useClients(user?.uid);
  const { products } = useProducts(user?.uid);
  const { assignments, loading, error } = useAssignments(user?.uid);
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState("all");
  const [productFilter, setProductFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [refillFilter, setRefillFilter] = useState<RefillFilter>(
    searchParams.get("refill") === "1" ? "requested" : "all",
  );
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const { flashKey, flashTable } = useTableFlash();

  const clientNames = useMemo(() => {
    return Object.fromEntries(
      clients.map((client) => [client.id, getClientFullName(client.firstName, client.lastName)]),
    );
  }, [clients]);

  const productOptions = useMemo(() => {
    const options = new Map(products.map((product) => [product.id, product.name]));

    for (const assignment of assignments) {
      if (!options.has(assignment.productId)) {
        options.set(assignment.productId, `${assignment.productSnapshot.name} (unavailable)`);
      }
    }

    return Array.from(options.entries()).sort((left, right) => left[1].localeCompare(right[1]));
  }, [assignments, products]);

  const dateRangeInvalid = Boolean(startDate && endDate && endDate < startDate);

  const visibleAssignments = useMemo(() => {
    const query = search.trim().toLowerCase();
    const start = startDate ? parseDateInput(startDate)?.getTime() ?? null : null;
    const end = endDate ? parseDateInput(endDate)?.getTime() ?? null : null;

    if (dateRangeInvalid) {
      return [];
    }

    return assignments.filter((assignment) => {
      const clientName = clientNames[assignment.clientId] ?? "Unavailable client";
      const productName = assignment.productSnapshot.name;
      const matchesSearch = query
        ? `${clientName} ${productName} ${assignment.dosage} ${assignment.frequency}`.toLowerCase().includes(query)
        : true;
      const matchesClient = clientFilter === "all" || assignment.clientId === clientFilter;
      const matchesProduct = productFilter === "all" || assignment.productId === productFilter;
      const matchesStatus = statusFilter === "all" || assignment.status === statusFilter;
      const matchesRefill = refillFilter === "all" || assignment.reorderRequested;
      const assignmentStart = assignment.startDate?.getTime() ?? 0;
      const matchesStart = start === null || assignmentStart >= start;
      const matchesEnd = end === null || assignmentStart <= end;

      return (
        matchesSearch &&
        matchesClient &&
        matchesProduct &&
        matchesStatus &&
        matchesRefill &&
        matchesStart &&
        matchesEnd
      );
    }).sort((left, right) => Number(right.reorderRequested) - Number(left.reorderRequested));
  }, [
    assignments,
    clientFilter,
    clientNames,
    dateRangeInvalid,
    endDate,
    productFilter,
    refillFilter,
    search,
    startDate,
    statusFilter,
  ]);

  const totalAssignments = assignments.length;
  const activeAssignments = assignments.filter((assignment) => assignment.status === "active").length;
  const completedAssignments = assignments.filter((assignment) => assignment.status === "completed").length;
  const discontinuedAssignments = assignments.filter((assignment) => assignment.status === "discontinued").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-foreground">Assignments</h2>
          <p className="mt-2 text-sm text-muted">
            Review every client assignment. Custom dosage stays on the assignment record.
          </p>
        </div>
        <Button onClick={() => setAssignOpen(true)}>Assign Product</Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Assignments" value={totalAssignments} icon={ClipboardList} loading={loading} />
        <StatCard label="Active Assignments" value={activeAssignments} icon={ClipboardList} loading={loading} />
        <StatCard label="Completed Assignments" value={completedAssignments} icon={ClipboardList} loading={loading} />
        <StatCard
          label="Archived Orders"
          value={discontinuedAssignments}
          icon={ClipboardList}
          loading={loading}
        />
      </section>

      <div className="grid gap-3 lg:grid-cols-3">
        <Input
          label="Search"
          name="assignmentSearch"
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            flashTable();
          }}
          placeholder="Search by client, product, dosage, or frequency"
        />
        <Select
          label="Client"
          name="clientFilter"
          value={clientFilter}
          onChange={(event) => {
            setClientFilter(event.target.value);
            flashTable();
          }}
        >
          <option value="all">All clients</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>
              {getClientFullName(client.firstName, client.lastName)}
            </option>
          ))}
        </Select>
        <Select
          label="Product"
          name="productFilter"
          value={productFilter}
          onChange={(event) => {
            setProductFilter(event.target.value);
            flashTable();
          }}
        >
          <option value="all">All products</option>
          {productOptions.map(([productId, productName]) => (
            <option key={productId} value={productId}>
              {productName}
            </option>
          ))}
        </Select>
        <Select
          label="Status"
          name="statusFilter"
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value as StatusFilter);
            flashTable();
          }}
        >
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="discontinued">Archived Orders</option>
        </Select>
        <Select
          label="Refill"
          name="refillFilter"
          value={refillFilter}
          onChange={(event) => {
            setRefillFilter(event.target.value as RefillFilter);
            flashTable();
          }}
        >
          <option value="all">All assignments</option>
          <option value="requested">Refill requested</option>
        </Select>
        <Input
          label="Start date from"
          name="startDate"
          type="date"
          value={startDate}
          onChange={(event) => {
            setStartDate(event.target.value);
            flashTable();
          }}
        />
        <Input
          label="Start date to"
          name="endDate"
          type="date"
          value={endDate}
          onChange={(event) => {
            setEndDate(event.target.value);
            flashTable();
          }}
        />
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {dateRangeInvalid ? <Alert tone="error">The end of the date range cannot be before the start.</Alert> : null}
      {loading ? <Spinner label="Loading assignments" /> : null}

      {!loading && visibleAssignments.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title={assignments.length === 0 ? "No assignments yet" : "No matching assignments"}
          description={
            assignments.length === 0
              ? "Assign a catalog product to a client to start tracking dosage and status."
              : "Try a different search, client, product, status, refill, or date range."
          }
        />
      ) : null}

      {!loading && visibleAssignments.length > 0 ? (
        <TableFlash flashKey={flashKey}>
          <div className="hidden overflow-hidden rounded-2xl border border-border bg-card md:block">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Client</th>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Dosage</th>
                  <th className="px-4 py-3 font-medium">Frequency</th>
                  <th className="px-4 py-3 font-medium">Start date</th>
                  <th className="px-4 py-3 font-medium">End date</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {visibleAssignments.map((assignment) => (
                  <tr
                    key={assignment.id}
                    className="cursor-pointer border-b border-border last:border-b-0 hover:bg-background/60"
                    onClick={() => router.push(`/assignments/${assignment.id}`)}
                  >
                    <td className="px-4 py-3 text-foreground">
                      {clientNames[assignment.clientId] ?? "Unavailable client"}
                    </td>
                    <td className="px-4 py-3 text-muted">
                      <div className="flex flex-col items-start gap-2">
                        <span>{assignment.productSnapshot.name}</span>
                        {assignment.reorderRequested ? (
                          <RefillRequestedBadge requestedAt={assignment.reorderRequestedAt} />
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">
                      {[assignment.dosage, assignment.dosageUnit].filter(Boolean).join(" ") || "—"}
                    </td>
                    <td className="px-4 py-3 text-muted">{assignment.frequency || "—"}</td>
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
            {visibleAssignments.map((assignment) => (
              <button
                key={assignment.id}
                type="button"
                className="rounded-2xl border border-border bg-card p-4 text-left"
                onClick={() => router.push(`/assignments/${assignment.id}`)}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-foreground">{assignment.productSnapshot.name}</p>
                    <p className="mt-1 text-sm text-muted">
                      {clientNames[assignment.clientId] ?? "Unavailable client"}
                    </p>
                  </div>
                  <AssignmentStatusBadge status={assignment.status} />
                </div>
                {assignment.reorderRequested ? (
                  <div className="mt-3">
                    <RefillRequestedBadge requestedAt={assignment.reorderRequestedAt} />
                  </div>
                ) : null}
              </button>
            ))}
          </div>
        </TableFlash>
      ) : null}

      {user ? (
        <AssignProductFlow
          open={assignOpen}
          uid={user.uid}
          clients={clients}
          products={products}
          assignments={assignments}
          onClose={() => setAssignOpen(false)}
        />
      ) : null}
    </div>
  );
}

export default function AssignmentsPage() {
  return (
    <Suspense fallback={<Spinner label="Loading assignments" />}>
      <AssignmentsPageContent />
    </Suspense>
  );
}
