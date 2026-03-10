"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { HospitalChatMessage } from "@/types/database";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { formatDistanceToNow, format, isToday, isYesterday } from "date-fns";
import {
  MessageSquare,
  Plus,
  Send,
  ArrowLeft,
  ArrowDown,
  Building2,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface HospitalChatWithDetails {
  id: string;
  patient_id: string;
  hospital_id: string;
  created_at: string;
  hospital: { name: string } | null;
  last_message: HospitalChatMessage | null;
}

interface AppointmentHospital {
  id: string;
  name: string;
}

function formatMessageDate(dateStr: string): string {
  const d = new Date(dateStr);
  if (isToday(d)) return "Today";
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMM d, yyyy");
}

function ChatSkeleton() {
  return (
    <div className="flex h-[calc(100vh-8rem)] rounded-xl border bg-card overflow-hidden">
      <div className="w-80 border-r p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <Skeleton className="h-10 w-10 rounded-full shrink-0" />
            <div className="flex-1 space-y-1.5">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3 w-40" />
            </div>
          </div>
        ))}
      </div>
      <div className="flex-1" />
    </div>
  );
}

export default function ChatPage() {
  const { user, supabase, loading } = useAuth();
  const [chats, setChats] = useState<HospitalChatWithDetails[]>([]);
  const [selectedChatId, setSelectedChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<HospitalChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [fetching, setFetching] = useState(true);
  const [sending, setSending] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [appointmentHospitals, setAppointmentHospitals] = useState<
    AppointmentHospital[]
  >([]);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(
    (smooth = true) => {
      messagesEndRef.current?.scrollIntoView({
        behavior: smooth ? "smooth" : "instant",
      });
    },
    []
  );

  const fetchChats = useCallback(async () => {
    if (!user) return;
    const { data: chatsData } = await supabase
      .from("hospital_chats")
      .select("*, hospital:hospitals(name)")
      .eq("patient_id", user.id)
      .order("created_at", { ascending: false });

    if (!chatsData) {
      setFetching(false);
      return;
    }

    const withLastMessage = await Promise.all(
      chatsData.map(async (chat: any) => {
        const { data: msgs } = await supabase
          .from("hospital_chat_messages")
          .select("*")
          .eq("chat_id", chat.id)
          .order("created_at", { ascending: false })
          .limit(1);
        const hosp = Array.isArray(chat.hospital) ? chat.hospital[0] : chat.hospital;
        return {
          ...chat,
          hospital: hosp,
          last_message: msgs?.[0] ?? null,
        } as HospitalChatWithDetails;
      })
    );

    setChats(withLastMessage);
    setFetching(false);
  }, [user, supabase]);

  useEffect(() => {
    fetchChats();
  }, [fetchChats]);

  useEffect(() => {
    if (!user) return;
    const fetchHospitals = async () => {
      const { data } = await supabase
        .from("appointments")
        .select("hospital_id, hospital:hospitals(id, name)")
        .eq("patient_id", user.id);

      if (data) {
        const unique = new Map<string, AppointmentHospital>();
        data.forEach((apt: any) => {
          const hosp = Array.isArray(apt.hospital) ? apt.hospital[0] : apt.hospital;
          if (hosp && !unique.has(hosp.id)) {
            unique.set(hosp.id, { id: hosp.id, name: hosp.name });
          }
        });
        setAppointmentHospitals(Array.from(unique.values()));
      }
    };
    fetchHospitals();
  }, [user, supabase]);

  useEffect(() => {
    if (!selectedChatId || !supabase) return;

    const fetchMessages = async () => {
      const { data } = await supabase
        .from("hospital_chat_messages")
        .select("*")
        .eq("chat_id", selectedChatId)
        .order("created_at", { ascending: true });
      if (data) {
        setMessages(data);
        setTimeout(() => scrollToBottom(false), 50);
      }
    };
    fetchMessages();

    const channel = supabase
      .channel(`hospital_messages:${selectedChatId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "hospital_chat_messages",
          filter: `chat_id=eq.${selectedChatId}`,
        },
        (payload: { new: HospitalChatMessage }) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedChatId, supabase, scrollToBottom]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    setShowScrollButton(scrollHeight - scrollTop - clientHeight > 100);
  };

  const handleSend = async () => {
    if (!user || !selectedChatId || !newMessage.trim()) return;
    setSending(true);
    const { error } = await supabase.from("hospital_chat_messages").insert({
      chat_id: selectedChatId,
      sender_id: user.id,
      content: newMessage.trim(),
    });
    if (error) {
      toast.error("Failed to send message");
    } else {
      setNewMessage("");
    }
    setSending(false);
  };

  const handleDeleteMessage = async (id: string) => {
    if (!user) return;
    const confirm = window.confirm("Delete this message?");
    if (!confirm) return;

    const { error } = await supabase
      .from("hospital_chat_messages")
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Failed to delete message");
      return;
    }

    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const handleStartChat = async (hospitalId: string) => {
    if (!user) return;

    const { data: existing } = await supabase
      .from("hospital_chats")
      .select("id")
      .eq("patient_id", user.id)
      .eq("hospital_id", hospitalId)
      .maybeSingle();

    if (existing) {
      setSelectedChatId(existing.id);
      setNewChatOpen(false);
      return;
    }

    const { data: newChat, error } = await supabase
      .from("hospital_chats")
      .insert({ patient_id: user.id, hospital_id: hospitalId })
      .select()
      .single();

    if (error) {
      toast.error("Failed to create chat");
    } else if (newChat) {
      setSelectedChatId(newChat.id);
      setNewChatOpen(false);
      fetchChats();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const selectedChat = chats.find((c) => c.id === selectedChatId);

  if (loading || fetching) return <ChatSkeleton />;

  const groupedMessages: { date: string; messages: HospitalChatMessage[] }[] = [];
  messages.forEach((msg) => {
    const dateKey = formatMessageDate(msg.created_at);
    const last = groupedMessages[groupedMessages.length - 1];
    if (last && last.date === dateKey) {
      last.messages.push(msg);
    } else {
      groupedMessages.push({ date: dateKey, messages: [msg] });
    }
  });

  return (
    <div className="flex h-[calc(100vh-8rem)] rounded-xl border bg-card overflow-hidden shadow-sm">
      {/* Chat list sidebar */}
      <div
        className={cn(
          "w-full md:w-80 border-r flex flex-col shrink-0",
          selectedChatId && "hidden md:flex"
        )}
      >
        <div className="p-4 border-b flex items-center justify-between">
          <h2 className="font-semibold">Chats</h2>
          <Button
            size="sm"
            className="gap-1 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
            onClick={() => setNewChatOpen(true)}
          >
            <Plus className="size-4" />
            New
          </Button>
        </div>
        <ScrollArea className="flex-1">
          {chats.length === 0 ? (
            <div className="p-6 text-center">
              <MessageSquare
                size={24}
                className="mx-auto text-muted-foreground mb-2"
              />
              <p className="text-sm text-muted-foreground">
                No conversations yet
              </p>
            </div>
          ) : (
            <div>
              {chats.map((chat) => (
                <button
                  key={chat.id}
                  onClick={() => setSelectedChatId(chat.id)}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border/40",
                    selectedChatId === chat.id &&
                      "bg-cyan-50/50 dark:bg-cyan-950/20"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-600 shrink-0 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-400">
                      <Building2 className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium truncate">
                          {chat.hospital?.name ?? "Hospital"}
                        </p>
                        {chat.last_message && (
                          <span className="text-[10px] text-muted-foreground shrink-0">
                            {formatDistanceToNow(
                              new Date(chat.last_message.created_at),
                              { addSuffix: false }
                            )}
                          </span>
                        )}
                      </div>
                      {chat.last_message ? (
                        <p className="text-xs text-muted-foreground truncate mt-0.5">
                          {chat.last_message.sender_id === user?.id
                            ? "You: "
                            : ""}
                          {chat.last_message.content}
                        </p>
                      ) : (
                        <p className="text-xs text-muted-foreground italic mt-0.5">
                          No messages yet
                        </p>
                      )}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Chat messages area */}
      <div
        className={cn(
          "flex-1 flex flex-col",
          !selectedChatId && "hidden md:flex"
        )}
      >
        {selectedChat ? (
          <>
            {/* Chat header */}
            <div className="p-4 border-b flex items-center gap-3 bg-card">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedChatId(null)}
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-600 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-400">
                <Building2 className="size-5" />
              </div>
              <div>
                <p className="font-medium text-sm">
                  {selectedChat.hospital?.name ?? "Hospital"}
                </p>
                <p className="text-xs text-muted-foreground">
                  Message the hospital — a staff member will respond
                </p>
              </div>
            </div>

            {/* Messages */}
            <div
              ref={messagesContainerRef}
              onScroll={handleScroll}
              className="flex-1 overflow-y-auto p-4 space-y-1 bg-muted/10 relative"
            >
              {messages.length === 0 && (
                <div className="flex flex-col items-center justify-center h-full text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-muted/80 text-muted-foreground mb-3">
                    <MessageSquare size={22} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Start the conversation by sending a message.
                  </p>
                </div>
              )}

              {groupedMessages.map((group) => (
                <div key={group.date}>
                  <div className="flex items-center justify-center my-4">
                    <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground font-medium">
                      {group.date}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {group.messages.map((msg) => {
                      const isSent = msg.sender_id === user?.id;
                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex",
                            isSent ? "justify-end" : "justify-start"
                          )}
                        >
                          <div
                            className={cn(
                              "max-w-[75%] rounded-2xl px-4 py-2.5 shadow-sm",
                              isSent
                                ? "bg-linear-to-br from-cyan-600 to-teal-600 text-white rounded-br-md"
                                : "bg-card border border-border/60 rounded-bl-md"
                            )}
                          >
                            <div className="flex items-start gap-2">
                              <p className="text-sm whitespace-pre-wrap leading-relaxed flex-1">
                                {msg.content}
                              </p>
                              {isSent && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteMessage(msg.id)}
                                  className={cn(
                                    "ml-1 mt-0.5 text-[10px] opacity-60 hover:opacity-100 transition",
                                    isSent
                                      ? "text-white"
                                      : "text-muted-foreground"
                                  )}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </div>
                            <p
                              className={cn(
                                "text-[10px] mt-1.5",
                                isSent
                                  ? "text-white/60"
                                  : "text-muted-foreground"
                              )}
                            >
                              {format(new Date(msg.created_at), "h:mm a")}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
              <div ref={messagesEndRef} />

              {showScrollButton && (
                <button
                  onClick={() => scrollToBottom()}
                  className="sticky bottom-2 left-1/2 -translate-x-1/2 flex h-8 w-8 items-center justify-center rounded-full bg-card border shadow-md transition-colors hover:bg-muted"
                >
                  <ArrowDown size={14} />
                </button>
              )}
            </div>

            {/* Message input */}
            <div className="p-3 border-t bg-card flex gap-2 items-end">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                className="flex-1 h-10 rounded-full px-4"
              />
              <Button
                onClick={handleSend}
                disabled={sending || !newMessage.trim()}
                size="icon"
                className="h-10 w-10 rounded-full shrink-0 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              >
                <Send className="size-4" />
              </Button>
            </div>
          </>
        ) : (
          <EmptyState
            icon={<MessageSquare className="size-6" />}
            title="No chat selected"
            description="Select a conversation from the sidebar or start a new one."
          />
        )}
      </div>

      {/* New chat dialog */}
      <Dialog open={newChatOpen} onOpenChange={setNewChatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Message Hospital</DialogTitle>
            <DialogDescription>
              Select a hospital to start a conversation. A staff member will respond to your message.
            </DialogDescription>
          </DialogHeader>
          {appointmentHospitals.length === 0 ? (
            <div className="text-center py-6">
              <Stethoscope
                size={24}
                className="mx-auto text-muted-foreground mb-2"
              />
              <p className="text-sm text-muted-foreground">
                You need to have at least one appointment to message a hospital.
              </p>
            </div>
          ) : (
            <div className="space-y-1 max-h-64 overflow-y-auto">
              {appointmentHospitals.map((hosp) => (
                <button
                  key={hosp.id}
                  onClick={() => handleStartChat(hosp.id)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg hover:bg-muted/70 transition-colors text-left"
                >
                  <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-600 shrink-0 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-400">
                    <Building2 className="size-5" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{hosp.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Click to start conversation
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
