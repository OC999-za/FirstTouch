import { View, Text, Image, ScrollView, Alert, TouchableOpacity } from "react-native";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  Card,
  CardTitle,
  CardDescription,
  Badge,
  Button,
  Separator,
  StatCard,
  SectionTitle,
  StatGrid,
} from "../components/ui";
import { Ionicons } from "@expo/vector-icons";
import { playerApi } from "../api/playerApi";
import { BASE_URL } from "../api/client";
import RadarChart from "../components/RadarChart";
import PitchBackground from "../components/PitchBackground";
const capitalizeFirst = (str) =>
  str ? str.charAt(0).toUpperCase() + str.slice(1) : "";

export default function ProfileScreen() {
  const { currentUser, token, logout } = useAuth();
  const { colors, isDark, setTheme, theme } = useTheme();

  // ── State ──
  const [stats, setStats] = useState({
    matchesPlayed: 0,
    goals: 0,
    assists: 0,
    overallRating: 0,
    averageRating: 0,
  });
  const [strengths, setStrengths] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [rawStats, setRawStats] = useState({});
  const [position, setPosition] = useState("Unknown");
  const [playerImageURL, setPlayerImageURL] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const initials =
    `${currentUser?.firstName?.[0] ?? ""}${currentUser?.lastName?.[0] ?? ""}`.toUpperCase();
  const fullName =
    `${capitalizeFirst(currentUser?.firstName)} ${capitalizeFirst(currentUser?.lastName)}`.trim();
  const avatarUri = playerImageURL
    ? `${BASE_URL}/${playerImageURL.replace(/^\/+/, "")}`
    : null;

  // ── Fetch all profile data ──
  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        setLoading(true);

        const statsResponse = await playerApi.getDashboardStats(token);
        if (statsResponse?.success) {
          const data = statsResponse.data;
          setStats({
            matchesPlayed: data?.stats?.matchesPlayed || 0,
            goals: data?.stats?.goals || 0,
            assists: data?.stats?.assists || 0,
            overallRating: data?.player?.overallRating || 0,
            averageRating: data?.stats?.averageRating || 0,
          });
          setPlayerImageURL(data?.player?.playerImageURL || null);
        }

        const strengthsResponse = await playerApi.getStrengths(token);
        if (strengthsResponse?.success) {
          const data = strengthsResponse.data;
          // The backend now returns a 'strengths' array directly
          if (data.strengths && data.strengths.length > 0) {
            setStrengths(data.strengths);
            console.log("HIT!");
          } else {
            // Fallback: if no strengths from match data, use position-based defaults
            const pos = data.position || "ST";
            const defaultStrengths = {
              ST: ["Clinical Finishing", "Pace", "Positioning"],
              LW: ["Dribbling", "Pace", "Crossing"],
              RW: ["Dribbling", "Pace", "Crossing"],
              CM: ["Passing", "Vision", "Work Rate"],
              CDM: ["Tackling", "Interceptions", "Work Rate"],
              CB: ["Heading", "Tackling", "Strength"],
              LB: ["Tackling", "Crossing", "Work Rate"],
              RB: ["Tackling", "Crossing", "Work Rate"],
              GK: ["Shot Stopping", "Positioning", "Distribution"],
            };
            setStrengths(
              defaultStrengths[pos] || ["Pace", "Shooting", "Passing"],
            );
          }
        }

        // 3. Get performance metrics (now pre-computed from backend)
        const metricsResponse = await playerApi.getPerformanceMetrics(token);
        console.log("Metrics response:", metricsResponse);
        console.log("Raw response:", metricsResponse);
        console.log("Response data:", metricsResponse.data);
        console.log("Response status:", metricsResponse.status);

        if (metricsResponse?.success) {
          const data = metricsResponse.data;
          const computedMetrics = data.metrics || {};
          const raw = data.rawStats || {};
          const pos = data.position || "Unknown";

          const excludeKeys = ["Rating", "Form", "Matches", "Consistency"];
          const filteredMetrics = Object.entries(computedMetrics)
            .filter(([key]) => !excludeKeys.includes(key))
            .reduce((obj, [key, value]) => {
              obj[key] = value;
              return obj;
            }, {});

          setPosition(pos);
          setRawStats(raw);

          // Convert metrics object to array for display
          const metricArray = Object.entries(filteredMetrics).map(
            ([key, value]) => ({
              label: key,
              value: Math.min(Math.round(value), 99), // ensure within 0-99
            }),
          );

          // Sort: put Rating and Form first, then alphabetically
          const priorityOrder = ["Rating", "Form", "Matches", "Consistency"];
          metricArray.sort((a, b) => {
            const aIndex = priorityOrder.indexOf(a.label);
            const bIndex = priorityOrder.indexOf(b.label);
            if (aIndex !== -1 && bIndex !== -1) return aIndex - bIndex;
            if (aIndex !== -1) return -1;
            if (bIndex !== -1) return 1;
            return a.label.localeCompare(b.label);
          });

          setMetrics(metricArray);
        }
      } catch (error) {
        console.error("❌ Error fetching profile data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchProfileData();
  }, [token]);

  function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      { text: "Sign Out", style: "destructive", onPress: logout },
    ]);
  }

  function cycleTheme() {
    if (theme === "system") setTheme("light");
    else if (theme === "light") setTheme("dark");
    else setTheme("system");
  }

  const themeIcon =
    theme === "dark"
      ? "moon"
      : theme === "light"
        ? "sunny"
        : "phone-portrait-outline";
  const themeLabel =
    theme === "dark" ? "Dark" : theme === "light" ? "Light" : "System";

  return (
    <PitchBackground>
    <ScrollView
      style={{ flex: 1}}
      showsVerticalScrollIndicator={false}
    >
      {/* Avatar header */}
      <View
        style={{
          alignItems: "center",
          paddingVertical: 32,
          paddingHorizontal: 20,
          backgroundColor: colors.background,
        }}
      >
        {avatarUri ? (
          <Image
            source={{ uri: avatarUri }}
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              marginBottom: 12,
              backgroundColor: colors.muted,
            }}
          />
        ) : (
          <View
            style={{
              width: 80,
              height: 80,
              borderRadius: 40,
              backgroundColor: colors.primary,
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <Text
              style={{
                fontSize: 28,
                fontWeight: "bold",
                color: colors.primaryForeground,
              }}
            >
              {initials}
            </Text>
          </View>
        )}
        <Text
          style={{ fontSize: 24, fontWeight: "bold", color: colors.foreground }}
        >
          {fullName}
        </Text>
        <Text
          style={{
            fontSize: 14,
            color: colors.mutedForeground,
            marginTop: 4,
            textTransform: "capitalize",
          }}
        >
          {currentUser?.role}
        </Text>
        {position !== "Unknown" && (
          <Text style={{ fontSize: 14, color: colors.primary, marginTop: 2 }}>
            Position: {position}
          </Text>
        )}
      </View>

      <View style={{ paddingHorizontal: 20, paddingBottom: 40 }}>
        {/* ── Stats Cards ── */}
        <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 12 }}>
          <StatCard
            title="Matches"
            value={loading ? "..." : stats.matchesPlayed.toString()}
          />
          <StatCard
            title="Goals"
            value={loading ? "..." : stats.goals.toString()}
          />
          <StatCard
            title="Assists"
            value={loading ? "..." : stats.assists.toString()}
          />
          <StatCard
            title="Rating"
            value={
              loading
                ? "..."
                : (stats.overallRating || stats.averageRating).toFixed(1)
            }
          />
        </StatGrid>

        {/* ── Strengths ── */}
        <SectionTitle>Strengths</SectionTitle>
        <Card>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {loading ? (
              <Text style={{ color: colors.mutedForeground }}>Loading...</Text>
            ) : strengths.length > 0 ? (
              strengths.map((s) => (
                <Badge key={s} variant="secondary">
                  {s}
                </Badge>
              ))
            ) : (
              <Text style={{ color: colors.mutedForeground }}>
                No strengths data available
              </Text>
            )}
          </View>
        </Card>

        {/* ── Performance Metrics ── */}
        <SectionTitle>Performance Metrics</SectionTitle>
        <Card>
          {loading ? (
            <Text
              style={{
                color: colors.mutedForeground,
                textAlign: "center",
                paddingVertical: 8,
              }}
            >
              Loading metrics...
            </Text>
          ) : metrics.length > 0 ? (
            <>
              {/* Radar — needs at least 3 axes to render */}
              {metrics.length >= 3 && (
                <View style={{ alignItems: "center", marginBottom: 20 }}>
                  <RadarChart
                    data={metrics.map((m) => ({
                      metric: m.label,
                      value: m.value,
                    }))}
                    size={280}
                    color={colors.accent}
                    gridColor={colors.border}
                    labelColor={colors.mutedForeground}
                    maxValue={100}
                  />
                </View>
              )}

              {/* Numeric breakdown below */}
              {metrics.map((metric, i) => (
                <View key={metric.label}>
                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: 6,
                    }}
                  >
                    <Text style={{ fontSize: 15, color: colors.foreground }}>
                      {metric.label}
                    </Text>
                    <Text
                      style={{
                        fontSize: 15,
                        fontWeight: "600",
                        color: colors.foreground,
                      }}
                    >
                      {metric.value}
                    </Text>
                  </View>
                  <View
                    style={{
                      height: 6,
                      backgroundColor: colors.muted,
                      width: "100%",
                      marginBottom: 12,
                      borderRadius: 3,
                    }}
                  >
                    <View
                      style={{
                        height: 6,
                        backgroundColor: colors.primary,
                        width: `${Math.min(metric.value, 100)}%`,
                        borderRadius: 3,
                      }}
                    />
                  </View>
                  {i < metrics.length - 1 && <Separator />}
                </View>
              ))}
            </>
          ) : (
            <Text
              style={{
                color: colors.mutedForeground,
                textAlign: "center",
                paddingVertical: 8,
              }}
            >
              No performance data available
            </Text>
          )}
        </Card>

        {/* ── Account ── */}
        <SectionTitle>Account</SectionTitle>
        <Card>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 4,
            }}
          >
            <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
              Email
            </Text>
            <Text style={{ fontSize: 15, color: colors.foreground }}>
              {currentUser?.email}
            </Text>
          </View>
          <Separator />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 4,
            }}
          >
            <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
              Role
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: colors.foreground,
                textTransform: "capitalize",
              }}
            >
              {currentUser?.role}
            </Text>
          </View>
          <Separator />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              paddingVertical: 4,
            }}
          >
            <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
              Status
            </Text>
            <Text
              style={{ fontSize: 15, color: colors.primary, fontWeight: "500" }}
            >
              Active
            </Text>
          </View>
        </Card>

        {/* ── Theme toggle ── */}
        <SectionTitle>Appearance</SectionTitle>
        <Card>
          <TouchableOpacity
            onPress={cycleTheme}
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <Text style={{ fontSize: 15, color: colors.foreground }}>
              Theme
            </Text>
            <View
              style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
            >
              <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
                {themeLabel}
              </Text>
              <Ionicons
                name={themeIcon}
                size={20}
                color={colors.mutedForeground}
              />
            </View>
          </TouchableOpacity>
        </Card>

        {/* ── Sign out ── */}
        <Button variant="destructive" onPress={handleLogout}>
          Sign Out
        </Button>
      </View>
    </ScrollView>
    </PitchBackground>
  );
}
