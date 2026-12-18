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
import { playerApi } from "../api/playerApi";
import {
  Card,
  CardTitle,
  CardDescription,
  Badge,
  StatCard,
  SectionTitle,
  StatGrid,
} from "../components/ui";
StatGrid
import PitchBackground  from "../components/PitchBackground";
// ── Mock data (fallback) ──
const MOCK_ROWS = [
  {
    match: {
      id: 1,
      opponent: "Cape Town FC",
      date: "2026-08-10",
      competition: "SAB League",
      ourGoals: 3,
      theirGoals: 1,
    },
    feedback: {
      feedbackText: "Great performance! Keep working on your weak foot.",
    },
  },
  {
    match: {
      id: 2,
      opponent: "Soweto Stars",
      date: "2026-08-05",
      competition: "Academy Cup",
      ourGoals: 0,
      theirGoals: 0,
    },
    feedback: null,
  },
];

function resultFor(match) {
  if (match.ourGoals > match.theirGoals)
    return { label: "Won", variant: "default" };
  if (match.ourGoals < match.theirGoals)
    return { label: "Lost", variant: "destructive" };
  return { label: "Draw", variant: "secondary" };
}

export default function FeedbackScreen() {
  const { colors } = useTheme();
  const { token, currentUser } = useAuth();
  const playerId = currentUser?.UserID || currentUser?.id || currentUser?.PlayerID;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  const fetchMatches = useCallback(async () => {
    if (!token || !playerId) {
      console.warn("No token or playerId – using mock data");
      setRows(MOCK_ROWS);
      setLoading(false);
      setRefreshing(false);
      return;
    }

    setError(null);
    try {
      console.log("Fetching matches for player:", playerId);
      const response = await playerApi.getPlayerMatches(token);
      console.log("Full API response:", JSON.stringify(response, null, 2));

      // ♥ The API returns matches directly in the response
      const matches = response?.matches || response?.data?.matches || [];

      if (Array.isArray(matches) && matches.length > 0) {
        const transformed = matches.map((match) => {
          // 🎯 Handle both cases:
          // 1. playerPerformance is a single object (as seen in the log)
          // 2. players is an array of performance objects (fallback)
          let perf = null;
          if (match.playerPerformance) {
            // Single object – check if it belongs to this player
            if (match.playerPerformance.PlayerID === playerId) {
              perf = match.playerPerformance;
            }
          } else if (match.players && Array.isArray(match.players)) {
            // Array – find the current player
            perf = match.players.find(
              (p) =>
                p.PlayerID === playerId ||
                p.playerId === playerId ||
                p.id === playerId ||
                p.userId === playerId
            );
          }

          // Extract coach comment from the performance object
          const feedbackText =
            perf?.coachComment ||
            perf?.coachFeedback ||
            perf?.comment ||
            perf?.feedback ||
            perf?.coachNotes ||
            null;

          console.log("Match ID:", match.MatchID || match.id);
          console.log("Player performance found:", !!perf);
          console.log("Feedback found:", feedbackText);

          return {
            match: {
              id: match.MatchID || match.id,
              opponent: match.opponentName || match.opponent || "Unknown",
              date: match.matchDate || match.date || new Date().toISOString(),
              competition: match.competition || "",
              ourGoals: match.teamScore || match.ourGoals || 0,
              theirGoals: match.opponentScore || match.theirGoals || 0,
            },
            feedback: feedbackText ? { feedbackText } : null,
          };
        });
        setRows(transformed);
      } else {
        console.warn("No matches found, using mock data");
        setRows(MOCK_ROWS);
        if (response?.message) setError(response.message);
      }
    } catch (err) {
      console.error("Fetch matches error:", err);
      setError(err.message || "Network error – using mock data");
      setRows(MOCK_ROWS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token, playerId]);

  useEffect(() => {
    fetchMatches();
  }, [fetchMatches]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchMatches();
  }, [fetchMatches]);

  const total = rows.length;
  const withFeedback = rows.filter((r) => r.feedback).length;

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
      <View
        style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 16 }}
      >
        <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 32 }}>
          <StatCard title="Matches" value={`${total}`} />
          <StatCard title="With Feedback" value={`${withFeedback}`} />
        </StatGrid>

        <SectionTitle>All Matches</SectionTitle>

        {error && (
          <Text
            style={{
              color: colors.destructive,
              textAlign: "center",
              paddingVertical: 10,
              fontSize: 13,
            }}
          >
            !!! {error}
          </Text>
        )}

        {rows.length === 0 ? (
          <Text
            style={{
              color: colors.mutedForeground,
              textAlign: "center",
              paddingVertical: 20,
            }}
          >
            No matches found.
          </Text>
        ) : (
          rows.map(({ match, feedback }) => {
            const result = resultFor(match);
            return (
              <Card key={match.id}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                    marginBottom: feedback ? 12 : 0,
                  }}
                >
                  <View style={{ flex: 1, marginRight: 16 }}>
                    <CardTitle>vs {match.opponent}</CardTitle>
                    <CardDescription>
                      {new Date(match.date).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "long",
                        year: "numeric",
                      })}{" "}
                      · {match.competition}
                    </CardDescription>
                  </View>
                  <Badge variant={result.variant}>
                    {result.label} {match.ourGoals}-{match.theirGoals}
                  </Badge>
                </View>

                {feedback ? (
                  <Text
                    style={{
                      fontSize: 15,
                      color: colors.foreground,
                      lineHeight: 22,
                    }}
                  >
                    {feedback.feedbackText}
                  </Text>
                ) : (
                  <Text
                    style={{
                      fontSize: 13,
                      color: colors.mutedForeground,
                      fontStyle: "italic",
                    }}
                  >
                    No feedback left for this match yet.
                  </Text>
                )}
              </Card>
            );
          })
        )}
      </View>
    </ScrollView>
    </PitchBackground>
  );
}
