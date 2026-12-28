"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, MoreHorizontal, Pencil, RotateCcw, Trash2, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Client } from "@/types";

type ClientActionsMenuProps = {
  client: Client;
  onEdit: (client: Client) => void;
  onArchive: (client: Client) => void;
  onRestore: (client: Client) => void;
  onDelete: (client: Client) => void;
};

export function ClientActionsMenu({
  client,
  onEdit,
  onArchive,
  onRestore,
  onDelete,
}: ClientActionsMenuProps) {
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
        aria-label={`Actions for ${client.firstName} ${client.lastName}`}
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
              router.push(`/clients/${client.id}`);
            }}
          >
            <UserRound className="h-4 w-4" />
            View
          </button>
          {client.status !== "archived" ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
              onClick={() => {
                setOpen(false);
                onEdit(client);
              }}
            >
              <Pencil className="h-4 w-4" />
              Edit
            </button>
          ) : null}
          {client.status === "archived" ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-[#f08a24] hover:bg-background hover:text-[#d9771c]"
              onClick={() => {
                setOpen(false);
                onRestore(client);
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
                onArchive(client);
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
              onDelete(client);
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
