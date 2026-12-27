"use client";

import { useEffect, useState } from "react";
import { subscribeToMessages } from "@/lib/messaging";
import { getFirestoreErrorMessage } from "@/lib/errors";
import type { ConversationMessage } from "@/types";

export function useMessages(uid: string | undefined, conversationId: string | null) {
  const [messages, setMessages] = useState<ConversationMessage[]>([]);
  const [loadedConversationId, setLoadedConversationId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!uid || !conversationId) {
      return;
    }

    const unsubscribe = subscribeToMessages(
      uid,
      conversationId,
      (nextMessages) => {
        setMessages(nextMessages);
        setLoadedConversationId(conversationId);
        setError(null);
      },
      (loadError) => {
        setError(getFirestoreErrorMessage(loadError));
        setLoadedConversationId(conversationId);
      },
    );

    return unsubscribe;
  }, [uid, conversationId]);

  if (!uid || !conversationId) {
    return { messages: [], loading: false, error: null };
  }

  const loading = loadedConversationId !== conversationId;

  return {
    messages: loading ? [] : messages,
    loading,
    error: loading ? null : error,
  };
}
