import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useState, useEffect, useCallback } from "react";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { get } from "../api/client";
import {
  Card,
  CardTitle,
  CardDescription,
  Badge,
  StatCard,
  SectionTitle,
  StatGrid,
} from "../components/ui";
import PitchBackground from "../components/PitchBackground";

const STATUS_VARIANT = {
  Completed: "default",
  Scheduled: "outline",
  Missed: "destructive",
};

export default function TrainingScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();

  // ── State ──
  const [sessions, setSessions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  // ── Fetch data ──
  const fetchData = useCallback(async () => {
    setError(null);
    try {
      const [sessionsRes, recsRes] = await Promise.all([
        get("/api/training/my-sessions", token),
        get("/api/training/my-recommendations", token),
      ]);

      if (sessionsRes?.success) {
        const mapped = sessionsRes.data.map((item) => ({
          id: item.id,
          session: {
            id: item.session.id,
            title: item.session.title,
            date: item.session.date,
            notes: item.session.notes || "",
            totalDuration: item.session.totalDuration || 0,
          },
          drills: item.drills.map((d) => ({
            drillName: d.drillName,
            duration: d.duration || 0,
            coachingTips: d.coachingTips || null,
          })),
          status: item.status,
          coachNotes: item.coachNotes || "",
          completedAt: item.completedAt,
        }));
        setSessions(mapped);
      }

      if (recsRes?.success) {
        const mapped = recsRes.data
          .filter((item) => item.status !== "Completed")
          .map((item) => ({
            id: item.id,
            recommendation: item.recommendation,
            priorityLevel: item.priorityLevel,
            focusArea: item.focusArea,
            createdAt: item.createdAt,
            drill: {
              drillName: item.drillName,
              drillCategory: item.drillCategory,
              duration: item.duration,
              coachingTips: item.coachingTips,
            },
          }));
        setRecommendations(mapped);
      }
    } catch (err) {
      console.error("Fetch training data error:", err);
      setError(err.message || "Failed to load training data");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  // ── Initial load ──
  useEffect(() => {
    fetchData();
  }, []);

  // ── Pull‑to‑refresh handler ──
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
  }, [fetchData]);

  // ── Computed stats ──
  const total = sessions.length;
  const completed = sessions.filter((s) => s.status === "Completed").length;
  const totalMinutes = sessions.reduce(
    (sum, s) => sum + s.drills.reduce((dSum, d) => dSum + (d.duration || 0), 0),
    0,
  );
  const progress = total > 0 ? Math.round((completed / total) * 100) : 0;

  // ── Helpers ──
  const getDayName = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return [
      "Sunday",
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
    ][date.getDay()];
  };

  const getStatusColor = (status) => {
    switch (status) {
      case "Completed":
        return colors.success || "#22c55e";
      case "Missed":
        return colors.destructive || "#ef4444";
      default:
        return colors.muted || "#6b7280";
    }
  };

  // ── Render ──
  if (loading && !refreshing) {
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
      </View>
    );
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
            tintColor={colors.primary}
          />
        }
      >
        {/* ── rest of the UI (unchanged) ── */}
        <View
          style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 16 }}
        >
          <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
            <StatCard title="Completed" value={`${completed}/${total}`} />
            <StatCard
              title="Total Time"
              value={`${Math.round(totalMinutes / 60)}h`}
            />
            <StatCard title="Progress" value={`${progress}%`} />
          </StatGrid>

          <SectionTitle>This Week</SectionTitle>

          {sessions.length === 0 ? (
            <Card>
              <View style={{ paddingVertical: 12 }}>
                <Text
                  style={{ color: colors.mutedForeground, textAlign: "center" }}
                >
                  No training sessions assigned yet
                </Text>
              </View>
            </Card>
          ) : (
            sessions.map((ps) => {
              const dayName = getDayName(ps.session?.date);
              const sessionProgress =
                ps.status === "Completed"
                  ? 100
                  : ps.status === "Missed"
                    ? 100
                    : 0;
              const totalDrillMinutes = ps.drills.reduce(
                (sum, d) => sum + (d.duration || 0),
                0,
              );

              return (
                <Card key={ps.id}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      marginBottom: 16,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 16 }}>
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.mutedForeground,
                          marginBottom: 4,
                        }}
                      >
                        {dayName}
                      </Text>
                      <CardTitle>
                        {ps.session?.title || "Training Session"}
                      </CardTitle>
                      <CardDescription>
                        {ps.drills.map((d) => d.drillName).join(", ")} ·{" "}
                        {totalDrillMinutes} mins
                      </CardDescription>
                      {ps.drills
                        .filter((d) => d.coachingTips)
                        .map((d) => (
                          <Text
                            key={d.drillName}
                            style={{
                              fontSize: 12,
                              color: colors.mutedForeground,
                              marginTop: 4,
                            }}
                          >
                            {d.drillName}: {d.coachingTips}
                          </Text>
                        ))}
                      {ps.session?.notes && (
                        <Text
                          style={{
                            fontSize: 12,
                            color: colors.mutedForeground,
                            marginTop: 4,
                          }}
                        >
                          {ps.session.notes}
                        </Text>
                      )}
                      {ps.coachNotes && (
                        <Text
                          style={{
                            fontSize: 12,
                            color: colors.mutedForeground,
                            marginTop: 4,
                            fontStyle: "italic",
                          }}
                        >
                          Coach's note: {ps.coachNotes}
                        </Text>
                      )}
                    </View>
                    <Badge variant={STATUS_VARIANT[ps.status] || "outline"}>
                      {ps.status}
                    </Badge>
                  </View>
                  <View
                    style={{
                      height: 6,
                      backgroundColor: colors.muted,
                      width: "100%",
                      borderRadius: 3,
                    }}
                  >
                    <View
                      style={{
                        height: 6,
                        backgroundColor: getStatusColor(ps.status),
                        width: `${sessionProgress}%`,
                        borderRadius: 3,
                      }}
                    />
                  </View>
                </Card>
              );
            })
          )}

          {recommendations.length > 0 && (
            <>
              <SectionTitle>Recommended Drills</SectionTitle>
              {recommendations.map((rec) => (
                <Card key={rec.id}>
                  <View>
                    <CardTitle>{rec.drill?.drillName || "Drill"}</CardTitle>
                    <CardDescription>{rec.recommendation}</CardDescription>
                    <View
                      style={{
                        flexDirection: "row",
                        gap: 8,
                        marginTop: 6,
                        flexWrap: "wrap",
                      }}
                    >
                      <Badge variant="outline" size="sm">
                        {rec.drill?.drillCategory || "General"}
                      </Badge>
                      <Badge variant="outline" size="sm">
                        {rec.drill?.duration || 0} min
                      </Badge>
                      <Badge
                        variant={
                          rec.priorityLevel === "High" ||
                          rec.priorityLevel === "Critical"
                            ? "destructive"
                            : "secondary"
                        }
                        size="sm"
                      >
                        {rec.priorityLevel || "Medium"}
                      </Badge>
                    </View>
                  </View>
                </Card>
              ))}
            </>
          )}
        </View>
      </ScrollView>
    </PitchBackground>
  );
}
