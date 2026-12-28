import type { ConversationMessage } from "@/types";

export type MessageThreadNode = {
  message: ConversationMessage;
  replies: MessageThreadNode[];
};

function messageTime(message: ConversationMessage): number {
  return message.createdAt?.getTime() ?? 0;
}

function chronological(messages: ConversationMessage[]): ConversationMessage[] {
  return [...messages].sort((left, right) => messageTime(left) - messageTime(right));
}

function inferredParentId(
  message: ConversationMessage,
  ordered: ConversationMessage[],
): string | null {
  const index = ordered.findIndex((candidate) => candidate.id === message.id);

  if (index <= 0) {
    return null;
  }

  if (message.senderType === "client") {
    for (let cursor = index - 1; cursor >= 0; cursor -= 1) {
      if (ordered[cursor].senderType === "owner") {
        return ordered[cursor].id;
      }
    }

    return null;
  }

  const previous = ordered[index - 1];
  return previous.senderType === "client" ? previous.id : null;
}

function wouldCycle(
  messageId: string,
  parentId: string,
  parentById: Map<string, string | null>,
): boolean {
  const seen = new Set<string>([messageId]);
  let current: string | null = parentId;

  while (current) {
    if (seen.has(current)) {
      return true;
    }

    seen.add(current);
    current = parentById.get(current) ?? null;
  }

  return false;
}

export function buildMessageThreads(messages: ConversationMessage[]): MessageThreadNode[] {
  const ordered = chronological(messages);
  const visibleIds = new Set(ordered.map((message) => message.id));
  const parentById = new Map<string, string | null>();

  for (const message of ordered) {
    const storedParent =
      message.replyToMessageId && visibleIds.has(message.replyToMessageId) ? message.replyToMessageId : null;
    parentById.set(message.id, storedParent ?? inferredParentId(message, ordered));
  }

  for (const message of ordered) {
    const parentId = parentById.get(message.id) ?? null;

    if (parentId && wouldCycle(message.id, parentId, parentById)) {
      parentById.set(message.id, null);
    }
  }

  const nodes = new Map<string, MessageThreadNode>(
    ordered.map((message) => [message.id, { message, replies: [] }]),
  );
  const roots: MessageThreadNode[] = [];

  for (const message of ordered) {
    const node = nodes.get(message.id);
    const parentId = parentById.get(message.id) ?? null;
    const parent = parentId ? nodes.get(parentId) : undefined;

    if (!node) {
      continue;
    }

    if (parent) {
      parent.replies.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

function isUnreadMessage(node: MessageThreadNode): boolean {
  return (
    node.message.senderType === "client" &&
    (node.message.status === "sent" || node.message.status === "delivered")
  );
}

export function threadHasUnread(node: MessageThreadNode): boolean {
  if (isUnreadMessage(node)) {
    return true;
  }

  return node.replies.some(threadHasUnread);
}

export function countUnreadMessages(node: MessageThreadNode): number {
  const unread = isUnreadMessage(node) ? 1 : 0;

  return unread + node.replies.reduce((total, reply) => total + countUnreadMessages(reply), 0);
}

export function findThreadNode(nodes: MessageThreadNode[], messageId: string): MessageThreadNode | null {
  for (const node of nodes) {
    if (node.message.id === messageId) {
      return node;
    }

    const nested = findThreadNode(node.replies, messageId);
    if (nested) {
      return nested;
    }
  }

  return null;
}

export function collectThreadMessageIds(node: MessageThreadNode): string[] {
  return [node.message.id, ...node.replies.flatMap(collectThreadMessageIds)];
}
