"use client";

import { useEffect, useRef, useState } from "react";
import { Archive, MessageSquare, MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

type ConversationActionsMenuProps = {
  viewingArchived: boolean;
  archivedCount: number;
  onViewConversation: () => void;
  onViewArchived: () => void;
};

export function ConversationActionsMenu({
  viewingArchived,
  archivedCount,
  onViewConversation,
  onViewArchived,
}: ConversationActionsMenuProps) {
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
    <div className={cn("relative", open && "z-50")} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="rounded-lg border border-border bg-background p-2 text-muted transition-colors hover:text-foreground"
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Conversation actions"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-border bg-card p-2 shadow-xl"
        >
          {viewingArchived ? (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
              onClick={() => {
                setOpen(false);
                onViewConversation();
              }}
            >
              <MessageSquare className="h-4 w-4" />
              View conversation
            </button>
          ) : (
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-background hover:text-foreground"
              onClick={() => {
                setOpen(false);
                onViewArchived();
              }}
            >
              <Archive className="h-4 w-4" />
              View archived messages
              {archivedCount > 0 ? ` (${archivedCount})` : ""}
            </button>
          )}
        </div>
      ) : null}
    </div>
  );
}
