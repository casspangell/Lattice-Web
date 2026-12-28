"use client";

import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Archive, ChevronDown, ChevronUp, MessageSquare, Reply, RotateCcw, Send, Trash2 } from "lucide-react";
import { MessageStatusBadge } from "@/components/messages/MessageStatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { Textarea } from "@/components/ui/Textarea";
import { useToast } from "@/components/ui/ToastProvider";
import { useAuth } from "@/hooks/useAuth";
import { useClients } from "@/hooks/useClients";
import { useConversationSentCounts } from "@/hooks/useConversationSentCounts";
import { useConversations } from "@/hooks/useConversations";
import { useMessages } from "@/hooks/useMessages";
import { getFirestoreErrorMessage } from "@/lib/errors";
import {
  buildMessageThreads,
  collectThreadMessageIds,
  countUnreadMessages,
  findThreadNode,
  threadHasUnread,
  type MessageThreadNode,
} from "@/lib/messageThreads";
import {
  deleteMessages,
  markMessageReadByOwner,
  markMessagesReadByOwner,
  markMessagesUnreadByOwner,
  sendOwnerMessage,
  setMessageArchived,
  setMessagesArchived,
} from "@/lib/messaging";
import { cn, formatActivityTime, getClientFullName } from "@/lib/utils";
import type { ConversationMessage } from "@/types";

export default function MessagePortalPage() {
  const { user } = useAuth();
  const { clients, loading: clientsLoading, error: clientsError } = useClients(user?.uid);
  const { conversations, loading: conversationsLoading, error: conversationsError } = useConversations(user?.uid);
  const { notify } = useToast();
  const [search, setSearch] = useState("");
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [viewingArchived, setViewingArchived] = useState(false);
  const [archivingMessageId, setArchivingMessageId] = useState<string | null>(null);
  const [deletingMessage, setDeletingMessage] = useState<ConversationMessage | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markingMessageId, setMarkingMessageId] = useState<string | null>(null);
  const [selectedMessageIds, setSelectedMessageIds] = useState<string[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [confirmingBulkDelete, setConfirmingBulkDelete] = useState(false);
  const selectAllRef = useRef<HTMLInputElement>(null);
  const [replyToMessage, setReplyToMessage] = useState<ConversationMessage | null>(null);
  const [replySubject, setReplySubject] = useState("");
  const [replyBody, setReplyBody] = useState("");
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  const conversationByClientId = useMemo(() => {
    return Object.fromEntries(conversations.map((conversation) => [conversation.clientId, conversation]));
  }, [conversations]);
  const conversationIds = useMemo(() => conversations.map((conversation) => conversation.id), [conversations]);
  const countsByConversationId = useConversationSentCounts(user?.uid, conversationIds);

  const visibleClients = useMemo(() => {
    const query = search.trim().toLowerCase();

    return clients
      .filter((client) => client.status !== "archived" || conversationByClientId[client.id])
      .filter((client) => {
        if (!query) {
          return true;
        }

        return getClientFullName(client.firstName, client.lastName).toLowerCase().includes(query);
      })
      .sort((left, right) => {
        const leftConversation = conversationByClientId[left.id];
        const rightConversation = conversationByClientId[right.id];
        const leftUnread = Math.max(
          leftConversation?.unreadCountForOwner ?? 0,
          leftConversation ? countsByConversationId[leftConversation.id]?.unread ?? 0 : 0,
        );
        const rightUnread = Math.max(
          rightConversation?.unreadCountForOwner ?? 0,
          rightConversation ? countsByConversationId[rightConversation.id]?.unread ?? 0 : 0,
        );

        if (leftUnread > 0 !== rightUnread > 0) {
          return leftUnread > 0 ? -1 : 1;
        }

        const leftTime = leftConversation?.updatedAt?.getTime() ?? 0;
        const rightTime = rightConversation?.updatedAt?.getTime() ?? 0;

        if (leftTime !== rightTime) {
          return rightTime - leftTime;
        }

        return getClientFullName(left.firstName, left.lastName).localeCompare(
          getClientFullName(right.firstName, right.lastName),
        );
      });
  }, [clients, conversationByClientId, countsByConversationId, search]);

  const selectedClient = clients.find((client) => client.id === selectedClientId) ?? null;
  const selectedConversation = selectedClientId ? conversationByClientId[selectedClientId] ?? null : null;
  const { messages, loading: messagesLoading, error: messagesError } = useMessages(
    user?.uid,
    selectedConversation?.id ?? null,
  );
  const visibleMessages = useMemo(
    () => messages.filter((message) => message.archived === viewingArchived),
    [messages, viewingArchived],
  );
  const messageThreads = useMemo(() => {
    return buildMessageThreads(visibleMessages).sort((left, right) => {
      const leftUnread = threadHasUnread(left);
      const rightUnread = threadHasUnread(right);

      if (leftUnread !== rightUnread) {
        return leftUnread ? -1 : 1;
      }

      return (left.message.createdAt?.getTime() ?? 0) - (right.message.createdAt?.getTime() ?? 0);
    });
  }, [visibleMessages]);
  const conversationThreads = useMemo(() => buildMessageThreads(messages), [messages]);
  const deletingTopMessage = Boolean(
    deletingMessage && messageThreads.some((thread) => thread.message.id === deletingMessage.id),
  );
  const archivedCount = useMemo(() => messages.filter((message) => message.archived).length, [messages]);
  const visibleMessageIds = useMemo(() => visibleMessages.map((message) => message.id), [visibleMessages]);
  const selectedVisibleIds = selectedMessageIds.filter((messageId) => visibleMessageIds.includes(messageId));
  const allVisibleSelected = visibleMessageIds.length > 0 && selectedVisibleIds.length === visibleMessageIds.length;
  const bulkDeleteRemovesThreads = selectedVisibleIds.some((messageId) =>
    messageThreads.some((thread) => thread.message.id === messageId),
  );

  const loading = clientsLoading || conversationsLoading;
  const error = clientsError || conversationsError;
  const hasMessageableClients = clients.some(
    (client) => client.status !== "archived" || conversationByClientId[client.id],
  );
  const searchError =
    search.trim() && visibleClients.length === 0 ? "No matching clients." : undefined;

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = selectedVisibleIds.length > 0 && !allVisibleSelected;
    }
  }, [allVisibleSelected, selectedVisibleIds.length]);

  function clearMessageSelection() {
    setSelectedMessageIds([]);
    setConfirmingBulkDelete(false);
  }

  function resetReplyComposer() {
    setReplyToMessage(null);
    setReplySubject("");
    setReplyBody("");
    setReplyError(null);
  }

  async function sendMessage(input: {
    subject: string;
    body: string;
    replyToMessageId: string | null;
    setError: (message: string | null) => void;
    setBusy: (busy: boolean) => void;
    onSuccess: () => void;
  }) {
    if (!user || !selectedClient) {
      input.setError("Select a client before sending a message.");
      return;
    }

    if (!input.body.trim()) {
      input.setError("Enter a message before sending.");
      return;
    }

    input.setBusy(true);
    input.setError(null);

    try {
      await sendOwnerMessage(user.uid, selectedClient.id, {
        subject: input.subject,
        body: input.body,
        status: "sent",
        replyToMessageId: input.replyToMessageId,
      });
      input.onSuccess();
      notify("success", "Message saved.");
    } catch (sendError) {
      const message = getFirestoreErrorMessage(sendError);
      input.setError(message);
      notify("error", message);
    } finally {
      input.setBusy(false);
    }
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await sendMessage({
      subject,
      body,
      replyToMessageId: null,
      setError: setFormError,
      setBusy: setSending,
      onSuccess: () => {
        setSubject("");
        setBody("");
      },
    });
  }

  async function handleReply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!replyToMessage) {
      return;
    }

    await sendMessage({
      subject: replySubject,
      body: replyBody,
      replyToMessageId: replyToMessage.id,
      setError: setReplyError,
      setBusy: setReplying,
      onSuccess: resetReplyComposer,
    });
  }

  async function handleMarkRead(messageId: string) {
    if (!user || !selectedConversation) {
      return;
    }

    setMarkingMessageId(messageId);

    try {
      await markMessageReadByOwner(user.uid, selectedConversation.id, messageId);
    } catch (markError) {
      notify("error", getFirestoreErrorMessage(markError));
    } finally {
      setMarkingMessageId(null);
    }
  }

  async function handleArchiveMessage(messageId: string, archived: boolean) {
    if (!user || !selectedConversation) {
      return;
    }

    setArchivingMessageId(messageId);

    try {
      await setMessageArchived(user.uid, selectedConversation.id, messageId, archived);
      notify("success", archived ? "Message archived." : "Message restored.");
    } catch (archiveError) {
      notify("error", getFirestoreErrorMessage(archiveError));
    } finally {
      setArchivingMessageId(null);
    }
  }

  async function handleDeleteMessage() {
    if (!user || !selectedConversation || !deletingMessage) {
      return;
    }

    const threadNode = deletingTopMessage ? findThreadNode(conversationThreads, deletingMessage.id) : null;
    const messageIds = threadNode ? collectThreadMessageIds(threadNode) : [deletingMessage.id];

    setDeleting(true);

    try {
      await deleteMessages(user.uid, selectedConversation.id, messageIds);
      if (replyToMessage && messageIds.includes(replyToMessage.id)) {
        resetReplyComposer();
      }
      setDeletingMessage(null);
      notify("success", messageIds.length > 1 ? "Thread deleted." : "Message deleted.");
    } catch (deleteError) {
      notify("error", getFirestoreErrorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  }

  function toggleMessageSelection(messageId: string) {
    setSelectedMessageIds((current) =>
      current.includes(messageId) ? current.filter((id) => id !== messageId) : [...current, messageId],
    );
  }

  function toggleSelectAll() {
    setSelectedMessageIds(allVisibleSelected ? [] : visibleMessageIds);
  }

  function selectedDeleteIds() {
    const messageIds = new Set<string>();

    for (const messageId of selectedVisibleIds) {
      const isTopMessage = messageThreads.some((thread) => thread.message.id === messageId);
      const threadNode = isTopMessage ? findThreadNode(conversationThreads, messageId) : null;

      if (threadNode) {
        for (const threadMessageId of collectThreadMessageIds(threadNode)) {
          messageIds.add(threadMessageId);
        }
      } else {
        messageIds.add(messageId);
      }
    }

    return [...messageIds];
  }

  async function handleBulkArchive() {
    if (!user || !selectedConversation || selectedVisibleIds.length === 0) {
      return;
    }

    setBulkBusy(true);

    try {
      await setMessagesArchived(user.uid, selectedConversation.id, selectedVisibleIds, !viewingArchived);
      setSelectedMessageIds([]);
      notify("success", viewingArchived ? "Messages restored." : "Messages archived.");
    } catch (archiveError) {
      notify("error", getFirestoreErrorMessage(archiveError));
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkReadState(read: boolean) {
    if (!user || !selectedConversation || selectedVisibleIds.length === 0) {
      return;
    }

    const eligible = visibleMessages.filter((message) => {
      if (!selectedVisibleIds.includes(message.id) || message.senderType !== "client") {
        return false;
      }

      return read ? message.status !== "read" : message.status === "read";
    });

    if (eligible.length === 0) {
      notify("error", read ? "Select an unread client message to mark as read." : "Select a read client message to mark as unread.");
      return;
    }

    setBulkBusy(true);

    try {
      if (read) {
        await markMessagesReadByOwner(user.uid, selectedConversation.id, selectedVisibleIds);
      } else {
        await markMessagesUnreadByOwner(user.uid, selectedConversation.id, selectedVisibleIds);
      }
      setSelectedMessageIds([]);
      notify("success", read ? "Messages marked as read." : "Messages marked as unread.");
    } catch (markError) {
      notify("error", getFirestoreErrorMessage(markError));
    } finally {
      setBulkBusy(false);
    }
  }

  async function handleBulkDelete() {
    if (!user || !selectedConversation || selectedVisibleIds.length === 0) {
      return;
    }

    const messageIds = selectedDeleteIds();
    setDeleting(true);

    try {
      await deleteMessages(user.uid, selectedConversation.id, messageIds);
      if (replyToMessage && messageIds.includes(replyToMessage.id)) {
        resetReplyComposer();
      }
      setSelectedMessageIds([]);
      setConfirmingBulkDelete(false);
      notify("success", messageIds.length > 1 ? "Messages deleted." : "Message deleted.");
    } catch (deleteError) {
      notify("error", getFirestoreErrorMessage(deleteError));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-foreground">Message Portal</h2>
        <p className="mt-2 text-sm text-muted">
          Send a message to a client and keep the conversation history in your workspace.
        </p>
      </div>

      {error ? <Alert tone="error">{error}</Alert> : null}
      {loading ? <Spinner label="Loading messages" /> : null}

      {!loading && !hasMessageableClients ? (
        <div className="space-y-4">
          <EmptyState
            icon={MessageSquare}
            title="No clients yet"
            description="Add a client before sending a message."
          />
          <div className="flex justify-center">
            <Link href="/clients">
              <Button>Add Client</Button>
            </Link>
          </div>
        </div>
      ) : null}

      {!loading && hasMessageableClients ? (
        <div className="grid gap-4 xl:grid-cols-[280px_1fr]">
          <Card className="space-y-4 p-4">
            <Input
              label="Search clients"
              name="messageClientSearch"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by name"
              error={searchError}
            />
            <div className="max-h-[32rem] space-y-2 overflow-y-auto">
              {visibleClients.map((client) => {
                const conversation = conversationByClientId[client.id];
                const selected = client.id === selectedClientId;
                const sentCount = conversation ? countsByConversationId[conversation.id]?.sent ?? 0 : 0;
                const unreadCount = Math.max(
                  conversation?.unreadCountForOwner ?? 0,
                  conversation ? countsByConversationId[conversation.id]?.unread ?? 0 : 0,
                );

                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setFormError(null);
                      setViewingArchived(false);
                      clearMessageSelection();
                      resetReplyComposer();
                    }}
                    className={cn(
                      "w-full rounded-xl border px-3 py-3 text-left transition-colors",
                      selected
                        ? "border-accent/50 bg-background"
                        : "border-border bg-background/60 hover:border-accent/40",
                    )}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="block text-sm font-medium text-foreground">
                        {getClientFullName(client.firstName, client.lastName)}
                      </span>
                      {unreadCount > 0 ? (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f08a24] px-1.5 text-[11px] font-semibold leading-none text-white">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-1 block truncate text-xs text-muted">
                      Sent {sentCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card className="flex min-h-[32rem] flex-col p-4">
            {!selectedClient ? (
              <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl border border-border bg-background text-accent-secondary">
                  <MessageSquare className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-foreground">Select a client</h3>
                <p className="mt-2 max-w-md text-sm leading-6 text-muted">
                  Choose a client to view the conversation and send a message.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-3 border-b border-border pb-4">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">
                      {getClientFullName(selectedClient.firstName, selectedClient.lastName)}
                    </h3>
                    <p className="mt-1 text-sm text-muted">
                      {viewingArchived
                        ? "Archived messages are kept here and hidden from the conversation."
                        : selectedClient.clientUid
                          ? "This client account is linked and can retrieve messages in the iOS app."
                          : "Messages are saved here. The client can retrieve them in the iOS app with the email on file."}
                    </p>
                  </div>
                  <div className="inline-flex shrink-0 rounded-xl border border-border bg-background p-1">
                    <button
                      type="button"
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        viewingArchived ? "text-muted hover:text-foreground" : "bg-card text-foreground",
                      )}
                      aria-pressed={!viewingArchived}
                      onClick={() => {
                        setViewingArchived(false);
                        clearMessageSelection();
                      }}
                    >
                      Current
                    </button>
                    <button
                      type="button"
                      className={cn(
                        "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                        viewingArchived ? "bg-card text-foreground" : "text-muted hover:text-foreground",
                      )}
                      aria-pressed={viewingArchived}
                      onClick={() => {
                        setViewingArchived(true);
                        clearMessageSelection();
                        resetReplyComposer();
                      }}
                    >
                      Archived{archivedCount > 0 ? ` (${archivedCount})` : ""}
                    </button>
                  </div>
                </div>

                {visibleMessageIds.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3">
                    <label className="flex items-center gap-2 text-sm text-foreground">
                      <input
                        ref={selectAllRef}
                        type="checkbox"
                        checked={allVisibleSelected}
                        disabled={bulkBusy || deleting}
                        onChange={toggleSelectAll}
                        className="h-4 w-4 rounded border-border bg-background accent-accent"
                      />
                      Select all
                    </label>
                    {selectedVisibleIds.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted">{selectedVisibleIds.length} selected</span>
                        <Button
                          variant="archive"
                          size="sm"
                          disabled={bulkBusy || deleting}
                          onClick={() => void handleBulkArchive()}
                        >
                          {viewingArchived ? "Restore" : "Archive"}
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={bulkBusy || deleting}
                          onClick={() => void handleBulkReadState(true)}
                        >
                          Mark as read
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={bulkBusy || deleting}
                          onClick={() => void handleBulkReadState(false)}
                        >
                          Mark as unread
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={bulkBusy || deleting}
                          onClick={() => setConfirmingBulkDelete(true)}
                        >
                          Delete
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ) : null}

                <div className="flex-1 space-y-3 overflow-y-auto py-4">
                  {messagesError ? <Alert tone="error">{messagesError}</Alert> : null}
                  {messagesLoading ? <Spinner label="Loading conversation" /> : null}
                  {!messagesLoading && visibleMessages.length === 0 ? (
                    <p className="text-sm text-muted">
                      {viewingArchived
                        ? "No archived messages."
                        : "No messages yet. Send the first one below."}
                    </p>
                  ) : null}
                  {messageThreads.map((thread) => (
                    <MessageThread
                      key={thread.message.id}
                      node={thread}
                      isReply={false}
                      clientFirstName={selectedClient.firstName}
                      viewingArchived={viewingArchived}
                      archivingMessageId={archivingMessageId}
                      markingMessageId={markingMessageId}
                      deleting={deleting}
                      selectedMessageIds={selectedMessageIds}
                      onToggleSelect={toggleMessageSelection}
                      onMarkRead={(messageId) => void handleMarkRead(messageId)}
                      replyToMessageId={replyToMessage?.id ?? null}
                      replySubject={replySubject}
                      replyBody={replyBody}
                      replyError={replyError}
                      replying={replying}
                      onArchive={handleArchiveMessage}
                      onDelete={setDeletingMessage}
                      onReply={(message) => {
                        setReplyToMessage(message);
                        setReplySubject("");
                        setReplyBody("");
                        setReplyError(null);
                        setViewingArchived(false);
                        clearMessageSelection();
                      }}
                      onReplySubjectChange={setReplySubject}
                      onReplyBodyChange={setReplyBody}
                      onReplySubmit={handleReply}
                      onCancelReply={resetReplyComposer}
                    />
                  ))}
                </div>

                {viewingArchived ? null : (
                  <form className="space-y-3 border-t border-border pt-4" onSubmit={(event) => void handleSend(event)}>
                    {formError ? <Alert tone="error">{formError}</Alert> : null}
                    <Input
                      label="Subject"
                      name="messageSubject"
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      placeholder="Optional subject"
                    />
                    <Textarea
                      label="Message"
                      name="messageBody"
                      value={body}
                      onChange={(event) => setBody(event.target.value)}
                      placeholder="Write a message to this client"
                      required
                    />
                    <div className="flex justify-end">
                      <Button type="submit" disabled={sending}>
                        <Send className="h-4 w-4" />
                        {sending ? "Saving..." : "Send message"}
                      </Button>
                    </div>
                  </form>
                )}
              </>
            )}
          </Card>
        </div>
      ) : null}

      <ConfirmDialog
        key={deletingMessage?.id ?? "delete-message"}
        open={Boolean(deletingMessage)}
        title={deletingTopMessage ? "Delete thread" : "Delete message"}
        description={
          deletingTopMessage
            ? "This will permanently delete all messages in this thread. This cannot be undone."
            : "This will permanently delete the message from the conversation. This cannot be undone."
        }
        confirmLabel={deletingTopMessage ? "Delete thread" : "Delete message"}
        requireAcknowledgement
        acknowledgementLabel="I understand"
        busy={deleting}
        onConfirm={() => void handleDeleteMessage()}
        onClose={() => setDeletingMessage(null)}
      />

      <ConfirmDialog
        key={confirmingBulkDelete ? "delete-selected-messages" : "delete-selected-closed"}
        open={confirmingBulkDelete}
        title={bulkDeleteRemovesThreads ? "Delete selected threads" : "Delete selected messages"}
        description={
          bulkDeleteRemovesThreads
            ? "This will permanently delete the selected messages. Deleting a top message also deletes every message in that thread. This cannot be undone."
            : "This will permanently delete the selected messages from the conversation. This cannot be undone."
        }
        confirmLabel="Delete"
        requireAcknowledgement
        acknowledgementLabel="I understand"
        busy={deleting}
        onConfirm={() => void handleBulkDelete()}
        onClose={() => setConfirmingBulkDelete(false)}
      />
    </div>
  );
}

const MAX_THREAD_INDENT = 4;

function countThreadResponses(replies: MessageThreadNode[]): number {
  return replies.reduce((total, reply) => total + 1 + countThreadResponses(reply.replies), 0);
}

type MessageThreadProps = {
  node: MessageThreadNode;
  depth?: number;
  isReply: boolean;
  clientFirstName: string;
  viewingArchived: boolean;
  archivingMessageId: string | null;
  markingMessageId: string | null;
  deleting: boolean;
  selectedMessageIds: string[];
  onToggleSelect: (messageId: string) => void;
  onMarkRead: (messageId: string) => void;
  replyToMessageId: string | null;
  replySubject: string;
  replyBody: string;
  replyError: string | null;
  replying: boolean;
  onArchive: (messageId: string, archived: boolean) => Promise<void>;
  onDelete: (message: ConversationMessage) => void;
  onReply: (message: ConversationMessage) => void;
  onReplySubjectChange: (value: string) => void;
  onReplyBodyChange: (value: string) => void;
  onReplySubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
  onCancelReply: () => void;
};

function MessageThread({
  node,
  depth = 1,
  isReply,
  clientFirstName,
  viewingArchived,
  archivingMessageId,
  markingMessageId,
  deleting,
  selectedMessageIds,
  onToggleSelect,
  onMarkRead,
  replyToMessageId,
  replySubject,
  replyBody,
  replyError,
  replying,
  onArchive,
  onDelete,
  onReply,
  onReplySubjectChange,
  onReplyBodyChange,
  onReplySubmit,
  onCancelReply,
}: MessageThreadProps) {
  const { message, replies } = node;
  const composingReply = replyToMessageId === message.id;
  const indentReply = isReply && depth <= MAX_THREAD_INDENT;
  const orderedReplies = [...replies].sort(
    (left, right) => (right.message.createdAt?.getTime() ?? 0) - (left.message.createdAt?.getTime() ?? 0),
  );
  const responseCount = countThreadResponses(orderedReplies);
  const [responsesExpanded, setResponsesExpanded] = useState(true);
  const previousResponseCount = useRef(responseCount);
  const showResponseToggle = depth === 1 && responseCount > 0;
  const minimizedWithReplies = showResponseToggle && !responsesExpanded;
  const hiddenUnreadCount = minimizedWithReplies
    ? orderedReplies.reduce((total, reply) => total + countUnreadMessages(reply), 0)
    : 0;
  const isNewReply =
    isReply &&
    message.senderType === "client" &&
    (message.status === "sent" || message.status === "delivered");
  const hasNewReply = isNewReply || orderedReplies.some((reply) => countUnreadMessages(reply) > 0);

  useEffect(() => {
    if (responseCount > previousResponseCount.current) {
      setResponsesExpanded(true);
    }

    previousResponseCount.current = responseCount;
  }, [responseCount]);

  return (
    <div
      className={cn(
        "max-w-xl space-y-2",
        message.senderType === "owner" ? "ml-auto" : "",
        indentReply ? "pl-[50px]" : "",
      )}
    >
      <div
        className={cn(
          "rounded-2xl border px-4 py-3",
          minimizedWithReplies
            ? "border-[#d6b400] bg-[#f5d90a]/25"
            : message.senderType === "client"
              ? "border-accent/50 bg-accent/25"
              : isReply
                ? "border-neutral-500/40 bg-neutral-500/25"
                : "border-accent/30 bg-accent/10",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-2">
            <input
              type="checkbox"
              checked={selectedMessageIds.includes(message.id)}
              onChange={() => onToggleSelect(message.id)}
              aria-label="Select message"
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border bg-background accent-accent"
            />
            <p className="text-sm font-medium text-foreground">
              {message.subject || (message.senderType === "owner" ? "You" : clientFirstName)}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {hasNewReply ? (
              <span className="inline-flex rounded-full border border-accent/40 bg-accent/15 px-2 py-0.5 text-[11px] font-medium uppercase tracking-[0.12em] text-accent-secondary">
                New reply
              </span>
            ) : null}
            {hiddenUnreadCount > 0 ? (
              <span
                className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f08a24] px-1.5 text-[11px] font-semibold leading-none text-[#111019]"
                aria-label={`${hiddenUnreadCount} unread ${hiddenUnreadCount === 1 ? "message" : "messages"}`}
              >
                {hiddenUnreadCount > 99 ? "99+" : hiddenUnreadCount}
              </span>
            ) : null}
            <MessageStatusBadge
              status={message.status}
              senderType={message.senderType}
              marking={markingMessageId === message.id}
              threadUnread={depth === 1 && threadHasUnread(node)}
              onMarkRead={() => onMarkRead(message.id)}
            />
          </div>
        </div>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">{message.body}</p>
        <div className="mt-2 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">{formatActivityTime(message.sentAt ?? message.createdAt)}</p>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {showResponseToggle ? (
              <Button
                variant="secondary"
                size="sm"
                aria-expanded={responsesExpanded}
                aria-label={
                  responsesExpanded
                    ? "Minimize responses"
                    : hiddenUnreadCount > 0
                      ? `Expand ${responseCount} ${responseCount === 1 ? "response" : "responses"}, ${hiddenUnreadCount} unread`
                      : `Expand ${responseCount} ${responseCount === 1 ? "response" : "responses"}`
                }
                onClick={() => setResponsesExpanded((expanded) => !expanded)}
              >
                {responsesExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                {responsesExpanded ? "Minimize" : `Expand (${responseCount})`}
              </Button>
            ) : null}
            {viewingArchived ? null : (
              <Button variant="secondary" size="sm" disabled={deleting} onClick={() => onReply(message)}>
                <Reply className="h-4 w-4" />
                Reply
              </Button>
            )}
            <Button
              variant={viewingArchived ? "restore" : "archive"}
              size="sm"
              disabled={archivingMessageId === message.id || deleting}
              onClick={() => void onArchive(message.id, !viewingArchived)}
            >
              {viewingArchived ? <RotateCcw className="h-4 w-4" /> : <Archive className="h-4 w-4" />}
              {archivingMessageId === message.id
                ? viewingArchived
                  ? "Restoring..."
                  : "Archiving..."
                : viewingArchived
                  ? "Restore"
                  : "Archive"}
            </Button>
            <Button
              variant="danger"
              size="sm"
              disabled={archivingMessageId === message.id || deleting}
              onClick={() => onDelete(message)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>
      {composingReply ? (
        <form
          className={cn(
            "space-y-3 rounded-2xl border border-neutral-500/40 bg-neutral-500/25 px-4 py-3",
            depth < MAX_THREAD_INDENT ? "ml-[50px]" : "",
          )}
          onSubmit={(event) => void onReplySubmit(event)}
        >
          {replyError ? <Alert tone="error">{replyError}</Alert> : null}
          <Input
            label="Subject"
            name={`replySubject-${message.id}`}
            value={replySubject}
            onChange={(event) => onReplySubjectChange(event.target.value)}
            placeholder="Optional subject"
          />
          <Textarea
            label="Reply"
            name={`replyBody-${message.id}`}
            value={replyBody}
            onChange={(event) => onReplyBodyChange(event.target.value)}
            placeholder="Write a reply"
            required
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onCancelReply}>
              Cancel
            </Button>
            <Button type="submit" disabled={replying}>
              <Send className="h-4 w-4" />
              {replying ? "Saving..." : "Send reply"}
            </Button>
          </div>
        </form>
      ) : null}
      {orderedReplies.length > 0 && (depth > 1 || responsesExpanded) ? (
        <div className="space-y-2">
          {orderedReplies.map((reply) => (
            <MessageThread
              key={reply.message.id}
              node={reply}
              depth={depth + 1}
              isReply
              clientFirstName={clientFirstName}
              viewingArchived={viewingArchived}
              archivingMessageId={archivingMessageId}
              markingMessageId={markingMessageId}
              deleting={deleting}
              selectedMessageIds={selectedMessageIds}
              onToggleSelect={onToggleSelect}
              onMarkRead={onMarkRead}
              replyToMessageId={replyToMessageId}
              replySubject={replySubject}
              replyBody={replyBody}
              replyError={replyError}
              replying={replying}
              onArchive={onArchive}
              onDelete={onDelete}
              onReply={onReply}
              onReplySubjectChange={onReplySubjectChange}
              onReplyBodyChange={onReplyBodyChange}
              onReplySubmit={onReplySubmit}
              onCancelReply={onCancelReply}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
