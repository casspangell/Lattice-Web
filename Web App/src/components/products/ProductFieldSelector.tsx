"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { PRODUCT_FIELD_GROUPS } from "@/lib/productFields";
import { cn } from "@/lib/utils";
import type { ProductOptionalField } from "@/types";

type ProductFieldSelectorProps = {
  selectedFields: ProductOptionalField[];
  onToggle: (field: ProductOptionalField) => void;
};

type MenuPosition = {
  top: number;
  left: number;
  width: number;
  maxHeight: number;
};

export function ProductFieldSelector({ selectedFields, onToggle }: ProductFieldSelectorProps) {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<MenuPosition>({
    top: 16,
    left: 8,
    width: 352,
    maxHeight: 320,
  });
  const containerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  function updatePosition() {
    const panel = containerRef.current?.closest("[data-modal-panel]");
    const viewRect = panel?.getBoundingClientRect() ?? {
      top: 0,
      left: 0,
      width: window.innerWidth,
      height: window.innerHeight,
    };
    const width = Math.min(viewRect.width - 16, 352);

    setPosition({
      top: viewRect.top + 16,
      left: viewRect.left + 8,
      width,
      maxHeight: Math.max(viewRect.height - 32, 160),
    });
  }

  useLayoutEffect(() => {
    if (!open) {
      return;
    }

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [open]);

  useEffect(() => {
    function handlePointer(event: MouseEvent) {
      const target = event.target as Node;

      if (containerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }

      setOpen(false);
    }

    document.addEventListener("mousedown", handlePointer);
    return () => document.removeEventListener("mousedown", handlePointer);
  }, []);

  return (
    <div className={cn("relative", open && "z-[80]")} ref={containerRef}>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setOpen((current) => !current)}
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        <Plus className="h-4 w-4" />
        Add Fields
      </Button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              role="listbox"
              aria-multiselectable="true"
              className="fixed z-[80] overflow-y-auto rounded-2xl border border-border bg-[#353044] p-3 shadow-xl"
              style={{
                top: position.top,
                left: position.left,
                width: position.width,
                maxHeight: position.maxHeight,
              }}
            >
              {PRODUCT_FIELD_GROUPS.map((group) => (
                <div key={group.id} className="mb-3 last:mb-0">
                  <p className="border-y border-muted bg-[#211e2d] px-2 py-2 text-[11px] font-medium uppercase tracking-[0.16em] text-muted">
                    {group.label}
                  </p>
                  <div className="mt-2 space-y-1">
                    {group.fields.map((field) => {
                      const selected = selectedFields.includes(field.key);

                      return (
                        <button
                          key={field.key}
                          type="button"
                          role="option"
                          aria-selected={selected}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors",
                            selected
                              ? "bg-background text-foreground"
                              : "text-muted hover:bg-background hover:text-foreground",
                          )}
                          onClick={() => onToggle(field.key)}
                        >
                          <span>{field.label}</span>
                          {selected ? <Check className="h-4 w-4 text-accent-secondary" /> : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
