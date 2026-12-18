import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { ArrowLeft, Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Bubble, BubbleContent, BubbleGroup } from "@/components/ui/bubble";
import { useAuth } from "@/context/useAuth";
import { messageApi } from "@/lib/api/messages";

function Avatar({ name }) {
  const initials = (name || "?")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join("");
  return (
    <div className="flex items-center justify-center text-xs font-bold rounded-full w-9 h-9 shrink-0 bg-primary/10 text-primary">
      {initials}
    </div>
  );
}

function formatTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateLabel(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  if (sameDay) return "Today";
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return "Yesterday";
  return d.toLocaleDateString([], {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}

function insertDateSeparators(messages) {
  const result = [];
  let lastDate = null;
  for (const m of messages) {
    const d = new Date(m.createdAt).toDateString();
    if (d !== lastDate) {
      result.push({
        type: "date",
        date: m.createdAt,
        id: `date-${m.createdAt}`,
      });
      lastDate = d;
    }
    result.push({ type: "message", ...m });
  }
  return result;
}

export default function Chat({ role = "recruiter" }) {
  const { otherId } = useParams();
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const currentUserId = currentUser?.UserID || currentUser?.id;

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [otherUser, setOtherUser] = useState(null);
  const scrollerRef = useRef(null);
  const textareaRef = useRef(null);

  const otherIdNum = Number(otherId);

  // ── Mark a single message as read ──
  const markMessageAsRead = useCallback(async (messageId) => {
    if (!messageId || String(messageId).startsWith('tmp-')) return;
    
    try {
      await messageApi.markRead(messageId);
      // Update local state
      setMessages(prev =>
        prev.map(m =>
          m.MessageID === messageId ? { ...m, isRead: true } : m
        )
      );
    } catch (err) {
      console.error("Error marking message as read:", err);
    }
  }, []);

  // ── Fetch conversation messages ──
  const loadThread = useCallback(async () => {
    if (!otherIdNum || isNaN(otherIdNum)) {
      setLoading(false);
      return;
    }

    try {
      const res = await messageApi.getConversation(otherIdNum);
      const data = res.data || res;
      const list = (data?.messages || []).sort(
        (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
      );
      
      if (list.length > 0) {
        // Extract other user info
        const firstMsg = list[0];
        if (firstMsg.SenderID === otherIdNum) {
          setOtherUser({
            id: otherIdNum,
            firstName: firstMsg.senderFirstName || "Coach",
            lastName: firstMsg.senderLastName || "",
            role: firstMsg.senderRole || 'coach',
          });
        } else if (firstMsg.ReceiverID === otherIdNum) {
          setOtherUser({
            id: otherIdNum,
            firstName: firstMsg.receiverFirstName || "Coach",
            lastName: firstMsg.receiverLastName || "",
            role: firstMsg.receiverRole || 'coach',
          });
        } else {
          let found = false;
          for (const msg of list) {
            if (msg.SenderID === otherIdNum) {
              setOtherUser({
                id: otherIdNum,
                firstName: msg.senderFirstName || "Coach",
                lastName: msg.senderLastName || "",
                role: msg.senderRole || 'coach',
              });
              found = true;
              break;
            } else if (msg.ReceiverID === otherIdNum) {
              setOtherUser({
                id: otherIdNum,
                firstName: msg.receiverFirstName || "Coach",
                lastName: msg.receiverLastName || "",
                role: msg.receiverRole || 'coach',
              });
              found = true;
              break;
            }
          }
          if (!found) {
            setOtherUser({
              id: otherIdNum,
              firstName: "Coach",
              lastName: "",
              role: "coach",
            });
          }
        }
        setMessages(list);

        // ── Mark unread messages as read one by one ──
        const unreadMessages = list.filter(
          m => m.ReceiverID === currentUserId && !m.isRead && !String(m.MessageID).startsWith('tmp-')
        );
        
        for (const msg of unreadMessages) {
          await markMessageAsRead(msg.MessageID);
        }
      } else {
        setOtherUser({
          id: otherIdNum,
          firstName: "Coach",
          lastName: "",
          role: "coach",
        });
        setMessages([]);
      }
    } catch (err) {
      console.error("Error fetching messages:", err);
      setOtherUser({
        id: otherIdNum,
        firstName: "Coach",
        lastName: "",
        role: "coach",
      });
      setMessages([]);
    } finally {
      setLoading(false);
    }
  }, [otherIdNum, currentUserId, markMessageAsRead]);

  useEffect(() => {
    if (!otherIdNum || isNaN(otherIdNum)) {
      navigate(role === "coach" ? "/coach/message-recruiter" : "/recruiter/messages");
      return;
    }
    setLoading(true);
    loadThread();
  }, [otherIdNum, loadThread, navigate, role]);

  // ── Scroll to bottom on new messages ──
  useEffect(() => {
    if (!loading) {
      setTimeout(() => {
        scrollerRef.current?.scrollTo({
          top: scrollerRef.current.scrollHeight,
          behavior: "smooth",
        });
      }, 50);
    }
  }, [messages.length, loading]);

  // ── Send a new message ──
  const handleSend = async (e) => {
    e?.preventDefault?.();
    const text = draft.trim();
    if (!text || sending) return;

    setSending(true);
    const optimistic = {
      MessageID: `tmp-${Date.now()}`,
      SenderID: currentUserId,
      ReceiverID: otherIdNum,
      message: text,
      createdAt: new Date().toISOString(),
      isRead: false,
      _pending: true,
    };
    setMessages((prev) => [...prev, optimistic]);
    setDraft("");
    textareaRef.current?.focus();

    try {
      await messageApi.sendMessage({
        receiverId: otherIdNum,
        subject: "New message",
        message: text,
      });
      await loadThread();
    } catch (err) {
      console.error("Error sending message:", err);
      setMessages((prev) =>
        prev.map((m) =>
          m.MessageID === optimistic.MessageID
            ? { ...m, _failed: true, _pending: false }
            : m,
        ),
      );
    } finally {
      setSending(false);
    }
  };

  const withSeparators = useMemo(
    () => insertDateSeparators(messages),
    [messages],
  );

  const otherName = otherUser
    ? `${otherUser.firstName} ${otherUser.lastName}`.trim() || "User"
    : "User";
  
  const getRoleLabel = () => {
    if (!otherUser) return "User";
    if (otherUser.role === 'coach') return "Coach";
    if (otherUser.role === 'recruiter') return "Recruiter";
    if (otherUser.role === 'Player') return "Player";
    return role === 'recruiter' ? "Coach" : "Recruiter";
  };

  const otherRoleLabel = getRoleLabel();
  const backTo = role === "coach" ? "/coach/message-recruiter" : "/recruiter/messages";

  // ── Render message group ──
  const renderGroup = (group) => {
    const mine = group.mine;
    return (
      <div
        key={`group-${group.items[0].MessageID || group.items[0].id || Date.now()}`}
        data-align={mine ? "end" : "start"}
        className="flex flex-col gap-0.5 group/message my-1"
      >
        {group.items.map((m) => (
          <Bubble
            key={m.MessageID || m.id || Date.now() + Math.random()}
            align={mine ? "end" : "start"}
            variant={mine ? "default" : "muted"}
          >
            <BubbleContent
              className={m._failed ? "opacity-60 ring-1 ring-destructive" : ""}
            >
              {m.message}
            </BubbleContent>
          </Bubble>
        ))}
        <span
          className={`text-[10px] text-muted-foreground px-1 mt-0.5 ${
            mine ? "self-end" : "self-start"
          }`}
        >
          {formatTime(group.items[group.items.length - 1].createdAt)}
          {group.items[group.items.length - 1]._pending && " · sending…"}
          {group.items[group.items.length - 1]._failed && " · failed to send"}
        </span>
      </div>
    );
  };

  // ── Build groups from messages ──
  const buildGroups = () => {
    const groups = [];
    let currentGroup = null;

    for (const item of withSeparators) {
      if (item.type === "date") {
        if (currentGroup) {
          groups.push({ type: "group", content: renderGroup(currentGroup) });
          currentGroup = null;
        }
        groups.push({ type: "date", content: item, key: item.id });
        continue;
      }

      const mine = item.SenderID === currentUserId;
      if (!currentGroup || currentGroup.mine !== mine) {
        if (currentGroup) {
          groups.push({ type: "group", content: renderGroup(currentGroup) });
        }
        currentGroup = { mine, items: [item] };
      } else {
        currentGroup.items.push(item);
      }
    }

    if (currentGroup) {
      groups.push({ type: "group", content: renderGroup(currentGroup) });
    }

    return groups;
  };

  const renderedGroups = useMemo(() => buildGroups(), [withSeparators, currentUserId]);

  return (
    <AppLayout role={role} title="Messages">
      <div className="mx-auto flex h-[calc(100vh-7rem)] max-w-2xl flex-col border border-border bg-card overflow-hidden">
        {/* Chat header */}
        <div className="flex items-center gap-3 px-3 py-3 border-b border-border shrink-0 bg-card">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate(backTo)}
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>

          <Avatar name={otherName} />

          <div className="flex-1 min-w-0">
            <p className="font-semibold leading-tight truncate">{otherName}</p>
            <p className="text-xs text-muted-foreground">{otherRoleLabel}</p>
          </div>
        </div>

        {/* Messages area */}
        <div
          ref={scrollerRef}
          className="flex-1 px-4 py-4 space-y-1 overflow-y-auto"
          style={{ background: "var(--background)" }}
        >
          {loading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="w-6 h-6 animate-spin text-primary" />
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 py-16 text-center">
              <Avatar name={otherName} />
              <div>
                <p className="font-semibold">{otherName}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {otherRoleLabel}
                </p>
              </div>
              <p className="max-w-xs text-sm text-muted-foreground">
                This is the beginning of your conversation with{" "}
                {otherUser?.firstName || "them"}. Say hello 👋
              </p>
            </div>
          ) : (
            <BubbleGroup>
              {renderedGroups.map((g, idx) => {
                if (g.type === "date") {
                  return (
                    <div
                      key={g.key || idx}
                      className="flex items-center gap-3 my-4"
                    >
                      <div className="flex-1 h-px bg-border" />
                      <span className="px-2 text-xs text-muted-foreground shrink-0">
                        {formatDateLabel(g.content.date)}
                      </span>
                      <div className="flex-1 h-px bg-border" />
                    </div>
                  );
                }
                return g.content;
              })}
            </BubbleGroup>
          )}
        </div>

        {/* Composer */}
        <form
          onSubmit={handleSend}
          className="flex items-end gap-2 border-t border-border px-3 py-2.5 shrink-0 bg-card"
        >
          <Textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type a message…"
            rows={1}
            className="min-h-[40px] max-h-36 resize-none flex-1"
          />
          <Button
            type="submit"
            size="icon"
            disabled={sending || !draft.trim()}
            aria-label="Send"
            className="shrink-0"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </form>
      </div>
    </AppLayout>
  );
}