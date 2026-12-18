import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  Card,
  CardTitle,
  CardDescription,
  StatCard,
  SectionTitle,
  StatGrid,
} from "../components/ui";
import { playerApi } from "../api/playerApi";
import { trainingApi } from "../api/trainingApi";
import { progressApi } from "../api/progressApi";
import PitchBackground from "../components/PitchBackground";

const capitalizeFirst = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

export default function DashboardScreen() {
  const { currentUser, token } = useAuth();
  const { colors } = useTheme();

  // ── State ──
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  const [trainingCompletion, setTrainingCompletion] = useState(0);
  const [recentActivityItems, setRecentActivityItems] = useState([]);

  // ── Fetch data ──
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      console.log("Fetching dashboard stats...");
      const response = await playerApi.getDashboardStats(token);
      console.log("Response:", response);

      if (response?.success) {
        setData(response.data);
      } else {
        setError(response?.message || "Failed to load dashboard");
      }

      // ── Training completion for current month ──
      try {
        const sessionsRes = await trainingApi.getMySessions(token);
        if (sessionsRes?.success) {
          const sessions = sessionsRes.data || [];
          const now = new Date();
          const currentMonth = now.getMonth();
          const currentYear = now.getFullYear();

          const monthSessions = sessions.filter((s) => {
            const dateStr = s.session?.date || s.date;
            if (!dateStr) return false;
            const date = new Date(dateStr);
            return (
              date.getMonth() === currentMonth &&
              date.getFullYear() === currentYear
            );
          });

          const total = monthSessions.length;
          const completed = monthSessions.filter((s) => {
            const status = (s.status || "").toLowerCase();
            return status === "completed";
          }).length;
          const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
          setTrainingCompletion(rate);
        }
      } catch (err) {
        console.error("Error fetching training completion:", err);
      }

      // ── Recent Activity: Sessions, Recommendations, Checkpoints ──
      try {
        // Fetch sessions
        const sessionsRes2 = await trainingApi.getMySessions(token);
        let sessionItems = [];
        if (sessionsRes2?.success) {
          const sessions = sessionsRes2.data || [];
          const sorted = [...sessions].sort((a, b) => {
            const dateA = new Date(a.session?.date || a.date);
            const dateB = new Date(b.session?.date || b.date);
            return dateB - dateA;
          });
          const recent = sorted.slice(0, 2);
          sessionItems = recent.map((s) => ({
            id: `session-${s.id}`,
            title: s.session?.title || s.title || "Training Session",
            description: `${new Date(s.session?.date || s.date).toLocaleDateString()} · ${s.status}`,
            type: "session",
            status: s.status,
            date: new Date(s.session?.date || s.date),
          }));
        }

        // Fetch recommendations
        const recsRes = await trainingApi.getMyRecommendations(token);
        let recItems = [];
        if (recsRes?.success) {
          const recs = recsRes.data || [];
          const recent = recs.slice(0, 2);
          recItems = recent.map((r) => ({
            id: `rec-${r.id}`,
            title: r.drill?.drillName || "Recommended Drill",
            description: r.recommendation || "No description",
            type: "recommendation",
            priority: r.priorityLevel,
            date: r.createdAt ? new Date(r.createdAt) : null,
          }));
        }

        // Fetch checkpoints
        const checkpointsRes = await progressApi.getPlayerCheckpoints(token);
        let checkpointItems = [];
        if (checkpointsRes?.success) {
          const checkpoints = checkpointsRes.data || [];
          const recent = checkpoints.slice(0, 1);
          checkpointItems = recent.map((c) => ({
            id: `cp-${c.id}`,
            title: c.title || "Checkpoint",
            description: `${c.category} · ${c.status}`,
            type: "checkpoint",
            status: c.status,
            date: c.updatedAt ? new Date(c.updatedAt) : null,
          }));
        }

        // Combine and sort by date
        let combined = [...sessionItems, ...recItems, ...checkpointItems];
        // Filter out items with no date and sort by date descending
        const withDate = combined.filter((item) => item.date);
        withDate.sort((a, b) => b.date - a.date);
        // Limit to 4 items
        const finalItems = withDate.slice(0, 4);

        setRecentActivityItems(
          finalItems.length > 0
            ? finalItems
            : [
                {
                  id: "fallback",
                  title: "No recent activity",
                  description: "Check back later for updates",
                  type: "fallback",
                },
              ],
        );
      } catch (err) {
        console.error("Error fetching recent activity:", err);
      }
    } catch (err) {
      console.error("Dashboard error:", err);
      setError(err.message || "Network error");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchDashboardData();
  }, []);

  // ── Loading State ──
  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={{ marginTop: 12, color: colors.mutedForeground }}>
          Loading dashboard...
        </Text>
      </View>
    );
  }

  // ── Error State ──
  if (error) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
          padding: 20,
        }}
      >
        <Text
          style={{
            color: colors.destructive,
            fontSize: 16,
            textAlign: "center",
          }}
        >
          {error}
        </Text>
        <Text
          style={{
            color: colors.primary,
            marginTop: 12,
            fontSize: 16,
            fontWeight: "600",
          }}
          onPress={fetchDashboardData}
        >
          Tap to retry
        </Text>
      </View>
    );
  }

  // ── No Data State ──
  if (!data) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          backgroundColor: colors.background,
        }}
      >
        <Text style={{ color: colors.mutedForeground }}>No data available</Text>
      </View>
    );
  }

  // ── Destructure data with fallbacks ──
  const {
    player,
    stats,
    recentFeedback,
    upcomingSchedule,
    trainingRecommendations,
  } = data;

  // ── Build schedule list ──
  let scheduleItems = [];

  if (upcomingSchedule && upcomingSchedule.length > 0) {
    scheduleItems = upcomingSchedule.map((item) => ({
      title: `vs ${item.opponentName || "TBD"}`,
      date: item.matchDate
        ? new Date(item.matchDate).toLocaleDateString()
        : "TBD",
      type: item.competition || "Match",
      venue: item.venue || "",
    }));
  } else {
    scheduleItems = [
      {
        title: "No upcoming matches",
        date: "",
        type: "General",
      },
    ];
  }

  return (
    <PitchBackground>
      <ScrollView
        style={{ flex: 1 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }
      >
        <View
          style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 16 }}
        >
          {/* ── Welcome Header ── */}
          <Text
            style={{
              fontFamily: "PublicSans-Bold",
              fontSize: 28,
              fontWeight: "bold",
              color: colors.foreground,
              marginBottom: 24,
            }}
          >
            Welcome,{" "}
            {capitalizeFirst(player?.firstName || currentUser?.firstName)}
          </Text>

          {/* ── Stats Cards ── */}
          <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
            <StatCard
              title="Overall Rating"
              value={player?.overallRating?.toFixed(1) || "N/A"}
              note={`${stats?.matchesPlayed || 0} matches`}
            />
            <StatCard
              title="Matches"
              value={stats?.matchesPlayed || 0}
              note={`${stats?.totalMinutes || 0} mins`}
            />
            <StatCard
              title="Training"
              value={trainingCompletion ? `${trainingCompletion}%` : "0%"}
              note="This month"
            />
            <StatCard
              title="Goals"
              value={stats?.goals || 0}
              note={`${stats?.assists || 0} assists`}
            />
          </StatGrid>

          {/* ── Recent Activity ── */}
          <SectionTitle>Recent Activity</SectionTitle>
          <Card>
            {recentActivityItems.map((item, i) => (
              <View
                key={item.id || i}
                style={{
                  paddingVertical: 16,
                  borderBottomWidth: i < recentActivityItems.length - 1 ? 1 : 0,
                  borderBottomColor: colors.border,
                }}
              >
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
                {item.priority && (
                  <Text
                    style={{
                      fontSize: 10,
                      color:
                        item.priority === "Critical"
                          ? "#ef4444"
                          : item.priority === "High"
                            ? "#f59e0b"
                            : item.priority === "Medium"
                              ? "#3b82f6"
                              : "#6b7280",
                      fontWeight: "600",
                      marginTop: 4,
                    }}
                  >
                    Priority: {item.priority}
                  </Text>
                )}
                {item.status && (
                  <Text
                    style={{
                      fontSize: 10,
                      color:
                        item.status === "Completed" ||
                        item.status === "Achieved"
                          ? "#22c55e"
                          : "#6b7280",
                      marginTop: 2,
                    }}
                  >
                    {item.status}
                  </Text>
                )}
              </View>
            ))}
          </Card>
        </View>
      </ScrollView>
    </PitchBackground>
  );
}
