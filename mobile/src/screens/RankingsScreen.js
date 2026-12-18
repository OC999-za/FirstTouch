import { useState, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { useTheme } from "../context/ThemeContext";
import { Card, Badge, StatCard, StatGrid } from "../components/ui";
import { Ionicons } from "@expo/vector-icons";
import { playersApi } from "../api/players";
import PitchBackground from "../components/PitchBackground";
const STATUS_VARIANT = {
  Recommended: "default",
  Shortlisted: "secondary",
  Available: "outline",
};

export default function RankingsScreen() {
  const { colors } = useTheme();
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Fetch real data and transform it ──
  useEffect(() => {
    const fetchPlayers = async () => {
      try {
        setLoading(true);
        setError(null);
        const response = await playersApi.getPublicPlayers(100);
        const data = response.data || response;

        let playerData = Array.isArray(data) ? data : data.players || [];

        const transformed = playerData.map((p) => ({
          id: p.PlayerID || p.id,
          name:
            p.name ||
            `${p.firstName || ""} ${p.lastName || ""}`.trim() ||
            "Unknown",
          position: p.position || p.primaryPosition || "N/A",
          team: p.team || p.teamName || "Free Agent",
          location: p.location || p.region || "Unknown",
          rating: p.rating || p.overallRating || 0,
          status: p.status || "Available",
        }));
        setPlayers(transformed);
      } catch (err) {
        console.error("Failed to load rankings:", err);
        setError("Could not load players. Please try again later.");
      } finally {
        setLoading(false);
      }
    };
    fetchPlayers();
  }, []);

  // ── Filtering ──
  const filtered = players
    .map((p, i) => ({ ...p, rank: i + 1 }))
    .filter(
      (p) =>
        p.name?.toLowerCase().includes(search.toLowerCase()) ||
        p.position?.toLowerCase().includes(search.toLowerCase()) ||
        p.location?.toLowerCase().includes(search.toLowerCase()) ||
        p.team?.toLowerCase().includes(search.toLowerCase()),
    );

  // ── Stats ──
  const topRating = players.length
    ? Math.max(...players.map((p) => p.rating || 0))
    : 0;
  const regions = new Set(players.map((p) => p.location).filter(Boolean)).size;

  return (
    <PitchBackground>
      <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
        <View
          style={{ paddingHorizontal: 20, paddingTop: 24, paddingBottom: 40 }}
        >
          {/* Stats */}
          <StatGrid style={{ flexDirection: "row", gap: 12, marginBottom: 24 }}>
            <StatCard title="Players" value={players.length.toString()} />
            <StatCard title="Top Rating" value={topRating.toString()} />
            <StatCard title="Regions" value={regions.toString()} />
          </StatGrid>

          {/* Search */}
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              borderWidth: 1,
              borderColor: colors.input,
              backgroundColor: colors.background,
              paddingHorizontal: 12,
              marginBottom: 24,
            }}
          >
            <Ionicons
              name="search-outline"
              size={18}
              color={colors.mutedForeground}
            />
            <TextInput
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingHorizontal: 10,
                fontSize: 15,
                color: colors.foreground,
              }}
              placeholder="Search player or position..."
              placeholderTextColor={colors.mutedForeground}
              value={search}
              onChangeText={setSearch}
            />
          </View>

          <Text
            style={{
              fontSize: 15,
              fontWeight: "600",
              color: colors.foreground,
              marginBottom: 16,
            }}
          >
            {filtered.length} players
          </Text>

          {loading ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <ActivityIndicator size="large" color={colors.primary} />
            </View>
          ) : error ? (
            <View style={{ paddingVertical: 40, alignItems: "center" }}>
              <Text style={{ color: colors.destructive, textAlign: "center" }}>
                {error}
              </Text>
            </View>
          ) : (
            filtered.map((player, index) => (
              <Card key={player.id || index}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                  }}
                >
                  {/* Rank + Info */}
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "flex-start",
                      flex: 1,
                      gap: 12,
                    }}
                  >
                    {/* Rank number */}
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        alignItems: "center",
                        justifyContent: "center",
                        backgroundColor:
                          player.rank <= 3 ? colors.primary : colors.muted,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 13,
                          fontWeight: "bold",
                          color:
                            player.rank <= 3
                              ? colors.primaryForeground
                              : colors.mutedForeground,
                        }}
                      >
                        #{player.rank}
                      </Text>
                    </View>

                    {/* Player info */}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: 16,
                          fontWeight: "600",
                          color: colors.foreground,
                        }}
                      >
                        {player.name}
                      </Text>
                      <Text
                        style={{
                          fontSize: 13,
                          color: colors.mutedForeground,
                          marginTop: 2,
                        }}
                      >
                        {player.position} • {player.team}
                      </Text>
                      <Text
                        style={{ fontSize: 13, color: colors.mutedForeground }}
                      >
                        {player.location}
                      </Text>
                    </View>
                  </View>

                  {/* Rating */}
                  <View style={{ alignItems: "flex-end", gap: 8 }}>
                    <View
                      style={{
                        backgroundColor: colors.primary,
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: 15,
                          fontWeight: "bold",
                          color: colors.primaryForeground,
                        }}
                      >
                        {player.rating}
                      </Text>
                    </View>
                    {/**/}
                    {/* <Badge variant={STATUS_VARIANT[player.status]}>
                    {player.status}
                  </Badge> */}
                  </View>
                </View>
              </Card>
            ))
          )}

          {!loading && !error && filtered.length === 0 && (
            <View style={{ paddingVertical: 48, alignItems: "center" }}>
              <Text style={{ fontSize: 15, color: colors.mutedForeground }}>
                No players match your search.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </PitchBackground>
  );
}
