import { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  ActivityIndicator,
  TouchableOpacity,
  RefreshControl,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  Card,
  CardTitle,
  CardDescription,
  SectionTitle,
  StatCard,
  StatGrid,
} from "../components/ui";
import { recommendationApi } from "../api/recommendationApi";
import { Ionicons } from "@expo/vector-icons";
import { Alert } from "react-native";
import { useToast } from "../context/ToastContext";
import PitchBackground from "../components/PitchBackground";
// ── Mock data — used when backend endpoint isn't ready ────────────────────────
const MOCK_RECOMMENDATIONS = [
  {
    id: 1,
    teamName: "Cape Town FC Academy",
    location: "Cape Town, Western Cape",
    league: "SAB League",
    ageGroup: "U21",
    fitScore: 94,
    reason:
      "Your pace and finishing stats align closely with their attacking style. They actively recruit forwards from Gauteng.",
    openPositions: ["Forward", "Left Winger"],
    coachName: "Coach van der Berg",
    recentForm: "W W D W W",
    playingStyle: "High press, attacking",
  },
  {
    id: 2,
    teamName: "Soweto United FC",
    location: "Johannesburg, Gauteng",
    league: "Gauteng Development League",
    ageGroup: "U19",
    fitScore: 88,
    reason:
      "Based on your performance metrics and location, this club is a strong developmental fit. High training frequency matches your conditioning level.",
    openPositions: ["Forward", "CAM"],
    coachName: "Coach Dlamini",
    recentForm: "W D W W L",
    playingStyle: "Possession-based",
  },
  {
    id: 3,
    teamName: "Durban Athletic Academy",
    location: "Durban, KwaZulu-Natal",
    league: "KZN Premier League",
    ageGroup: "U21",
    fitScore: 81,
    reason:
      "Your ball control and vision scores make you a strong candidate for their midfield-forward hybrid system.",
    openPositions: ["Forward", "Right Winger"],
    coachName: "Coach Naidoo",
    recentForm: "L W W D W",
    playingStyle: "Counter-attack",
  },
  {
    id: 4,
    teamName: "Pretoria Youth Stars",
    location: "Pretoria, Gauteng",
    league: "Gauteng Development League",
    ageGroup: "U19",
    fitScore: 76,
    reason:
      "Solid match for your position and age group. Their development programme focuses on technical skills which aligns with your training goals.",
    openPositions: ["Forward"],
    coachName: "Coach Mokoena",
    recentForm: "W W L W D",
    playingStyle: "Technical, build-up play",
  },
  {
    id: 5,
    teamName: "Bloemfontein City FC",
    location: "Bloemfontein, Free State",
    league: "Free State League",
    ageGroup: "U21",
    fitScore: 71,
    reason:
      "Your physicality and work rate match their high-intensity style. Good developmental opportunity with regular competitive minutes.",
    openPositions: ["Forward", "Striker"],
    coachName: "Coach Steyn",
    recentForm: "D W L W W",
    playingStyle: "Direct, physical",
  },
];

// ── Score color ───────────────────────────────────────────────────────────────
function scoreColor(score, colors) {
  if (score >= 90) return "#16a34a";
  if (score >= 80) return "#ca8a04";
  if (score >= 70) return "#2563eb";
  return colors.mutedForeground;
}

// ── Score ring ────────────────────────────────────────────────────────────────
function FitScoreBadge({ score, colors }) {
  const color = scoreColor(score, colors);
  return (
    <View
      style={{
        width: 56,
        height: 56,
        borderRadius: 28,
        borderWidth: 3,
        borderColor: color,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: colors.background,
      }}
    >
      <Text style={{ fontSize: 16, fontWeight: "bold", color }}>{score}</Text>
      <Text
        style={{ fontSize: 8, color: colors.mutedForeground, marginTop: -2 }}
      >
        FIT
      </Text>
    </View>
  );
}

// ── Form dots ─────────────────────────────────────────────────────────────────
function FormRow({ form, colors }) {
  const results = form.split(" ");
  return (
    <View style={{ flexDirection: "row", gap: 4, marginTop: 6 }}>
      {results.map((r, i) => (
        <View
          key={i}
          style={{
            width: 22,
            height: 22,
            borderRadius: 11,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor:
              r === "W" ? "#16a34a" : r === "D" ? "#ca8a04" : "#dc2626",
          }}
        >
          <Text style={{ fontSize: 10, fontWeight: "bold", color: "#fff" }}>
            {r}
          </Text>
        </View>
      ))}
    </View>
  );
}

// ── Expandable team card ──────────────────────────────────────────────────────
function SectionLabel({ children, colors }) {
  return (
    <Text
      style={{
        fontSize: 11,
        fontWeight: "700",
        color: colors.mutedForeground,
        textTransform: "uppercase",
        letterSpacing: 0.8,
        marginBottom: 8,
      }}
    >
      {children}
    </Text>
  );
}

function Chip({ children, colors }) {
  return (
    <View
      style={{
        backgroundColor: colors.muted,
        borderWidth: 1,
        borderColor: colors.border,
        paddingHorizontal: 10,
        paddingVertical: 3,
        borderRadius: 999,
      }}
    >
      <Text style={{ fontSize: 11, color: colors.mutedForeground, fontWeight: "500" }}>
        {children}
      </Text>
    </View>
  );
}

// ---------- main ----------

export function TeamCard({ team, expanded, onToggle, colors }) {
  const { token } = useAuth();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [interestSent, setInterestSent] = useState(false);
  const color = scoreColor(team.fitScore, colors);

  const handleExpressInterest = (e) => {
    e.stopPropagation();
    if (interestSent) {
      toast.info("You have already expressed interest in this team.");
      return;
    }

    Alert.alert(
      "Express Interest",
      `Are you sure you want to express interest in joining ${team.teamName}?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Send",
          onPress: async () => {
            setLoading(true);
            try {
              const response = await recommendationApi.expressInterest(token, team.id, "");
              if (response.success) {
                toast.success(response.message);
                setInterestSent(true);
              } else {
                toast.error(response.message);
              }
            } catch (error) {
              const errorMsg =
                error.response?.data?.message ||
                "Failed to express interest. Please try again.";
              toast.error(errorMsg);
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onToggle}
      style={{
        backgroundColor: colors.card,
        borderWidth: 1,
        borderColor: expanded ? color : colors.border,
        borderRadius: 32,
        marginBottom: 14,
        overflow: "hidden",
      }}
    >
      {/* ---------- Header ---------- */}
      <View
        style={{
          padding: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 14,
        }}
      >
        <FitScoreBadge score={team.fitScore} colors={colors} />

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            numberOfLines={1}
            style={{ fontSize: 16, fontWeight: "700", color: colors.foreground }}
          >
            {team.teamName}
          </Text>
          <Text
            numberOfLines={1}
            style={{ fontSize: 13, color: colors.mutedForeground, marginTop: 2 }}
          >
            {team.location}
          </Text>
          <View
            style={{ flexDirection: "row", gap: 6, marginTop: 8, flexWrap: "wrap" }}
          >
            <Chip colors={colors}>{team.ageGroup}</Chip>
            <Chip colors={colors}>{team.league}</Chip>
          </View>
        </View>

        <View
          style={{
            width: 28,
            height: 28,
            borderRadius: 999,
            backgroundColor: colors.muted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={16}
            color={colors.mutedForeground}
          />
        </View>
      </View>

      {/* ---------- Expanded detail ---------- */}
      {expanded && (
        <View
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border,
            padding: 16,
            gap: 18,
          }}
        >
          {/* Why this team */}
          <View>
            <SectionLabel colors={colors}>Why this team</SectionLabel>
            <Text style={{ fontSize: 14, color: colors.foreground, lineHeight: 20 }}>
              {team.reason}
            </Text>
          </View>

          {/* Open positions */}
          <View>
            <SectionLabel colors={colors}>Open positions</SectionLabel>
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {team.openPositions.map((pos) => (
                <View
                  key={pos}
                  style={{
                    backgroundColor: color + "18",
                    borderWidth: 1,
                    borderColor: color + "40",
                    paddingHorizontal: 12,
                    paddingVertical: 5,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 13, color, fontWeight: "600" }}>{pos}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Recent form */}
          <View>
            <SectionLabel colors={colors}>Recent form</SectionLabel>
            <FormRow form={team.recentForm} colors={colors} />
          </View>

          {/* Style + Coach */}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <SectionLabel colors={colors}>Style</SectionLabel>
              <Text style={{ fontSize: 13, color: colors.foreground }}>
                {team.playingStyle}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <SectionLabel colors={colors}>Coach</SectionLabel>
              <Text style={{ fontSize: 13, color: colors.foreground }}>
                {team.coachName}
              </Text>
            </View>
          </View>

          {/* Express interest */}
          <View pointerEvents="box-only">
            <TouchableOpacity
              onPress={handleExpressInterest}
              disabled={loading || interestSent}
              activeOpacity={0.85}
              style={{
                backgroundColor: interestSent ? colors.muted : colors.primary,
                paddingVertical: 14,
                borderRadius: 12,
                alignItems: "center",
                justifyContent: "center",
                opacity: loading ? 0.7 : 1,
              }}
            >
              {loading ? (
                <ActivityIndicator color={colors.primaryForeground} />
              ) : (
                <Text
                  style={{
                    color: interestSent
                      ? colors.mutedForeground
                      : colors.primaryForeground,
                    fontWeight: "700",
                    fontSize: 14,
                  }}
                >
                  {interestSent ? "Interest Sent" : "Express Interest"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ── Main screen ───────────────────────────────────────────────────────────────
export default function RecommendationsScreen() {
  const { token } = useAuth();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [teams, setTeams] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [error, setError] = useState(null);

  const fetchRecommendations = useCallback(async () => {
    try {
      setError(null);
      const res = await recommendationApi.getTeamRecommendations(token);
      if (res?.success && res?.data?.length > 0) {
        setTeams(res.data);
      } else {
        // Fallback to mock
        setTeams(MOCK_RECOMMENDATIONS);
      }
    } catch {
      setTeams(MOCK_RECOMMENDATIONS);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [token]);

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchRecommendations();
  }, [fetchRecommendations]);

  const topScore = teams[0]?.fitScore || 0;
  const avgScore = teams.length
    ? Math.round(teams.reduce((s, t) => s + t.fitScore, 0) / teams.length)
    : 0;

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
          Finding your best matches...
        </Text>
      </View>
    );
  }

  return (
    <PitchBackground>
    <ScrollView
      style={{ flex: 1}}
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
        style={{ paddingHorizontal: 20, paddingTop: 32, paddingBottom: 40 }}
      >
        {/* Summary stats */}
        <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 28 }}>
          <StatCard
            title="Best Match"
            value={`${topScore}%`}
            note="Fit score"
          />
          <StatCard
            title="Teams Found"
            value={`${teams.length}`}
            note="Recommendations"
          />
          <StatCard title="Avg Fit" value={`${avgScore}%`} note="All teams" />
        </StatGrid>

        {/* Fit score legend */}
        <View
          style={{
            flexDirection: "row",
            gap: 16,
            flexWrap: "wrap",
            marginBottom: 20,
            paddingVertical: 10,
            borderColor: colors.border,
          }}
        >
          {[
            { label: "Excellent", color: "#16a34a", range: "90+" },
            { label: "Good", color: "#ca8a04", range: "80–89" },
            { label: "Fair", color: "#2563eb", range: "70–79" },
          ].map((item) => (
            <View
              key={item.label}
              style={{ flexDirection: "row", alignItems: "center", gap: 6 }}
            >
              <View
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 5,
                  backgroundColor: item.color,
                }}
              />
              <Text style={{ fontSize: 12, color: colors.mutedForeground }}>
                {item.label} ({item.range})
              </Text>
            </View>
          ))}
        </View>

        {/* Team list */}
        <SectionTitle>Your Matches</SectionTitle>
        {teams.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            expanded={expandedId === team.id}
            onToggle={() =>
              setExpandedId(expandedId === team.id ? null : team.id)
            }
            colors={colors}
          />
        ))}
      </View>
    </ScrollView>
    </PitchBackground>
  );
}
