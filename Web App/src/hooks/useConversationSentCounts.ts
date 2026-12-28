"use client";

import { useEffect, useMemo, useState } from "react";
import { subscribeToMessages } from "@/lib/messaging";
import type { ConversationMessage } from "@/types";

type ConversationCounts = {
  sent: number;
  unread: number;
};

function countSent(messages: ConversationMessage[]): number {
  return messages.filter(
    (message) =>
      !message.archived &&
      (message.status === "sent" || message.status === "delivered" || message.status === "read"),
  ).length;
}

function countUnread(messages: ConversationMessage[]): number {
  return messages.filter(
    (message) =>
      !message.archived &&
      message.senderType === "client" &&
      (message.status === "sent" || message.status === "delivered"),
  ).length;
}

export function useConversationSentCounts(uid: string | undefined, conversationIds: string[]) {
  const conversationKey = conversationIds.join("|");
  const ids = useMemo(() => (conversationKey ? conversationKey.split("|") : []), [conversationKey]);
  const [countsByConversationId, setCountsByConversationId] = useState<Record<string, ConversationCounts>>({});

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
            [conversationId]: {
              sent: countSent(messages),
              unread: countUnread(messages),
            },
          }));
        },
        () => {
          setCountsByConversationId((current) => ({
            ...current,
            [conversationId]: { sent: 0, unread: 0 },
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
