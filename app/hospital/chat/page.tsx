"use client";

import { useAuth } from "@/hooks/use-auth";
import { EmptyState } from "@/components/shared/empty-state";
import { HospitalChatMessage } from "@/types/database";
import { useEffect, useState, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  MessageSquare,
  Send,
  ArrowLeft,
  ArrowDown,
  User,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isToday, isYesterday } from "date-fns";

interface ChatThread {
  id: string;
  patient_id: string;
  hospital_id: string;
  created_at: string;
  patient_name: string;
  last_message_content: string;
  last_message_time: string;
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

export default function HospitalChatPage() {
  const { user, supabase } = useAuth();
  const [hospitalId, setHospitalId] = useState<string | null>(null);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [selectedChat, setSelectedChat] = useState<ChatThread | null>(null);
  const [messages, setMessages] = useState<HospitalChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showScrollButton, setShowScrollButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "instant",
    });
  }, []);

  const fetchChats = useCallback(
    async (hospId: string) => {
      const { data } = await supabase
        .from("hospital_chats")
        .select("id, patient_id, hospital_id, created_at")
        .eq("hospital_id", hospId)
        .order("created_at", { ascending: false });

      if (!data || data.length === 0) {
        setChats([]);
        return;
      }

      const patientIds = [...new Set(data.map((c) => c.patient_id))];
      let patientMap: Record<string, string> = {};
      if (patientIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("user_id, full_name")
          .in("user_id", patientIds);
        if (profiles) {
          patientMap = Object.fromEntries(
            profiles.map((p: any) => [p.user_id, p.full_name])
          );
        }
      }

      const threads: ChatThread[] = await Promise.all(
        data.map(async (c: any) => {
          const { data: msgs } = await supabase
            .from("hospital_chat_messages")
            .select("content, created_at")
            .eq("chat_id", c.id)
            .order("created_at", { ascending: false })
            .limit(1);

          const lastMsg = msgs?.[0];
          return {
            ...c,
            patient_name: patientMap[c.patient_id] || "Patient",
            last_message_content: lastMsg?.content || "",
            last_message_time: lastMsg?.created_at || c.created_at,
          };
        })
      );

      threads.sort(
        (a, b) =>
          new Date(b.last_message_time).getTime() -
          new Date(a.last_message_time).getTime()
      );

      setChats(threads);
    },
    [supabase]
  );

  useEffect(() => {
    if (!user) return;

    const init = async () => {
      const { data: hosp } = await supabase
        .from("hospitals")
        .select("id")
        .eq("user_id", user.id)
        .single();

      if (!hosp) {
        setLoading(false);
        return;
      }

      setHospitalId(hosp.id);
      await fetchChats(hosp.id);
      setLoading(false);
    };

    init();
  }, [user, supabase, fetchChats]);

  const fetchMessages = useCallback(
    async (chatId: string) => {
      const { data } = await supabase
        .from("hospital_chat_messages")
        .select("*")
        .eq("chat_id", chatId)
        .order("created_at", { ascending: true });
      setMessages(data || []);
      setTimeout(() => scrollToBottom(false), 50);
    },
    [supabase, scrollToBottom]
  );

  useEffect(() => {
    if (!selectedChat) return;

    fetchMessages(selectedChat.id);

    const channel = supabase
      .channel(`hospital-chat-${selectedChat.id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "hospital_chat_messages",
          filter: `chat_id=eq.${selectedChat.id}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as HospitalChatMessage]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedChat, supabase, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const handleScroll = () => {
    const container = messagesContainerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    setShowScrollButton(scrollHeight - scrollTop - clientHeight > 100);
  };

  const sendMessage = async () => {
    if (!newMessage.trim() || !selectedChat || !user) return;
    setSending(true);

    const { error } = await supabase.from("hospital_chat_messages").insert({
      chat_id: selectedChat.id,
      sender_id: user.id,
      content: newMessage.trim(),
    });

    if (!error && hospitalId) {
      setNewMessage("");
      fetchChats(hospitalId);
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

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  if (loading) return <ChatSkeleton />;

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
      {/* Chat list */}
      <div
        className={cn(
          "w-full md:w-80 border-r flex flex-col shrink-0",
          selectedChat && "hidden md:flex"
        )}
      >
        <div className="p-4 border-b">
          <h2 className="font-semibold">Messages</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Patient conversations
          </p>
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
                  onClick={() => setSelectedChat(chat)}
                  className={cn(
                    "w-full text-left px-4 py-3 hover:bg-muted/50 transition-colors border-b border-border/40",
                    selectedChat?.id === chat.id &&
                      "bg-cyan-50/50 dark:bg-cyan-950/20"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-600 shrink-0 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-400">
                      <User className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-medium truncate">
                          {chat.patient_name}
                        </p>
                        <span className="text-[10px] text-muted-foreground shrink-0">
                          {format(new Date(chat.last_message_time), "MMM d")}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {chat.last_message_content || "No messages yet"}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Message area */}
      <div
        className={cn(
          "flex-1 flex flex-col",
          !selectedChat && "hidden md:flex"
        )}
      >
        {!selectedChat ? (
          <EmptyState
            icon={<MessageSquare className="size-6" />}
            title="No chat selected"
            description="Select a conversation from the list to start messaging."
          />
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center gap-3 p-4 border-b bg-card">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setSelectedChat(null)}
              >
                <ArrowLeft className="size-4" />
              </Button>
              <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-cyan-100 to-teal-100 text-cyan-600 dark:from-cyan-900 dark:to-teal-900 dark:text-cyan-400">
                <User className="size-5" />
              </div>
              <div>
                <p className="font-medium text-sm">
                  {selectedChat.patient_name}
                </p>
                <p className="text-xs text-muted-foreground">
                  Patient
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
                    No messages in this conversation yet.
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

            {/* Input */}
            <div className="p-3 border-t bg-card flex gap-2 items-end">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Type a message..."
                disabled={sending}
                className="flex-1 h-10 rounded-full px-4"
              />
              <Button
                onClick={sendMessage}
                disabled={!newMessage.trim() || sending}
                size="icon"
                className="h-10 w-10 rounded-full shrink-0 bg-linear-to-r from-cyan-600 to-teal-600 text-white hover:from-cyan-700 hover:to-teal-700"
              >
                <Send className="size-4" />
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
