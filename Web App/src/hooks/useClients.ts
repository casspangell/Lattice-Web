"use client";

import { useEffect, useState } from "react";
import { subscribeToClients } from "@/lib/clients";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { Client } from "@/types";

export function useClients(uid: string | undefined) {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeToClients(
      uid,
      (nextClients) => {
        setClients(nextClients);
        setError(null);
        setLoading(false);
      },
      (loadError) => {
        setError(getFirestoreErrorMessage(loadError));
        setLoading(false);
      },
    );

    return unsubscribe;
  }, [uid]);

  return { clients, loading, error };
}
