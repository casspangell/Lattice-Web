"use client";

import { FormEvent, useMemo, useState } from "react";
import Link from "next/link";
import { MessageSquare, Send } from "lucide-react";
import { MessageStatusBadge } from "@/components/messages/MessageStatusBadge";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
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
import { sendOwnerMessage } from "@/lib/messaging";
import { cn, formatActivityTime, getClientFullName } from "@/lib/utils";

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

  const loading = clientsLoading || conversationsLoading;
  const error = clientsError || conversationsError;
  const hasMessageableClients = clients.some(
    (client) => client.status !== "archived" || conversationByClientId[client.id],
  );
  const searchError =
    search.trim() && visibleClients.length === 0 ? "No matching clients." : undefined;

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

                return (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      setSelectedClientId(client.id);
                      setFormError(null);
                    }}
                    className={cn(
                      "w-full rounded-xl border px-3 py-3 text-left transition-colors",
                      selected
                        ? "border-accent/50 bg-background"
                        : "border-border bg-background/60 hover:border-accent/40",
                    )}
                  >
                    <span className="block text-sm font-medium text-foreground">
                      {getClientFullName(client.firstName, client.lastName)}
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
                <div className="border-b border-border pb-4">
                  <h3 className="text-lg font-semibold text-foreground">
                    {getClientFullName(selectedClient.firstName, selectedClient.lastName)}
                  </h3>
                  <p className="mt-1 text-sm text-muted">
                    {selectedClient.clientUid
                      ? "This client account is linked."
                      : "Messages are saved here. The client iOS app is not connected yet."}
                  </p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto py-4">
                  {messagesError ? <Alert tone="error">{messagesError}</Alert> : null}
                  {messagesLoading ? <Spinner label="Loading conversation" /> : null}
                  {!messagesLoading && messages.length === 0 ? (
                    <p className="text-sm text-muted">No messages yet. Send the first one below.</p>
                  ) : null}
                  {messages.map((message) => (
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
                      <p className="mt-2 text-xs text-muted">{formatActivityTime(message.sentAt ?? message.createdAt)}</p>
                    </div>
                  ))}
                </div>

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
              </>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
