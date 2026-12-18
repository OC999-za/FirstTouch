import AppLayout from "@/components/layout/AppLayout";
import {
  Download,
  TrendingUp,
  Trophy,
  Goal,
  Calendar,
  Users,
  BarChart3,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import StatCard from "@/components/common/StatCard";
import TeamPerformanceTrendChart from "@/components/common/Charts/TeamPerformanceTrendChart";
import { useEffect, useState } from "react";
import {
  getTeamPerformance,
  exportTeamPerformance,
  getMatchTrend,
} from "@/services/matchService";
import { useToast } from "@/context/ToastContext";

export default function CoachReports() {
  const toast = useToast();
  const [performance, setPerformance] = useState(null);
  const [trendData, setTrendData] = useState([]); //
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // ── Helper to download CSV ──
  const downloadFile = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  };

  async function fetchTeamPerformance() {
    try {
      setLoading(true);
      const response = await getTeamPerformance();
      if (response.success) {
        setPerformance(response.data);
        console.log("Team performance:", response.data);
      } else {
        setError("Failed to load team performance.");
      }

      //  NEW: Fetch trend data
      const trendResponse = await getMatchTrend();
      if (trendResponse.success) {
        setTrendData(trendResponse.data);
        console.log("Trend data:", trendResponse.data);
      }
    } catch (err) {
      console.error("Error fetching team performance:", err);
      setError("Unable to fetch performance data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTeamPerformance();
  }, []);

  if (loading) {
    return (
      <AppLayout role="coach" title="Reports">
        <p>Loading reports...</p>
      </AppLayout>
    );
  }

  if (error || !performance) {
    return (
      <AppLayout role="coach" title="Reports">
        <div className="py-12 text-center">
          <p className="text-destructive">{error || "No data available"}</p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={fetchTeamPerformance}
          >
            Retry
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="coach" title="Reports">
      <div className="space-y-6">
        {/* ── Key Stats ── */}
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Matches Played"
            value={performance.matches || 0}
            note="Total matches"
            icon={Calendar}
          />
          <StatCard
            title="Wins / Draws / Losses"
            value={`${performance.wins || 0} / ${performance.draws || 0} / ${performance.losses || 0}`}
            note="Record"
            icon={Trophy}
          />
          <StatCard
            title="Goals Scored / Conceded"
            value={`${performance.goalsScored || 0} / ${performance.goalsConceded || 0}`}
            note={`Goal difference: ${performance.goalDifference || 0}`}
            icon={Goal}
          />
          <StatCard
            title="Win Rate"
            value={`${performance.winRate?.toFixed(1) || 0}%`}
            note="Percentage of matches won"
            icon={TrendingUp}
          />
        </section>

        {/* ── Detailed Stats Card ── */}
        <section>
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                <CardTitle>Performance Breakdown</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Matches</span>
                <span>{performance.matches || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Wins</span>
                <span className="text-green-600">{performance.wins || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Draws</span>
                <span className="text-yellow-600">
                  {performance.draws || 0}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Losses</span>
                <span className="text-red-600">{performance.losses || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Goals Scored</span>
                <span>{performance.goalsScored || 0}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-border">
                <span className="font-medium">Goals Conceded</span>
                <span>{performance.goalsConceded || 0}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="font-medium">Goal Difference</span>
                <span
                  className={
                    performance.goalDifference >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }
                >
                  {performance.goalDifference >= 0 ? "+" : ""}
                  {performance.goalDifference || 0}
                </span>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* ── NEW: Performance Trend Chart ── */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle>Performance Trend</CardTitle>
              <p className="text-sm text-muted-foreground">
                Cumulative wins, draws, and losses over time
              </p>
            </CardHeader>
            <CardContent>
              <TeamPerformanceTrendChart data={trendData} />
            </CardContent>
          </Card>
        </section>

        {/* ── Export Report ── */}
        <section>
          <Card>
            <CardHeader>
              <CardTitle>Export Report</CardTitle>
            </CardHeader>
            <CardContent>
              <Button
                variant="outline"
                onClick={async () => {
                  try {
                    const blob = await exportTeamPerformance();
                    downloadFile(blob, "team_performance.csv");
                  } catch (error) {
                    console.error("Export failed:", error);
                    toast.error("Failed to export team performance.");
                  }
                }}
              >
                <Download className="w-4 h-4 mr-2" />
                Export Team Performance Report
              </Button>
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
