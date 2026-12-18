import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { api } from "@/lib/api";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

export default function TeamData() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [players, setPlayers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [teamPerformanceTrend, setTeamPerformanceTrend] = useState([]);
  const [graphLoading, setGraphLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setGraphLoading(true);
        setError(null);

        // Fetch team roster
        const token = localStorage.getItem("firsttouch_token");

        if (!token) {
          throw new Error("No authentication token found. Please log in.");
        }

        const response = await fetch("http://localhost:5000/api/team/roster", {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
          },
        });

        const rawText = await response.text();

        if (!response.ok) {
          let errorMsg = `HTTP ${response.status}`;

          try {
            const errorJson = JSON.parse(rawText);
            errorMsg = errorJson.message || errorJson.error || errorMsg;
          } catch (_) {
            errorMsg += `: ${rawText.substring(0, 200)}`;
          }

          throw new Error(errorMsg);
        }

        const data = JSON.parse(rawText);

        const roster = Array.isArray(data) ? data : data.data || [];

        setPlayers(roster);

        // Fetch team's matches and player performances
        const matchResponse = await api.get("/matches/coach?limit=50");

        console.log("Match data for graph:", matchResponse);

        const matches = matchResponse.matches || [];

        const monthlyByPlayer = {};

        matches.forEach((match) => {
          if (!match.matchDate || !match.players) return;

          const date = new Date(match.matchDate);
          const month = date.toLocaleDateString("en-ZA", {
            month: "short",
            year: "numeric",
          });

          if (!monthlyByPlayer[month]) {
            monthlyByPlayer[month] = { date, players: {} };
          }

          match.players.forEach((p) => {
            const rating = Number(p.rating);
            if (isNaN(rating) || rating <= 0 || !p.PlayerID) return;

            if (!monthlyByPlayer[month].players[p.PlayerID]) {
              monthlyByPlayer[month].players[p.PlayerID] = {
                total: 0,
                count: 0,
              };
            }
            monthlyByPlayer[month].players[p.PlayerID].total += rating;
            monthlyByPlayer[month].players[p.PlayerID].count += 1;
          });
        });

        const trend = Object.entries(monthlyByPlayer)
          .map(([month, data]) => {
            const perPlayerAverages = Object.values(data.players)
              .map((p) => p.total / p.count)
              .filter((v) => v > 0);

            if (perPlayerAverages.length === 0) return null;

            const monthlyAvg =
              perPlayerAverages.reduce((a, b) => a + b, 0) /
              perPlayerAverages.length;

            return {
              month,
              rating: Number(monthlyAvg.toFixed(2)),
              date: data.date,
            };
          })
          .filter(Boolean)
          .sort((a, b) => a.date - b.date)
          .map(({ month, rating }) => ({ month, rating }));

        if (trend.length === 0) {
          setTeamPerformanceTrend([{ month: "No Matches", rating: 0 }]);
        } else {
          setTeamPerformanceTrend(trend);
        }
      } catch (err) {
        console.error("Fetch error:", err);
        setError(err.message);
      } finally {
        setLoading(false);
        setGraphLoading(false);
      }
    };

    fetchData();
  }, []);

  const filtered = players.filter((p) => {
    const fullName = `${p.firstName || ""} ${p.lastName || ""}`.toLowerCase();
    const pos = p.primaryPosition?.toLowerCase() || "";
    const query = search.toLowerCase();
    return fullName.includes(query) || pos.includes(query);
  });

  if (loading) {
    return (
      <AppLayout role="coach" title="Player Profiles">
        <div className="flex items-center justify-center h-64">
          <p className="text-muted-foreground">Loading roster…</p>
        </div>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout role="coach" title="Player Profiles">
        <div className="p-4 text-red-500 border border-red-300 rounded bg-red-50">
          <strong>Error loading players:</strong> {error}
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="coach" title="Player Profiles">
      <div className="space-y-6">
        <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search players…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </section>

        <div className="grid gap-4 md:grid-cols-3">
          <Card className="md:col-span-3">
            <CardHeader>
              <CardTitle>Average Team Rating (Monthly)</CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Each point shows the average of all players' individual average
                ratings for that month.
              </p>
            </CardHeader>
            <CardContent>
              {graphLoading ? (
                <div className="flex items-center justify-center h-80">
                  <p className="text-muted-foreground">Loading graph…</p>
                </div>
              ) : (
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={teamPerformanceTrend}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="month" />
                      <YAxis domain={[0, 10]} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="rating"
                        stroke="currentColor"
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((player) => (
            <Card key={player.UserID} className="flex flex-col">
              <CardHeader>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <CardTitle>
                      {player.firstName} {player.lastName}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {player.primaryPosition || "N/A"}
                      {player.jerseyNumber && ` • #${player.jerseyNumber}`}
                      {player.preferredFoot && ` • ${player.preferredFoot}`}
                      {player.age && ` • Age ${player.age}`}
                    </p>
                  </div>
                  <Badge>{player.overallRating ?? "—"}</Badge>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col flex-1 space-y-4">
                {player.strengths && player.strengths.length > 0 && (
                  <div>
                    <p className="mb-2 text-sm font-medium">Key Strengths</p>
                    <div className="flex flex-wrap gap-2">
                      {player.strengths.map((strength) => (
                        <Badge key={strength} variant="secondary">
                          {strength}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                <Button
                  className="w-full mt-auto"
                  onClick={() => navigate(`/player/${player.UserID}/profile`)}
                >
                  View Full Profile
                </Button>
              </CardContent>
            </Card>
          ))}

          {filtered.length === 0 && (
            <p className="py-8 text-center col-span-full text-muted-foreground">
              No players match your search.
            </p>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
