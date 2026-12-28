"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, MoreHorizontal, Package, Pencil, RotateCcw, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Product } from "@/types";

type ProductActionsMenuProps = {
  product: Product;
  onEdit: (product: Product) => void;
  onArchive: (product: Product) => void;
  onRestore: (product: Product) => void;
  onDelete: (product: Product) => void;
};

export function ProductActionsMenu({
  product,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: ProductActionsMenuProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div className={cn("relative", open && "z-50")} ref={menuRef} data-menu-open={open}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          setOpen((current) => !current);
        }}
        className="rounded-lg border border-border bg-background p-2 text-muted transition-colors hover:text-foreground"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Actions for ${product.name}`}
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-44 rounded-2xl border border-border bg-card p-2 shadow-xl"
        >
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
            onClick={() => {
              setOpen(false);
              router.push(`/products/${product.id}`);
            }}
          >
            <Package className="h-4 w-4" />
            View
          </button>
          {product.status !== "archived" ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
              onClick={() => {
                setOpen(false);
                onEdit(product);
              }}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
          ) : null}
          {product.status === "archived" ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#f08a24] hover:bg-background hover:text-[#d9771c]"
              onClick={() => {
                setOpen(false);
                onRestore(product);
              }}
            >
              <RotateCcw className="h-4 w-4" />
              Restore
            </button>
          ) : (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
              onClick={() => {
                setOpen(false);
                onArchive(product);
              }}
            >
              <Archive className="h-4 w-4" />
              Archive
            </button>
          )}
          <button
            type="button"
            className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-danger hover:bg-background"
            onClick={() => {
              setOpen(false);
              onDelete(product);
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      ) : null}
    </div>
  );
}
