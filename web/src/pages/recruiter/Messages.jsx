import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Loader2, MessageSquarePlus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { messageApi } from "@/lib/api/messages";
import { usersApi } from "@/lib/api/users";
import { useAuth } from "@/context/useAuth";

function Avatar({ name, size = "md" }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
  const sz = size === "lg" ? "h-14 w-14 text-base" : "h-11 w-11 text-sm";
  return (
    <div
      className={`flex items-center justify-center font-semibold rounded-full shrink-0 bg-primary/10 text-primary ${sz}`}
    >
      {initials}
    </div>
  );
}

function formatShortTime(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay)
    return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const diffDays = Math.floor((now - d) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return d.toLocaleDateString([], { weekday: "short" });
  return d.toLocaleDateString([], { day: "numeric", month: "short" });
}

export default function Messages() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState("");
  const [coaches, setCoaches] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");

  const currentUserId = currentUser?.UserID || currentUser?.id;

  // ── Fetch conversations ──
  useEffect(() => {
    const fetchConversations = async () => {
      if (!currentUserId) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await messageApi.getAll(100);
        const data = res.data || res;
        const allMessages = data?.messages || [];

        if (allMessages.length === 0) {
          setConversations([]);
          setLoading(false);
          return;
        }

        const conversationMap = new Map();

        for (const msg of allMessages) {
          let otherId = null;
          let otherFirstName = null;
          let otherLastName = null;
          let isUnread = false;

          if (msg.ReceiverID === currentUserId) {
            otherId = msg.SenderID;
            otherFirstName = msg.senderFirstName;
            otherLastName = msg.senderLastName;
            isUnread = !msg.isRead;
          } else if (msg.SenderID === currentUserId) {
            otherId = msg.ReceiverID;
            otherFirstName = msg.receiverFirstName;
            otherLastName = msg.receiverLastName;
            isUnread = false;
          }

          if (!otherId) continue;

          const existing = conversationMap.get(otherId);
          const msgDate = new Date(msg.createdAt);
          const existingDate = existing ? new Date(existing.createdAt) : null;

          if (!existing || msgDate > existingDate) {
            conversationMap.set(otherId, {
              otherId,
              otherFirstName: otherFirstName || "Unknown",
              otherLastName: otherLastName || "User",
              lastMessage: msg.message || "",
              createdAt: msg.createdAt || new Date().toISOString(),
              unread: isUnread,
            });
          }
        }

        const conversationList = Array.from(conversationMap.values());
        conversationList.sort(
          (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
        );

        setConversations(conversationList);
        setError(null);
      } catch (err) {
        console.error("Failed to fetch conversations:", err);
        setError(err.message || "Failed to load messages");
        setConversations([]);
      } finally {
        setLoading(false);
      }
    };

    if (currentUserId) {
      fetchConversations();
    }
  }, [currentUserId]);

  // ── Fetch coaches for new message picker ──
  useEffect(() => {
    const fetchCoaches = async () => {
      try {
        const res = await usersApi.getCoaches();
        const data = res.data || res;
        setCoaches(Array.isArray(data) ? data : []);
      } catch (err) {
        setCoaches([]);
      }
    };
    fetchCoaches();
  }, []);

  // ── Filter conversations by search ──
  const filtered = useMemo(() => {
    if (!query.trim()) return conversations;
    const q = query.toLowerCase();
    return conversations.filter((c) =>
      `${c.otherFirstName} ${c.otherLastName}`.toLowerCase().includes(q),
    );
  }, [conversations, query]);

  // ── Filter coaches for picker ──
  const filteredCoaches = useMemo(() => {
    if (!pickerQuery.trim()) return coaches;
    const q = pickerQuery.toLowerCase();
    return coaches.filter((c) =>
      `${c.firstName} ${c.lastName}`.toLowerCase().includes(q),
    );
  }, [coaches, pickerQuery]);

  const totalUnread = conversations.filter((c) => c.unread).length;

  return (
    <AppLayout role="recruiter" title="Messages">
      <div className="max-w-2xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
        {/* Header row */}
        <div className="flex items-center justify-between mb-1 shrink-0">
          <div>
            {totalUnread > 0 && (
              <p className="text-sm text-muted-foreground">
                {totalUnread} unread conversation{totalUnread > 1 ? "s" : ""}
              </p>
            )}
          </div>

          {/* New message button */}
          <Dialog open={pickerOpen} onOpenChange={setPickerOpen}>
            <DialogTrigger asChild>
              <Button size="sm">
                <MessageSquarePlus className="w-4 h-4 mr-2" />
                New message
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Start a new conversation</DialogTitle>
              </DialogHeader>
              <div className="relative mb-3">
                <Search className="absolute w-4 h-4 -translate-y-1/2 pointer-events-none left-3 top-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search coaches..."
                  className="pl-9"
                  value={pickerQuery}
                  onChange={(e) => setPickerQuery(e.target.value)}
                  autoFocus
                />
              </div>
              <div className="overflow-y-auto divide-y max-h-80">
                {filteredCoaches.length === 0 ? (
                  <p className="py-6 text-sm text-center text-muted-foreground">
                    {pickerQuery
                      ? "No coaches found matching your search."
                      : "No coaches available."}
                  </p>
                ) : (
                  filteredCoaches.map((c) => (
                    <button
                      key={c.UserID}
                      onClick={() => {
                        setPickerOpen(false);
                        navigate(`/recruiter/messages/${c.UserID}`);
                      }}
                      className="flex items-center w-full gap-3 px-2 py-3 text-left transition-colors hover:bg-accent/50"
                    >
                      <Avatar name={`${c.firstName} ${c.lastName}`} />
                      <div className="min-w-0">
                        <p className="font-medium truncate">
                          {c.firstName} {c.lastName}
                        </p>
                        <p className="text-xs truncate text-muted-foreground">
                          Coach
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Search */}
        <div className="relative mb-3 shrink-0">
          <Search className="absolute w-4 h-4 -translate-y-1/2 pointer-events-none left-3 top-1/2 text-muted-foreground" />
          <Input
            placeholder="Search coaches..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        {/* Conversation list */}
        <div className="flex-1 overflow-y-auto border divide-y rounded-lg bg-card divide-border">
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center gap-2 py-16 text-center">
              <p className="text-destructive">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.location.reload()}
              >
                Retry
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20 text-center">
              <div className="flex items-center justify-center w-16 h-16 rounded-full bg-muted">
                <MessageSquarePlus className="w-7 h-7 text-muted-foreground" />
              </div>
              <div>
                <p className="font-medium">No conversations yet</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Start a conversation with a coach to begin.
                </p>
              </div>
              <Button onClick={() => setPickerOpen(true)}>
                Send first message
              </Button>
            </div>
          ) : (
            filtered.map((c) => {
              const name = `${c.otherFirstName} ${c.otherLastName}`;
              return (
                <button
                  key={c.otherId}
                  onClick={() => navigate(`/recruiter/messages/${c.otherId}`)}
                  className="flex items-center w-full gap-3 px-4 py-3.5 text-left transition-colors hover:bg-accent/40 active:bg-accent/60"
                >
                  <div className="relative">
                    <Avatar name={name} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2 mb-0.5">
                      <p
                        className={`truncate ${c.unread ? "font-semibold" : "font-medium"}`}
                      >
                        {name}
                      </p>
                      <span className="text-xs shrink-0 text-muted-foreground">
                        {formatShortTime(c.createdAt)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className={`text-sm truncate ${c.unread ? "font-medium text-foreground" : "text-muted-foreground"}`}
                      >
                        {c.lastMessage}
                      </p>
                      {c.unread && (
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary" />
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </AppLayout>
  );
}
