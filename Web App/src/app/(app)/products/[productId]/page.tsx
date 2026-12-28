"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { StatusBadge } from "@/components/clients/StatusBadge";
import { ProductForm } from "@/components/products/ProductForm";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { Spinner } from "@/components/ui/Spinner";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import { PRODUCT_FIELD_DEFINITIONS, PRODUCT_FIELD_GROUPS, isValidHttpUrl } from "@/lib/productFields";
import {
  archiveProduct,
  deleteProduct,
  getProduct,
  restoreProduct,
  setProductStatus,
  updateProduct,
} from "@/lib/products";
import { getFirestoreErrorMessage } from "@/lib/errors";
import { formatShortDate } from "@/lib/utils";
import type { Product, ProductInput } from "@/types";

export default function ProductProfilePage({
  params,
}: {
  params: Promise<{ productId: string }>;
}) {
  const { productId } = use(params);
  const { user } = useAuth();
  const router = useRouter();
  const { notify } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (!user) {
      return;
    }

    let cancelled = false;

    getProduct(user.uid, productId)
      .then((nextProduct) => {
        if (cancelled) {
          return;
        }

        setProduct(nextProduct);
        setError(nextProduct ? null : "This product could not be found.");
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
  }, [productId, user]);

  async function reload() {
    if (!user) {
      return;
    }

    const nextProduct = await getProduct(user.uid, productId);
    setProduct(nextProduct);
  }

  async function handleUpdate(input: ProductInput) {
    if (!user || !product) {
      return;
    }

    setSaving(true);

    try {
      await updateProduct(user.uid, product.id, input);
      await reload();
      setEditOpen(false);
      notify("success", "Product updated.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!user || !product) {
      return;
    }

    setSaving(true);

    try {
      await archiveProduct(user.uid, product.id);
      setArchiveOpen(false);
      notify("success", "Product archived.");
      router.push("/products");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusToggle() {
    if (!user || !product || product.status === "archived") {
      return;
    }

    const nextStatus = product.status === "active" ? "inactive" : "active";
    setSaving(true);

    try {
      await setProductStatus(user.uid, product.id, nextStatus);
      await reload();
      notify("success", nextStatus === "active" ? "Product marked active." : "Product marked inactive.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore() {
    if (!user || !product) {
      return;
    }

    setSaving(true);

    try {
      await restoreProduct(user.uid, product.id);
      await reload();
      notify("success", "Product restored.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!user || !product) {
      return;
    }

    setSaving(true);

    try {
      await deleteProduct(user.uid, product.id);
      setDeleteOpen(false);
      notify("success", "Product deleted.");
      router.push("/products");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <Spinner label="Loading product" />;
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <Alert tone="error">{error ?? "This product could not be found."}</Alert>
        <Link href="/products" className="text-sm text-accent-secondary">
          Back to catalog
        </Link>
      </div>
    );
  }

  const visibleGroups = PRODUCT_FIELD_GROUPS.map((group) => ({
    ...group,
    fields: group.fields.filter((field) => product.selectedFields.includes(field.key)),
  })).filter((group) => group.fields.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link
            href="/products"
            className="mb-3 inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to catalog
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-2xl font-semibold text-foreground">{product.name}</h2>
            {product.status === "archived" ? (
              <StatusBadge status={product.status} />
            ) : (
              <button
                type="button"
                onClick={() => void handleStatusToggle()}
                disabled={saving}
                className="rounded-full disabled:cursor-not-allowed disabled:opacity-60"
                aria-label={product.status === "active" ? "Mark product inactive" : "Mark product active"}
                title={product.status === "active" ? "Mark inactive" : "Mark active"}
              >
                <StatusBadge status={product.status} />
              </button>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {product.status !== "archived" ? (
            <Button variant="secondary" onClick={() => setEditOpen(true)}>
              Edit
            </Button>
          ) : (
            <Button variant="restore" onClick={() => void handleRestore()} disabled={saving}>
              Restore
            </Button>
          )}
          {product.status !== "archived" ? (
            <Button variant="secondary" onClick={() => setArchiveOpen(true)}>
              Archive
            </Button>
          ) : null}
          <Button variant="danger" onClick={() => setDeleteOpen(true)}>
            Delete
          </Button>
        </div>
      </div>

      <Card className="space-y-4">
        <h3 className="text-base font-semibold text-foreground">Product details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Name</p>
            <p className="mt-1 text-sm text-foreground">{product.name}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Category</p>
            <p className="mt-1 text-sm text-foreground">{product.category || "—"}</p>
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Description</p>
            <p className="mt-1 text-sm text-foreground">{product.description || "—"}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Date added</p>
            <p className="mt-1 text-sm text-foreground">{formatShortDate(product.createdAt)}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted">Last updated</p>
            <p className="mt-1 text-sm text-foreground">{formatShortDate(product.updatedAt)}</p>
          </div>
        </div>
      </Card>

      {product.imageUrl && product.selectedFields.includes("imageUrl") && isValidHttpUrl(product.imageUrl) ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={product.imageUrl}
          alt={product.name}
          className="h-40 w-40 rounded-2xl border border-border object-cover"
        />
      ) : null}

      {visibleGroups.map((group) => (
        <Card key={group.id} className="space-y-4">
          <h3 className="text-base font-semibold text-foreground">{group.label}</h3>
          {group.id === "usage-information" ? (
            <p className="text-sm text-muted">
              These are catalog defaults. Future client assignments can use different dosage values
              without changing this product.
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            {group.fields.map((field) => (
              <div key={field.key} className={field.kind === "textarea" ? "sm:col-span-2" : undefined}>
                <p className="text-xs uppercase tracking-[0.16em] text-muted">
                  {PRODUCT_FIELD_DEFINITIONS[field.key].label}
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                  {product[field.key] || "—"}
                </p>
              </div>
            ))}
          </div>
        </Card>
      ))}

      <Modal
        open={editOpen}
        title="Edit Product"
        description="Restore, add, or remove optional fields without losing unsaved catalog details."
        size="lg"
        onClose={() => setEditOpen(false)}
      >
        <ProductForm
          key={product.updatedAt?.toISOString() ?? product.id}
          initialProduct={product}
          submitLabel="Save changes"
          busy={saving}
          onSubmit={handleUpdate}
          onCancel={() => setEditOpen(false)}
        />
      </Modal>

      <ConfirmDialog
        open={archiveOpen}
        title="Archive product"
        description={`${product.name} will be removed from the current catalog. Its information will be kept.`}
        confirmLabel="Archive product"
        busy={saving}
        onConfirm={() => void handleArchive()}
        onClose={() => setArchiveOpen(false)}
      />

      <ConfirmDialog
        key={deleteOpen ? `delete-${product.id}` : "delete-closed"}
        open={deleteOpen}
        title="Delete product"
        description={`This will permanently delete ${product.name}. Existing assignments will keep their saved product snapshot. This cannot be undone.`}
        confirmLabel="Delete product"
        requireAcknowledgement
        busy={saving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleteOpen(false)}
      />
    </div>
  );
}
