"use client";

import { useMemo, useState } from "react";
import { AssignmentConfigForm } from "@/components/assignments/AssignmentConfigForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { Select } from "@/components/ui/Select";
import { TableFlash } from "@/components/ui/TableFlash";
import { useToast } from "@/components/ui/ToastProvider";
import { useTableFlash } from "@/hooks/useTableFlash";
import {
  createAssignments,
  datesAreInvalid,
  draftFromProduct,
  hasActiveDuplicate,
} from "@/lib/assignments";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { getClientFullName } from "@/lib/utils";
import type { Assignment, AssignmentDraft, Client, Product } from "@/types";

type AssignProductFlowProps = {
  open: boolean;
  uid: string;
  clients: Client[];
  products: Product[];
  assignments: Assignment[];
  defaultClientId?: string;
  onClose: () => void;
};

export function AssignProductFlow({
  open,
  uid,
  clients,
  products,
  assignments,
  defaultClientId,
  onClose,
}: AssignProductFlowProps) {
  const { notify } = useToast();
  const [step, setStep] = useState<"select" | "review" | "configure">("select");
  const [clientId, setClientId] = useState(defaultClientId ?? "");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drafts, setDrafts] = useState<AssignmentDraft[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [duplicateOpen, setDuplicateOpen] = useState(false);
  const [riskOpen, setRiskOpen] = useState(false);
  const [allowDuplicate, setAllowDuplicate] = useState(false);
  const { flashKey, flashTable } = useTableFlash();

  const selectedClient = clients.find((client) => client.id === clientId) ?? null;
  const categories = useMemo(
    () => Array.from(new Set(products.map((product) => product.category).filter(Boolean))).sort(),
    [products],
  );

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter((product) => (category === "all" ? true : product.category === category))
      .filter((product) => (query ? product.name.toLowerCase().includes(query) : true));
  }, [category, products, search]);

  const selectedProducts = selectedIds
    .map((productId) => products.find((product) => product.id === productId))
    .filter((product): product is Product => Boolean(product));

  const archivedProducts = products.filter(
    (product) => selectedIds.includes(product.id) && product.status === "archived",
  );

  function resetAndClose() {
    setStep("select");
    setClientId(defaultClientId ?? "");
    setSearch("");
    setCategory("all");
    setSelectedIds([]);
    setDrafts([]);
    setError(null);
    setDuplicateOpen(false);
    setRiskOpen(false);
    setAllowDuplicate(false);
    onClose();
  }

  function toggleProduct(productId: string) {
    setSelectedIds((current) =>
      current.includes(productId) ? current.filter((id) => id !== productId) : [...current, productId],
    );
  }

  function goToReview() {
    if (!clientId) {
      setError("Select a client before assigning products.");
      return;
    }

    if (selectedIds.length === 0) {
      setError("Select at least one product.");
      return;
    }

    setError(null);
    setStep("review");
  }

  function goToConfigure() {
    if (!clientId || selectedProducts.length === 0) {
      setError("Keep at least one product in this assignment.");
      setStep("select");
      return;
    }

    setDrafts(selectedProducts.map((product) => draftFromProduct(clientId, product)));
    setError(null);
    setStep("configure");
  }

  function validateDrafts(): string | null {
    if (drafts.length === 0) {
      return "Keep at least one product in this assignment.";
    }

    for (const draft of drafts) {
      if (!draft.startDate) {
        return `Add a start date for ${draft.productSnapshot.name}.`;
      }

      if (datesAreInvalid(draft.startDate, draft.endDate)) {
        return `The end date for ${draft.productSnapshot.name} cannot be before the start date.`;
      }
    }

    return null;
  }

  async function saveAssignments(allowDuplicate: boolean) {
    if (!selectedClient) {
      return;
    }

    const validationError = validateDrafts();

    if (validationError) {
      setError(validationError);
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await createAssignments(uid, drafts, selectedClient, allowDuplicate);
      notify("success", drafts.length === 1 ? "Product assigned." : "Products assigned.");
      resetAndClose();
    } catch (saveError) {
      setError(getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
      setDuplicateOpen(false);
      setRiskOpen(false);
    }
  }

  function handleSave() {
    const validationError = validateDrafts();

    if (validationError) {
      setError(validationError);
      return;
    }

    const duplicate = drafts.some((draft) =>
      hasActiveDuplicate(assignments, draft.clientId, draft.productId),
    );
    const archivedRisk =
      selectedClient?.status === "archived" || archivedProducts.length > 0;

    if (duplicate) {
      setDuplicateOpen(true);
      return;
    }

    if (archivedRisk) {
      setRiskOpen(true);
      return;
    }

    void saveAssignments(false);
  }

  return (
    <>
      <Modal
        open={open}
        title="Assign Product"
        description={
          step === "select"
            ? "Choose products from the catalog, then review the selection."
            : step === "review"
              ? "Review the selected products before customizing each assignment."
              : "Customize each assignment. Catalog products stay unchanged."
        }
        size="lg"
        onClose={resetAndClose}
      >
        {error ? <div className="mb-4"><Alert tone="error">{error}</Alert></div> : null}

        {step === "select" ? (
          <div className="space-y-4">
            {!defaultClientId ? (
              <Select
                label="Client"
                name="assignmentClient"
                value={clientId}
                onChange={(event) => setClientId(event.target.value)}
              >
                <option value="">Select a client</option>
                {clients
                  .filter((client) => client.status !== "archived" || client.id === clientId)
                  .map((client) => (
                    <option key={client.id} value={client.id}>
                      {getClientFullName(client.firstName, client.lastName)}
                      {client.status === "archived" ? " (archived)" : ""}
                    </option>
                  ))}
              </Select>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
              <Input
                label="Search products"
                name="assignmentSearch"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  flashTable();
                }}
                placeholder="Search by product name"
              />
              <Select
                label="Category"
                name="assignmentCategory"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  flashTable();
                }}
              >
                <option value="all">All categories</option>
                {categories.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </Select>
            </div>

            <TableFlash flashKey={flashKey}>
              <div className="max-h-72 space-y-2 overflow-y-auto">
                {visibleProducts.length === 0 ? (
                  <p className="text-sm text-muted">No matching products.</p>
                ) : (
                  visibleProducts.map((product) => {
                    const selected = selectedIds.includes(product.id);

                    return (
                      <label
                        key={product.id}
                        className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-background px-3 py-3"
                      >
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleProduct(product.id)}
                          className="mt-1 h-4 w-4 accent-accent"
                        />
                        <span className="min-w-0">
                          <span className="block text-sm font-medium text-foreground">
                            {product.name}
                            {product.status === "archived" ? " (archived)" : ""}
                          </span>
                          <span className="mt-1 block text-xs text-muted">
                            {product.category || "No category"}
                            {product.defaultDosage
                              ? ` · Default ${product.defaultDosage} ${product.dosageUnit}`.trim()
                              : ""}
                          </span>
                          <span className="mt-1 block text-sm text-muted">
                            {product.description || "No description"}
                          </span>
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
            </TableFlash>

            {selectedIds.length > 0 ? (
              <p className="text-sm text-muted">
                {selectedIds.length} product{selectedIds.length === 1 ? "" : "s"} selected.
              </p>
            ) : null}

            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={resetAndClose}>
                Cancel
              </Button>
              <Button onClick={goToReview}>Review selection</Button>
            </div>
          </div>
        ) : step === "review" ? (
          <div className="space-y-4">
            <p className="text-sm text-muted">
              {selectedClient
                ? `Assigning to ${getClientFullName(selectedClient.firstName, selectedClient.lastName)}`
                : "Select a client"}
            </p>
            <div className="space-y-2">
              {selectedProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background px-3 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {product.name}
                      {product.status === "archived" ? " (archived)" : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {product.category || "No category"}
                      {product.defaultDosage
                        ? ` · Default ${product.defaultDosage} ${product.dosageUnit}`.trim()
                        : ""}
                    </p>
                    <p className="mt-1 text-sm text-muted">{product.description || "No description"}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSelectedIds((current) => current.filter((id) => id !== product.id))
                    }
                  >
                    Remove
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setStep("select")}>
                Back
              </Button>
              <Button onClick={goToConfigure} disabled={selectedProducts.length === 0}>
                Customize assignments
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {drafts.map((draft) => (
              <div key={draft.productId} className="rounded-2xl border border-border bg-background/40 p-4">
                <div className="mb-4 flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDrafts((current) => current.filter((item) => item.productId !== draft.productId));
                      setSelectedIds((current) => current.filter((id) => id !== draft.productId));
                    }}
                  >
                    Remove
                  </Button>
                </div>
                <AssignmentConfigForm
                  draft={draft}
                  onChange={(nextDraft) =>
                    setDrafts((current) =>
                      current.map((item) => (item.productId === nextDraft.productId ? nextDraft : item)),
                    )
                  }
                />
              </div>
            ))}
            <div className="flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setStep("review")}>
                Back
              </Button>
              <Button onClick={handleSave} disabled={saving}>
                {saving ? "Saving..." : "Save assignments"}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={duplicateOpen}
        title="Duplicate assignment"
        description="One or more selected products already have an active assignment for this client. Create another assignment anyway?"
        confirmLabel="Create another assignment"
        busy={saving}
        onConfirm={() => {
          setAllowDuplicate(true);
          if (selectedClient?.status === "archived" || archivedProducts.length > 0) {
            setDuplicateOpen(false);
            setRiskOpen(true);
            return;
          }

          void saveAssignments(true);
        }}
        onClose={() => setDuplicateOpen(false)}
      />

      <ConfirmDialog
        open={riskOpen}
        title="Confirm assignment"
        description={
          selectedClient?.status === "archived"
            ? "This client is archived. Save the assignment and keep the historical record?"
            : "One or more selected products are archived. Save the assignment using the catalog snapshot?"
        }
        confirmLabel="Save assignment"
        busy={saving}
        onConfirm={() => void saveAssignments(allowDuplicate)}
        onClose={() => setRiskOpen(false)}
      />
    </>
  );
}
