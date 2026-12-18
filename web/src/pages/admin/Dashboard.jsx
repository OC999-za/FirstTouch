import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/context/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ClipboardList,
  Users,
  ActivitySquare,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";

import BlurText from "@/components/ui/blur-text";
import { useState, useEffect } from "react";
import axios from "axios";

import { getHealthStatus } from "@/services/healthService";
import { getPendingRegistrations, getActivityLog } from "@/services/adminService";
import { taskApi } from "@/lib/api/taskApi";
import PendingTasksWidget from "@/components/common/PendingTasksWidget";

// ── Helpers
const STATUS_VARIANT = {
  pending: "secondary",
  approved: "default",
  rejected: "destructive",
};

const STATUS_ICON = {
  pending: <Clock className="w-3.5 h-3.5" />,
  approved: <CheckCircle2 className="w-3.5 h-3.5" />,
  rejected: <XCircle className="w-3.5 h-3.5" />,
};

const HEALTH_VARIANT = {
  Stable: "default",
  "Review needed": "secondary",
  Critical: "destructive",
};

function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ── Main Component
export default function AdminDashboard() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();

  const firstName =
    currentUser?.firstName || currentUser?.name?.split(" ")[0] || "Admin";

  // ── State ──
  const [pendingPlayers, setPendingPlayers] = useState([]);
  const [pendingMediaCount, setPendingMediaCount] = useState(0);
  const [recentActivity, setRecentActivity] = useState([]);
  const [healthStatus, setHealthStatus] = useState({
    userAccounts: "Stable",
    registrations: "Stable",
    media: "Stable",
    messaging: "Stable",
  });
  const [pendingClearanceTasks, setPendingClearanceTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  // ── Fetch all data ──
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem("firsttouch_token");

        // 1. Pending registrations
        const regResponse = await getPendingRegistrations();
        const pending = Array.isArray(regResponse) ? regResponse : regResponse.data || [];
        setPendingPlayers(pending.filter(p => p.registrationStatus === 'Pending'));

        // 2. Pending media count
        const mediaResponse = await axios.get("http://localhost:5000/api/media/pending", {
          headers: { Authorization: `Bearer ${token}` }
        });
        setPendingMediaCount(mediaResponse.data.data?.length || 0);

        // 3. Recent activity (use real activity log instead of notifications)
        const activityResponse = await getActivityLog({ limit: 5, offset: 0 });
        if (activityResponse?.success) {
          setRecentActivity(activityResponse.logs || []);
        } else {
          setRecentActivity([]);
        }

        // 4. Health status
        const health = await getHealthStatus();
        setHealthStatus(health);

        try {
          const taskResponse = await taskApi.getPendingTasks(5, 0);
          setPendingClearanceTasks(
            (taskResponse.tasks || []).map((t) => ({
              id: t.TaskID,
              title: t.title,
              description: t.description,
              createdAt: t.createdAt,
              path: t.type === "REVIEW_MATCH_VIDEO" ? "/admin/media/pending" : undefined,
            }))
          );
        } catch (taskErr) {
          console.error("Failed to load pending tasks:", taskErr);
        }

      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const pendingCount = pendingPlayers.length;

  return (
    <AppLayout role="admin" title="Admin Dashboard">
      <div className="space-y-6">
        {/* Greeting */}
        <section>
          <BlurText
            className="text-2xl font-bold tracking-tight"
            text={`Welcome back, ${"Admin"}!`}
          />
          <BlurText
            className="text-muted-foreground"
            text="Here is what needs your attention today."
          />
        </section>
         <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <CardTitle>System Health</CardTitle>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "User Accounts", status: healthStatus.userAccounts },
                { label: "Registrations", status: healthStatus.registrations },
                { label: "Media Approvals", status: healthStatus.media },
                { label: "Messaging", status: healthStatus.messaging },
              ].map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between px-4 py-3 border border-border"
                >
                  <p className="text-sm text-muted-foreground">{item.label}</p>
                  <Badge variant={HEALTH_VARIANT[item.status] || "secondary"}>
                    {item.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ── Pending Approvals banner ── */}
       {/* {pendingCount > 0 && (
          <div
            className="flex items-center justify-between gap-4 px-5 py-4 transition-colors border cursor-pointer border-primary/30 bg-primary/5 hover:bg-primary/10"
            onClick={() => navigate("/admin/user-registrations")}
          >
            <div className="flex items-start gap-4">
              <AlertTriangle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  {pendingCount} player registration
                  {pendingCount > 1 ? "s" : ""} pending your review
                </p>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Coaches have submitted player registrations that require
                  approval before players can access the platform.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-sm font-medium text-primary">
                Review now
              </span>
              <ChevronRight className="w-4 h-4 text-primary" />
            </div>
          </div>
        )} */}

        {pendingCount === 0 && !loading && (
          <div className="flex items-center gap-4 px-5 py-4 border border-border bg-muted/30">
            <CheckCircle2 className="w-5 h-5 text-primary shrink-0" />
            <p className="text-sm font-medium">
              All player registrations are up to date, no pending approvals.
            </p>
          </div>
        )}

        {/* ── Pending registrations list ── */}
        {/*{pendingCount > 0 && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-primary" />
                  <CardTitle>Pending Player Registrations</CardTitle>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/admin/user-registrations")}
                >
                  View all
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingPlayers.slice(0, 3).map((player) => (
                <div
                  key={player.UserID || player.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 transition-colors border cursor-pointer border-border hover:bg-muted/30"
                  onClick={() =>
                    navigate(`/admin/player-registration/${player.UserID || player.id}`)
                  }
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">
                      {player.firstName} {player.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {player.primaryPosition || "N/A"} · {player.schoolClub || "N/A"} · Submitted by{" "}
                      {player.submittedBy || "Coach"} on {formatDate(player.createdAt || player.submittedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <Badge variant="secondary">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" />
                        Pending
                      </span>
                    </Badge>
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  </div>
                </div>
              ))}

              {pendingCount > 3 && (
                <button
                  onClick={() => navigate("/admin/user-registrations")}
                  className="w-full py-1 text-sm text-center text-primary hover:underline"
                >
                  View {pendingCount - 3} more pending registration
                  {pendingCount - 3 > 1 ? "s" : ""} →
                </button>
              )}
            </CardContent>
          </Card>
        )} */}

        <PendingTasksWidget
          title="Pending Tasks"
          items={pendingClearanceTasks}
          emptyMessage="No pending tasks, nothing awaiting your review."
        />

        {/* ── Middle row: Quick Actions + Activity Feed ── */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ActivitySquare className="w-5 h-5 text-primary" />
                <CardTitle>Quick Actions</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {[
                {
                  label: "Review Registrations",
                  description: `${pendingCount} pending`,
                  path: "/admin/user-registrations",
                  urgent: pendingCount > 0,
                },
                {
                  label: "Manage Users",
                  description: "View and manage all accounts",
                  path: "/admin/manage-users",
                  urgent: false,
                },
                {
                  label: "View Activity Log",
                  description: "See recent platform actions",
                  path: "/admin/activity-log",
                  urgent: false,
                },
                {
                  label: "Reports",
                  description: "Platform reports and exports",
                  path: "/admin/reports",
                  urgent: false,
                },
                {
                  label: "Pending Video Approvals",
                  description: `${pendingMediaCount} video${pendingMediaCount !== 1 ? "s" : ""} awaiting review`,
                  path: "/admin/media/pending",
                  urgent: pendingMediaCount > 0,
                }
              ].map((action) => (
                <button
                  key={action.path}
                  onClick={() => navigate(action.path)}
                  className={`flex items-center justify-between w-full px-4 py-3 border text-left transition-colors hover:bg-muted/30 ${
                    action.urgent
                      ? "border-primary/30 bg-primary/5"
                      : "border-border"
                  }`}
                >
                  <div>
                    <p
                      className={`text-sm font-medium ${action.urgent ? "text-primary" : ""}`}
                    >
                      {action.label}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {action.description}
                    </p>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 shrink-0 ${action.urgent ? "text-primary" : "text-muted-foreground"}`}
                  />
                </button>
              ))}
            </CardContent>
          </Card>

          {/* Recent Activity Feed */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <CardTitle>Recent Activity</CardTitle>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/admin/activity-log")}
                >
                  View all
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-0 divide-y divide-border">
              {loading ? (
                <div className="py-4 text-sm text-center text-muted-foreground">Loading...</div>
              ) : recentActivity.length === 0 ? (
                <div className="py-4 text-sm text-center text-muted-foreground">No recent activity</div>
              ) : (
                recentActivity.slice(0, 5).map((log, index) => (
                  <div
                    key={`${log.type}-${log.id}-${index}`}
                    className="flex items-start justify-between gap-4 py-3"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{log.action}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {log.user} · {log.timestamp ? new Date(log.timestamp).toLocaleString() : "Just now"}
                      </p>
                    </div>
                    <Badge variant="secondary" className="text-xs shrink-0">
                      {log.type === "registration" && "Registration"}
                      {log.type === "match_creation" && "Match"}
                      {log.type === "video_upload" && "Upload"}
                      {log.type === "video_approval" && "Approved"}
                      {log.type === "video_rejection" && "Rejected"}
                      {log.type === "transfer_requested" && "Transfer Req."}
                      {log.type === "clearance_uploaded" && "Clearance"}
                      {log.type === "transfer_approved" && "Transfer App."}
                      {log.type === "transfer_rejected" && "Transfer Rej."}
                    </Badge>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}