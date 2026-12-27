"use client";

import { useRouter } from "next/navigation";
import { ProductActionsMenu } from "@/components/products/ProductActionsMenu";
import { StatusBadge } from "@/components/clients/StatusBadge";
import { Card } from "@/components/ui/Card";
import { formatShortDate } from "@/lib/utils";
import type { Product } from "@/types";

type ProductDirectoryProps = {
  products: Product[];
  onEdit: (product: Product) => void;
  onArchive: (product: Product) => void;
  onRestore: (product: Product) => void;
  onDelete: (product: Product) => void;
};

export function ProductDirectory({
  products,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: ProductDirectoryProps) {
  const router = useRouter();

  return (
    <>
      <div className="relative z-10 hidden overflow-visible rounded-2xl border border-border bg-card md:block">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">Product</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Brand</th>
              <th className="px-4 py-3 font-medium">Date added</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr
                key={product.id}
                className="relative z-0 cursor-pointer border-b border-border last:border-b-0 hover:bg-background/60 has-[[data-menu-open=true]]:z-50"
                onClick={() => router.push(`/products/${product.id}`)}
              >
                <td className="px-4 py-3 font-medium text-foreground">{product.name}</td>
                <td className="px-4 py-3 text-muted">{product.category || "—"}</td>
                <td className="px-4 py-3 text-muted">{product.brand || "—"}</td>
                <td className="px-4 py-3 text-muted">{formatShortDate(product.createdAt)}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={product.status} />
                </td>
                <td className="relative z-10 px-4 py-3" onClick={(event) => event.stopPropagation()}>
                  <ProductActionsMenu
                    product={product}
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
        {products.map((product) => (
          <Card
            key={product.id}
            className="cursor-pointer"
            onClick={() => router.push(`/products/${product.id}`)}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-medium text-foreground">{product.name}</p>
                <p className="mt-1 text-sm text-muted">{product.category || "No category"}</p>
                <p className="mt-1 text-sm text-muted">{product.brand || "No brand"}</p>
                <p className="mt-2 text-xs text-muted">Added {formatShortDate(product.createdAt)}</p>
              </div>
              <div className="flex flex-col items-end gap-3" onClick={(event) => event.stopPropagation()}>
                <StatusBadge status={product.status} />
                <ProductActionsMenu
                  product={product}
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
