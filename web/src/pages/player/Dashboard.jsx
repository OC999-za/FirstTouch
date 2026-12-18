import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import AppLayout from "@/components/layout/AppLayout";
import StatCard from "@/components/common/StatCard";
import { upcomingSchedule } from "@/data/mockTraining";
import { playerDevelopmentFocus } from "@/data/mockDevelopment";
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Target,
  Trophy,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

export default function PlayerDashboard() {
const [dashboard, setDashboard] = useState({
  playerName: "",
  overallRating: 0,
  matchesPlayed: 0,
  goals: 0,
  trainingProgress: 0,
});

const [loading, setLoading] = useState(true);
useEffect(() => {
  fetchDashboard();
}, []);

const fetchDashboard = async () => {
  try {
    const data = await api.get("/players/dashboard");
    setDashboard(data);
  } catch (err) {
    console.error(err);
  } finally {
    setLoading(false);
  }
};

if (loading) {
  return (
    <AppLayout role="player" title="Player Dashboard">
      <div className="p-6">Loading dashboard...</div>
    </AppLayout>
  );
}

  return (
    <AppLayout role="player" title="Player Dashboard">
      <div className="space-y-6">
        <section>
          <h2 className="text-2xl font-bold tracking-tight">
            {`Welcome ${dashboard.playerName || "Player"}!`}
          </h2>
          <p className="text-muted-foreground">
            Track your performance, training progress, and upcoming team
            activity.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Overall Rating"
            value={dashboard.overallRating}
            note="+4 this season"
            icon={TrendingUp}
          />
          <StatCard
            title="Matches Played"
            value={dashboard.matchesPlayed}
            note="12 starts"
            icon={Trophy}
          />
          <StatCard
            title="Training Progress"
            value={`${dashboard.trainingProgress}%`}
            note="Current plan completion"
            icon={Dumbbell}
          />
          <StatCard
            title="Goals"
            value={dashboard.goals}
            note="Top scorer in squad"
            icon={Target}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-primary" />
                <CardTitle>Current Development Focus</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {playerDevelopmentFocus.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between mb-2 text-sm">
                    <span>{item.label}</span>
                    <span className="font-medium">{item.value}%</span>
                  </div>
                  <Progress value={item.value} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-primary" />
                <CardTitle>Upcoming Schedule</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {upcomingSchedule.map((item) => (
                <div
                  key={item.title}
                  className="flex items-center justify-between p-4 border rounded-lg border-border bg-background"
                >
                  <div>
                    <p className="font-medium">{item.title}</p>
                    <p className="text-sm text-muted-foreground">{item.date}</p>
                  </div>
                  <Badge variant="secondary">{item.type}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </section>
      </div>
    </AppLayout>
  );
}
