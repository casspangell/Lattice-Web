"use client";

import { useMemo, useState } from "react";
import { Package, PackagePlus } from "lucide-react";
import { ProductDirectory } from "@/components/products/ProductDirectory";
import { ProductForm } from "@/components/products/ProductForm";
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
import { useProducts } from "@/hooks/useProducts";
import { useTableFlash } from "@/hooks/useTableFlash";
import {
  archiveProduct,
  createProduct,
  deleteProduct,
  restoreProduct,
  updateProduct,
} from "@/lib/products";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { Product, ProductInput } from "@/types";

type StatusFilter = "all" | "active" | "inactive" | "archived";
type SortOption = "name-asc" | "name-desc" | "date-desc" | "date-asc";

export default function ProductsPage() {
  const { user } = useAuth();
  const { products, loading, error } = useProducts(user?.uid);
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<SortOption>("name-asc");
  const { flashKey, flashTable } = useTableFlash();
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<Product | null>(null);
  const [archivingProduct, setArchivingProduct] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const visibleProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products
      .filter((product) => {
        if (statusFilter === "all") {
          return product.status !== "archived";
        }

        return product.status === statusFilter;
      })
      .filter((product) => {
        if (!query) {
          return true;
        }

        return [product.name, product.category, product.brand, product.sku]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((left, right) => {
        if (sort === "name-asc" || sort === "name-desc") {
          const comparison = left.name.localeCompare(right.name);
          return sort === "name-asc" ? comparison : -comparison;
        }

        const leftTime = left.createdAt?.getTime() ?? 0;
        const rightTime = right.createdAt?.getTime() ?? 0;
        return sort === "date-desc" ? rightTime - leftTime : leftTime - rightTime;
      });
  }, [products, search, sort, statusFilter]);

  const totalProducts = products.filter((product) => product.status !== "archived").length;
  const activeProducts = products.filter((product) => product.status === "active").length;

  async function handleCreate(input: ProductInput) {
    if (!user) {
      return;
    }

    setSaving(true);

    try {
      await createProduct(user.uid, input);
      setFormOpen(false);
      notify("success", "Product added.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleUpdate(input: ProductInput) {
    if (!user || !editingProduct) {
      return;
    }

    setSaving(true);

    try {
      await updateProduct(user.uid, editingProduct.id, input);
      setEditingProduct(null);
      notify("success", "Product updated.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleArchive() {
    if (!user || !archivingProduct) {
      return;
    }

    setSaving(true);

    try {
      await archiveProduct(user.uid, archivingProduct.id);
      setArchivingProduct(null);
      notify("success", "Product archived.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function handleRestore(product: Product) {
    if (!user) {
      return;
    }

    try {
      await restoreProduct(user.uid, product.id);
      notify("success", "Product restored.");
    } catch (saveError) {
      notify("error", getFirestoreErrorMessage(saveError));
    }
  }

  async function handleDelete() {
    if (!user || !deletingProduct) {
      return;
    }

    setSaving(true);

    try {
      await deleteProduct(user.uid, deletingProduct.id);
      setDeletingProduct(null);
      notify("success", "Product deleted.");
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
          <h2 className="text-2xl font-semibold text-foreground">Product Catalog</h2>
          <p className="mt-2 text-sm text-muted">
            Create catalog products and choose which optional details each one needs.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <PackagePlus className="h-4 w-4" />
          Add Product
        </Button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Total Products" value={totalProducts} icon={Package} loading={loading} />
        <StatCard label="Active Products" value={activeProducts} icon={PackagePlus} loading={loading} />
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
          placeholder="Search by name, category, brand, or SKU"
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
      {loading ? <Spinner label="Loading products" /> : null}

      {!loading && visibleProducts.length === 0 ? (
        <EmptyState
          icon={Package}
          title={products.length === 0 ? "No products yet" : "No matching products"}
          description={
            products.length === 0
              ? "Add your first catalog product to start tracking default details and dosage."
              : "Try a different search term or status filter."
          }
        />
      ) : null}

      {!loading && visibleProducts.length > 0 ? (
        <TableFlash flashKey={flashKey}>
          <ProductDirectory
            products={visibleProducts}
            onEdit={setEditingProduct}
            onArchive={setArchivingProduct}
            onRestore={handleRestore}
            onDelete={setDeletingProduct}
          />
        </TableFlash>
      ) : null}

      <Modal
        open={formOpen}
        title="Add Product"
        description="Start with the core details, then add only the fields you need."
        size="lg"
        onClose={() => setFormOpen(false)}
      >
        <ProductForm
          submitLabel="Add Product"
          busy={saving}
          onSubmit={handleCreate}
          onCancel={() => setFormOpen(false)}
        />
      </Modal>

      <Modal
        open={Boolean(editingProduct)}
        title="Edit Product"
        description="Update catalog defaults. Client-specific dosage can be customized later without changing this product."
        size="lg"
        onClose={() => setEditingProduct(null)}
      >
        {editingProduct ? (
          <ProductForm
            key={editingProduct.id}
            initialProduct={editingProduct}
            submitLabel="Save changes"
            busy={saving}
            onSubmit={handleUpdate}
            onCancel={() => setEditingProduct(null)}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(archivingProduct)}
        title="Archive product"
        description={
          archivingProduct
            ? `${archivingProduct.name} will be removed from the current catalog. Its information will be kept.`
            : ""
        }
        confirmLabel="Archive product"
        busy={saving}
        onConfirm={() => void handleArchive()}
        onClose={() => setArchivingProduct(null)}
      />

      <ConfirmDialog
        key={deletingProduct?.id ?? "delete-product"}
        open={Boolean(deletingProduct)}
        title="Delete product"
        description={
          deletingProduct
            ? `This will permanently delete ${deletingProduct.name}. Existing assignments will keep their saved product snapshot. This cannot be undone.`
            : ""
        }
        confirmLabel="Delete product"
        requireAcknowledgement
        busy={saving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeletingProduct(null)}
      />
    </div>
  );
}
