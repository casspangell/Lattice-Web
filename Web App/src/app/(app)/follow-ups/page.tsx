"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Archive, MessageSquare, RotateCcw, Send, Trash2 } from "lucide-react";
import { ConversationActionsMenu } from "@/components/messages/ConversationActionsMenu";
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
import { deleteMessage, markConversationReadByOwner, sendOwnerMessage, setMessageArchived } from "@/lib/messaging";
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

  const conversationByClientId = useMemo(() => {
    return Object.fromEntries(conversations.map((conversation) => [conversation.clientId, conversation]));
  }, [conversations]);
  const conversationIds = useMemo(() => conversations.map((conversation) => conversation.id), [conversations]);
  const sentCountsByConversationId = useConversationSentCounts(user?.uid, conversationIds);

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
        const leftUnread = leftConversation?.unreadCountForOwner ?? 0;
        const rightUnread = rightConversation?.unreadCountForOwner ?? 0;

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
  }, [clients, conversationByClientId, search]);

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
  const archivedCount = useMemo(() => messages.filter((message) => message.archived).length, [messages]);

  const loading = clientsLoading || conversationsLoading;
  const error = clientsError || conversationsError;
  const hasMessageableClients = clients.some(
    (client) => client.status !== "archived" || conversationByClientId[client.id],
  );
  const searchError =
    search.trim() && visibleClients.length === 0 ? "No matching clients." : undefined;

  useEffect(() => {
    if (!user || !selectedConversation || selectedConversation.unreadCountForOwner === 0) {
      return;
    }

    void markConversationReadByOwner(user.uid, selectedConversation.id).catch(() => {
      // The conversation can still be read if the unread count cannot be cleared yet.
    });
  }, [selectedConversation, user]);

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user || !selectedClient) {
      setFormError("Select a client before sending a message.");
      return;
    }

    if (!body.trim()) {
      setFormError("Enter a message before sending.");
      return;
    }

    setSending(true);
    setFormError(null);

    try {
      await sendOwnerMessage(user.uid, selectedClient.id, {
        subject,
        body,
        status: "sent",
      });
      setSubject("");
      setBody("");
      notify("success", "Message saved.");
    } catch (sendError) {
      const message = getFirestoreErrorMessage(sendError);
      setFormError(message);
      notify("error", message);
    } finally {
      setSending(false);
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

    setDeleting(true);

    try {
      await deleteMessage(user.uid, selectedConversation.id, deletingMessage.id);
      setDeletingMessage(null);
      notify("success", "Message deleted.");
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
                const sentCount = conversation ? sentCountsByConversationId[conversation.id] ?? 0 : 0;
                const unreadCount = conversation?.unreadCountForOwner ?? 0;

                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setFormError(null);
                      setViewingArchived(false);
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
                  <ConversationActionsMenu
                    viewingArchived={viewingArchived}
                    archivedCount={archivedCount}
                    onViewConversation={() => setViewingArchived(false)}
                    onViewArchived={() => setViewingArchived(true)}
                  />
                </div>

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
                  {visibleMessages.map((message) => (
                    <div
                      key={message.id}
                      className={cn(
                        "max-w-xl rounded-2xl border px-4 py-3",
                        message.senderType === "owner"
                          ? "ml-auto border-accent/30 bg-accent/10"
                          : "border-border bg-background",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium text-foreground">
                          {message.subject || (message.senderType === "owner" ? "You" : selectedClient.firstName)}
                        </p>
                        <MessageStatusBadge status={message.status} />
                      </div>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground">{message.body}</p>
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <p className="text-xs text-muted">{formatActivityTime(message.sentAt ?? message.createdAt)}</p>
                        <div className="flex items-center gap-2">
                          <Button
                            variant={viewingArchived ? "restore" : "archive"}
                            size="sm"
                            disabled={archivingMessageId === message.id || deleting}
                            onClick={() => void handleArchiveMessage(message.id, !viewingArchived)}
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
                            onClick={() => setDeletingMessage(message)}
                          >
                            <Trash2 className="h-4 w-4" />
                            Delete
                          </Button>
                        </div>
                      </div>
                    </div>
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
        title="Delete message"
        description="This will permanently delete the message from the conversation. This cannot be undone."
        confirmLabel="Delete message"
        requireAcknowledgement
        busy={deleting}
        onConfirm={() => void handleDeleteMessage()}
        onClose={() => setDeletingMessage(null)}
      />
    </div>
  );
}
