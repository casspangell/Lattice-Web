"use client";

import { useEffect, useState } from "react";
import { ensureClientCoachAssociations, subscribeToClients } from "@/lib/clients";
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
        void ensureClientCoachAssociations(uid, nextClients).catch(() => {
          // The directory can still load if a coach association write is delayed.
        });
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
