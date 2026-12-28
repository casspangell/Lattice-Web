"use client";

import { useEffect, useMemo, useState } from "react";
import { subscribeToMessages } from "@/lib/messaging";
import type { ConversationMessage } from "@/types";

function countSent(messages: ConversationMessage[]): number {
  return messages.filter(
    (message) =>
      !message.archived &&
      (message.status === "sent" || message.status === "delivered" || message.status === "read"),
  ).length;
}

export function useConversationSentCounts(uid: string | undefined, conversationIds: string[]) {
  const conversationKey = conversationIds.join("|");
  const ids = useMemo(() => (conversationKey ? conversationKey.split("|") : []), [conversationKey]);
  const [countsByConversationId, setCountsByConversationId] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!uid || ids.length === 0) {
      return;
    }

    const unsubscribers = ids.map((conversationId) =>
      subscribeToMessages(
        uid,
        conversationId,
        (messages) => {
          setCountsByConversationId((current) => ({
            ...current,
            [conversationId]: countSent(messages),
          }));
        },
        () => {
          setCountsByConversationId((current) => ({
            ...current,
            [conversationId]: 0,
          }));
        },
      ),
    );

    return () => {
      unsubscribers.forEach((unsubscribe) => unsubscribe());
    };
  }, [ids, uid]);

  return countsByConversationId;
}
