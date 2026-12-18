import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { useAuth } from "../context/AuthContext";
import { progressApi } from "../api/progressApi";
import { trainingApi } from "../api/trainingApi";
import {
  Card,
  CardTitle,
  CardDescription,
  Badge,
  StatCard,
  SectionTitle,
  StatGrid,
} from "../components/ui";
import { useTraining } from "../context/TrainingContext";
import { developmentApi } from "../api/developmentApi";
import RadarChart from "../components/RadarChart";
import PitchBackground from "../components/PitchBackground";

const CURRENT_PLAYER_ID = 1;

const CATEGORY_FIELD = {
  Technical: "technicalScore",
  Tactical: "tacticalScore",
  Physical: "physicalScore",
  Mental: "mentalScore",
};

const STATUS_VARIANT = {
  "Not Started": "outline",
  "In Progress": "secondary",
  Achieved: "default",
};

function Bar({ colors, value, color }) {
  return (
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
          backgroundColor: color,
          width: `${value}%`,
          borderRadius: 3,
        }}
      />
    </View>
  );
}

function trendSymbol(current, previous) {
  if (previous == null) return "–";
  if (current > previous) return "▲";
  if (current < previous) return "▼";
  return "–";
}

export default function ProgressScreen() {
  const { colors } = useTheme();
  const { token } = useAuth();

  // ── Real data ──
  const [checkpoints, setCheckpoints] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [recommendations, setRecommendations] = useState([]);
  const [developmentScores, setDevelopmentScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // ── Mock context (still used for drillRate fallback, but we now use real) ──
  const {
    getSessionsForPlayer,
    getRecommendationsForPlayer,
    getProgressForPlayer,
    getDevelopmentScoresForPlayer,
  } = useTraining();

  // ── Fetch all data ──
  const fetchAllData = async () => {
    try {
      const [checkpointsRes, sessionsRes, devScoresRes, recsRes] =
        await Promise.all([
          progressApi.getPlayerCheckpoints(token),
          trainingApi.getMySessions(token),
          developmentApi.getDevelopmentScores(token),
          trainingApi.getMyRecommendations(token),
        ]);

      if (checkpointsRes?.success) setCheckpoints(checkpointsRes.data);
      if (sessionsRes?.success) setSessions(sessionsRes.data);
      if (devScoresRes?.success) setDevelopmentScores(devScoresRes.data);

      if (recsRes?.success) {
        // Store all recommendations (both Active and Completed)
        const all = recsRes.data.map((item) => ({
          id: item.id,
          drill: {
            drillName: item.drillName,
            coachingTips: item.coachingTips,
            duration: item.duration,
            drillCategory: item.drillCategory,
          },
          focusArea: item.focusArea,
          recommendation: item.recommendation,
          priorityLevel: item.priorityLevel,
          status: item.status || "Active",
        }));
        setRecommendations(all);
      }
    } catch (error) {
      console.error("Error fetching progress data:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ── Initial load ──
  useEffect(() => {
    fetchAllData();
  }, [token]);

  // ── Pull‑to‑refresh ──
  const onRefresh = () => {
    setRefreshing(true);
    fetchAllData();
  };

  // ── Computed stats ──
  const sortedScores = [...developmentScores].sort(
    (a, b) => new Date(a.progressDate) - new Date(b.progressDate),
  );
  const latestScore = sortedScores[sortedScores.length - 1] || null;
  const previousScore = sortedScores[sortedScores.length - 2] || null;

  const totalCheckpoints = checkpoints.length;
  const achievedCheckpoints = checkpoints.filter(
    (c) => c.status === "Achieved",
  ).length;
  const checkpointRate =
    totalCheckpoints > 0
      ? Math.round((achievedCheckpoints / totalCheckpoints) * 100)
      : 0;

  const totalSessions = sessions.length;
  const completedSessions = sessions.filter(
    (s) => s.status === "Completed",
  ).length;
  const attendance =
    totalSessions > 0
      ? Math.round((completedSessions / totalSessions) * 100)
      : 0;

  // ── Drill rate (from all recommendations) ──
  const totalRecommendations = recommendations.length;
  const completedRecommendations = recommendations.filter(
    (r) => r.status === "Completed",
  ).length;
  const drillRate =
    totalRecommendations > 0
      ? Math.round((completedRecommendations / totalRecommendations) * 100)
      : 0;

  // ── Active recommendations (for the list) ──
  const activeRecommendations = recommendations.filter(
    (r) => r.status === "Active",
  );

  // ── Mock data for other sections (can be replaced later) ──
  const recommendationsMock = getRecommendationsForPlayer(CURRENT_PLAYER_ID);
  const { drillRate: mockDrillRate } = getProgressForPlayer(CURRENT_PLAYER_ID);
  const scoreHistory = getDevelopmentScoresForPlayer(CURRENT_PLAYER_ID);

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
          />
        }
      >
        <View
          style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 16 }}
        >
          {/* Stats */}
          <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
            <StatCard title="Attendance" value={`${attendance}%`} />
            <StatCard title="Checkpoints" value={`${checkpointRate}%`} />
            <StatCard title="Drills" value={`${drillRate}%`} />
          </StatGrid>

          {/* Skill Ratings */}
          <SectionTitle>Skill Ratings</SectionTitle>
          <Card>
            {latestScore ? (
              <>
                {/* Radar chart — matches the web PlayerProfile.jsx look */}
                <View style={{ alignItems: "center", marginBottom: 20 }}>
                  <RadarChart
                    data={Object.entries(CATEGORY_FIELD).map(
                      ([label, field]) => ({
                        metric: label,
                        value: latestScore[field] ?? 0,
                      }),
                    )}
                    size={260}
                    color={colors.accent}
                    gridColor={colors.border}
                    labelColor={colors.mutedForeground}
                    maxValue={100}
                  />
                </View>

                {/* Existing bar breakdown below */}
                {Object.entries(CATEGORY_FIELD).map(([label, field], i) => (
                  <View key={field} style={{ marginBottom: i === 3 ? 0 : 14 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        marginBottom: 4,
                      }}
                    >
                      <Text style={{ fontSize: 13, color: colors.foreground }}>
                        {label}{" "}
                        <Text style={{ color: colors.mutedForeground }}>
                          {trendSymbol(
                            latestScore[field],
                            previousScore?.[field],
                          )}
                        </Text>
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: "600",
                          color: colors.foreground,
                        }}
                      >
                        {latestScore[field]}
                      </Text>
                    </View>
                    <Bar
                      colors={colors}
                      value={latestScore[field]}
                      color={colors.primary}
                    />
                  </View>
                ))}
              </>
            ) : (
              <Text
                style={{
                  color: colors.mutedForeground,
                  textAlign: "center",
                  paddingVertical: 12,
                }}
              >
                No scores logged yet
              </Text>
            )}
          </Card>

          {/* Real Checkpoints */}
          <SectionTitle>Checkpoints</SectionTitle>
          {checkpoints.length === 0 ? (
            <Card>
              <Text
                style={{
                  color: colors.mutedForeground,
                  textAlign: "center",
                  paddingVertical: 12,
                }}
              >
                No checkpoints set yet
              </Text>
            </Card>
          ) : (
            checkpoints.map((c) => (
              <Card key={c.id}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                  }}
                >
                  <View style={{ flex: 1, marginRight: 16 }}>
                    <CardTitle>{c.title}</CardTitle>
                    <CardDescription>{c.category}</CardDescription>
                    {c.description ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.mutedForeground,
                          marginTop: 4,
                        }}
                      >
                        {c.description}
                      </Text>
                    ) : null}
                    {c.targetDate ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.mutedForeground,
                          marginTop: 4,
                        }}
                      >
                        Target: {new Date(c.targetDate).toLocaleDateString()}
                      </Text>
                    ) : null}
                    {c.coachName ? (
                      <Text
                        style={{
                          fontSize: 11,
                          color: colors.mutedForeground,
                          marginTop: 2,
                        }}
                      >
                        Coach: {c.coachName}
                      </Text>
                    ) : null}
                  </View>
                  <Badge variant={STATUS_VARIANT[c.status] || "outline"}>
                    {c.status}
                  </Badge>
                </View>
              </Card>
            ))
          )}

          {/* ── Active Recommendations ── */}
          <SectionTitle>Recommended Drills</SectionTitle>
          {activeRecommendations.length === 0 ? (
            <Card>
              <Text
                style={{
                  color: colors.mutedForeground,
                  textAlign: "center",
                  paddingVertical: 12,
                }}
              >
                No active drills recommended
              </Text>
            </Card>
          ) : (
            activeRecommendations.map((r) => (
              <Card key={r.id}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                  }}
                >
                  <View style={{ flex: 1, marginRight: 16 }}>
                    <CardTitle>{r.drill?.drillName || "Drill"}</CardTitle>
                    <CardDescription>{r.focusArea}</CardDescription>
                    {r.recommendation ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.mutedForeground,
                          marginTop: 4,
                        }}
                      >
                        {r.recommendation}
                      </Text>
                    ) : null}
                    {r.drill?.coachingTips ? (
                      <Text
                        style={{
                          fontSize: 12,
                          color: colors.primary,
                          marginTop: 4,
                          fontStyle: "italic",
                        }}
                      >
                        Coaching tip: {r.drill.coachingTips}
                      </Text>
                    ) : null}
                  </View>
                  <Badge variant="secondary">Active</Badge>
                </View>
              </Card>
            ))
          )}
        </View>
      </ScrollView>
    </PitchBackground>
  );
}
