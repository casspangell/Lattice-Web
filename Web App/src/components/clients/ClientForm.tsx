"use client";

import { FormEvent, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { isValidEmail } from "@/lib/utils";
import type { Client, ClientInput } from "@/types";

type ClientFormProps = {
  initialClient?: Client;
  submitLabel: string;
  busy?: boolean;
  onSubmit: (input: ClientInput) => Promise<void>;
  onCancel: () => void;
};

export function ClientForm({
  initialClient,
  submitLabel,
  busy = false,
  onSubmit,
  onCancel,
}: ClientFormProps) {
  const [firstName, setFirstName] = useState(initialClient?.firstName ?? "");
  const [lastName, setLastName] = useState(initialClient?.lastName ?? "");
  const [email, setEmail] = useState(initialClient?.email ?? "");
  const [phone, setPhone] = useState(initialClient?.phone ?? "");
  const [notes, setNotes] = useState(initialClient?.notes ?? "");
  const [status, setStatus] = useState<ClientInput["status"]>(
    initialClient?.status === "inactive" ? "inactive" : "active",
  );
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!firstName.trim() || !lastName.trim()) {
      setError("First name and last name are required.");
      return;
    }

    if (email.trim() && !isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }

    await onSubmit({
      firstName,
      lastName,
      email,
      phone,
      notes,
      status,
    });
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error ? <p className="text-sm text-[#e8a0b0]">{error}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="First name"
          name="firstName"
          value={firstName}
          onChange={(event) => setFirstName(event.target.value)}
          required
        />
        <Input
          label="Last name"
          name="lastName"
          value={lastName}
          onChange={(event) => setLastName(event.target.value)}
          required
        />
      </div>
      <Input
        label="Email address"
        name="email"
        type="email"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <Input
        label="Phone number"
        name="phone"
        type="tel"
        value={phone}
        onChange={(event) => setPhone(event.target.value)}
      />
      <Select
        label="Status"
        name="status"
        value={status}
        onChange={(event) => setStatus(event.target.value as ClientInput["status"])}
      >
        <option value="active">Active</option>
        <option value="inactive">Inactive</option>
      </Select>
      <Textarea
        label="General notes"
        name="notes"
        value={notes}
        onChange={(event) => setNotes(event.target.value)}
      />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}
