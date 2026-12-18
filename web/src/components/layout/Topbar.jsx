import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  LogOut,
  Bell,
  Trophy,
  Play,
  Users,
  Loader2,
  FileText,
  ArrowRightLeft,
  Film,
} from "lucide-react";
import { userRegistrationNotifications } from "@/data/mockPendingUsers";
import ThemeSelector from "@/components/theme/ThemeSelector";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { useAuth } from "@/context/useAuth";
import { notificationApi } from "@/lib/api/notificationApi";
import { adminNotifications } from "@/data/mockPendingPlayers";
import { videoNotifications } from "@/data/mockVideos";
import { mockNotifications } from "@/data/mockNotifications";
import { transferNotifications } from "@/data/mockTransfers";

function NotificationIcon({ type }) {
  if (type === "match")
    return <Trophy className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "video")
    return <Play className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "video_upload")
    return <Film className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "registration")
    return <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "transfer" || type === "transfer_clearance")
    return <ArrowRightLeft className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "TRANSFER_REQUEST" || type === "TRANSFER_APPROVED" || type === "TRANSFER_REJECTED")
    return <ArrowRightLeft className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  if (type === "CLEARANCE_UPLOADED")
    return <FileText className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
  return <Bell className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
}

function getInitials(user) {
  if (!user) return "?";
  if (user.firstName && user.lastName)
    return `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
  if (user.name) {
    const parts = user.name.trim().split(" ");
    return parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : parts[0][0].toUpperCase();
  }
  return "?";
}

export default function Topbar({ title, role }) {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef(null);

  const isRecruiter = role === "recruiter";
  const isAdmin = role === "admin";
  const isCoach = role === "coach";
  const initials = getInitials(currentUser);

  // ── Show notifications for all authenticated users ──
  const showNotifications = isRecruiter || isAdmin || isCoach;

  // ── Fetch notifications ──
  const fetchNotifications = async () => {
    if (!showNotifications) return;
    try {
      setLoading(true);
      const res = await notificationApi.getNotifications(10, 0);
      const data = res.data || res;
      if (data?.success) {
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      } else {
        // Fallback to mock data if API fails
        const mockData = role === "admin"
          ? [
              ...adminNotifications,
              ...videoNotifications,
              ...transferNotifications,
            ].sort((a, b) => b.id - a.id)
          : mockNotifications;
        setNotifications(mockData);
        setUnreadCount(mockData.filter(n => !n.isRead).length);
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
      // Fallback to mock data
      const mockData = role === "admin"
        ? [
            ...adminNotifications,
            ...videoNotifications,
            ...transferNotifications,
          ].sort((a, b) => b.id - a.id)
        : mockNotifications;
      setNotifications(mockData);
      setUnreadCount(mockData.filter(n => !n.isRead).length);
    } finally {
      setLoading(false);
    }
  };

  // ── Polling ──
  useEffect(() => {
    if (showNotifications) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000);
      return () => clearInterval(interval);
    }
  }, [showNotifications]);

  // ── Mark a single notification as read ──
  const markRead = async (id) => {
    try {
      await notificationApi.markAsRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.NotificationID === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark as read:", err);
      // Optimistically update UI
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
  };

  // ── Mark all as read ──
  const markAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      // Optimistically update UI
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    }
  };

  // ── Format time ──
  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diff = Math.floor((now - date) / 1000);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    return date.toLocaleDateString();
  };

  // ── Close dropdown when clicking outside ──
  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // ── Sign out ──
  function handleSignOut() {
    logout();
    navigate("/login", { replace: true });
  }

  // ── Determine footer link ──
  const footerLink = isAdmin
    ? "/admin/user-registrations"
    : isCoach
    ? "/coach/message-recruiter"
    : "/recruiter/shortlist";
  const footerText = isAdmin
    ? "View all pending registrations →"
    : isCoach
    ? "View all messages →"
    : "View all shortlisted players →";

  return (
    <header className="flex items-center justify-between h-16 px-4 border-b shrink-0 border-border bg-background md:px-6">
      <div className="flex items-center min-w-0 gap-3">
        <SidebarTrigger />

        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight truncate">
            {title}
          </h1>
          <p className="text-sm capitalize truncate text-muted-foreground">
            {role} workspace
          </p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* Profile avatar button */}
        {currentUser && (
          <button
            onClick={() => navigate("/settings/profile")}
            className="flex items-center justify-center w-8 h-8 text-xs font-bold transition-opacity rounded-full bg-primary text-primary-foreground hover:opacity-90"
            title="View my profile"
          >
            {initials}
          </button>
        )}

        <ThemeSelector />

        {/* ── Bell — recruiter, admin, and coach ── */}
        {showNotifications && (
          <div className="relative" ref={dropdownRef}>
            <Button
              variant="outline"
              size="icon"
              onClick={() => {
                setOpen((o) => !o);
                if (!open) fetchNotifications();
              }}
              className="relative"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 min-w-[16px] items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground px-1">
                  {unreadCount > 9 ? "9+" : unreadCount}
                </span>
              )}
            </Button>

            {open && (
              <div className="absolute right-0 z-50 border shadow-lg top-12 w-96 border-border bg-background">
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                  <span className="text-sm font-semibold">Notifications</span>
                  <div className="flex items-center gap-2">
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllRead}
                        className="text-xs text-primary hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                    <Badge variant="secondary">{unreadCount} new</Badge>
                  </div>
                </div>

                {/* Notification list */}
                <div className="overflow-y-auto divide-y max-h-80 divide-border">
                  {loading && notifications.length === 0 ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="py-8 text-sm text-center text-muted-foreground">
                      No notifications yet.
                    </div>
                  ) : (
                    notifications.map((n) => (
  <div
    key={n.NotificationID || n.id}
    onClick={() => {
      if (!n.isRead) {
        markRead(n.NotificationID || n.id);
      }
      
      // ── Navigate based on notification type ──
      if (n.type === "MESSAGE_RECEIVED") {
        navigate(isCoach ? "/coach/message-recruiter" : "/recruiter/messages");
      } 
      else if (n.type === "TRANSFER_REQUEST" || 
         n.type === "TRANSFER_APPROVED" || 
         n.type === "TRANSFER_REJECTED" || 
         n.type === "CLEARANCE_UPLOADED") {
  const playerId = n.playerId || n.relatedId;
  if (playerId) {
    navigate(`/player/${playerId}/profile`);
  }
}
      else if (isAdmin && (n.type === "VIDEO_UPLOADED" || n.type === "video_upload")) {
        navigate("/admin/media/pending");
      }
      else if (n.type === "MATCH_PLAYED" || n.type === "VIDEO_UPLOADED") {
        const playerId = n.PlayerID || n.playerId;
        if (playerId) {
          navigate(`/${role}/player/${playerId}/profile`);
        }
      }
      
      setOpen(false);
    }}
    className={`flex gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-muted/40 ${
      !n.isRead ? "bg-primary/5" : ""
    }`}
  >
    <NotificationIcon type={n.type} />
    <div className="flex-1 min-w-0">
      <p className="text-sm text-foreground">{n.title}</p>
      {n.message && (
        <p className="text-xs text-muted-foreground mt-0.5">
          {n.message}
        </p>
      )}
      <p className="text-xs text-muted-foreground mt-0.5">
        {formatTime(n.createdAt)}
      </p>
    </div>
    {!n.isRead && (
      <span className="w-2 h-2 rounded-full bg-primary shrink-0 mt-1.5" />
    )}
  </div>
))
                  )}
                </div>

                {/* Footer */}
                <div className="px-4 py-3 text-center border-t border-border">
                  <button
                    className="text-xs text-primary hover:underline"
                    onClick={() => {
                      setOpen(false);
                      navigate(footerLink);
                    }}
                  >
                    {footerText}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Sign out button */}
        {currentUser && (
          <Button variant="outline" size="sm" onClick={handleSignOut}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        )}
      </div>
    </header>
  );
}