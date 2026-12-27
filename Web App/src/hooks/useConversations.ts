"use client";

import { useEffect, useState } from "react";
import { subscribeToConversations } from "@/lib/messaging";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { Conversation } from "@/types";

export function useConversations(uid: string | undefined) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(Boolean(uid));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid) {
      return;
    }

    const unsubscribe = subscribeToConversations(
      uid,
      (nextConversations) => {
        setConversations(nextConversations);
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

  return { conversations, loading, error };
}
