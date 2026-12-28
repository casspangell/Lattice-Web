"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  requireAcknowledgement?: boolean;
  acknowledgementLabel?: string;
  busy?: boolean;
  confirmVariant?: "primary" | "danger";
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  requireAcknowledgement = false,
  acknowledgementLabel = "I understand this cannot be undone.",
  busy = false,
  confirmVariant = "danger",
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [acknowledged, setAcknowledged] = useState(false);

  return (
    <Modal
      open={open}
      title={title}
      description={description}
      onClose={() => {
        setAcknowledged(false);
        onClose();
      }}
    >
      {requireAcknowledgement ? (
        <label className="mb-5 flex items-start gap-2 text-sm text-muted">
          <input
            type="checkbox"
            checked={acknowledged}
            onChange={(event) => setAcknowledged(event.target.checked)}
            className="mt-1 h-4 w-4 rounded border-border bg-background accent-accent"
          />
          {acknowledgementLabel}
        </label>
      ) : null}
      <div className="flex justify-end gap-3">
        <Button
          variant="secondary"
          onClick={() => {
            setAcknowledged(false);
            onClose();
          }}
        >
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          disabled={busy || (requireAcknowledgement && !acknowledged)}
          onClick={onConfirm}
        >
          {busy ? "Working..." : confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
