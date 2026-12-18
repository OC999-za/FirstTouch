import { useEffect, useState } from "react";
import AppLayout from "@/components/layout/AppLayout";
import StatCard from "@/components/common/StatCard";
import ActivityFeed from "@/components/common/ActivityFeed";
import PlayerRatingList from "@/components/common/PlayerRatingList";
import PendingTasksWidget from "@/components/common/PendingTasksWidget";
//import { coachActivity } from "@/data/mockMessages";
import { api } from "@/lib/api";
import { taskApi } from "@/lib/api/taskApi";
import BlurText from "@/components/ui/blur-text";

import {
  Users,
  Trophy,
  MessageSquare,
  TrendingUp,
} from "lucide-react";

export default function CoachDashboard() {

  const [dashboard, setDashboard] = useState({
    coachName: "",
    totalPlayers: 0,
    playersThisMonth: 0,
    totalMatches: 0,
    averageRating: 0,
    unreadMessages: 0,
    lastMatch: null,
    topPlayers: [],
    recentActivity: [],
  });

  const [loading, setLoading] = useState(true);
  const [pendingTasks, setPendingTasks] = useState([]);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await api.get("/coach/dashboard");
      setDashboard(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }

    try {
      const taskData = await taskApi.getPendingTasks(5, 0);
      setPendingTasks(
        (taskData.tasks || []).map((t) => ({
          id: t.TaskID,
          title: t.title,
          description: t.description,
          createdAt: t.createdAt,
        }))
      );
    } catch (err) {
      console.error("Failed to load pending tasks:", err);
    }
  };

  if (loading) {
    return (
      <AppLayout role="coach" title="Coach Dashboard">
        <div className="p-6">Loading dashboard...</div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="coach" title="Coach Dashboard">
      <div className="space-y-6">
        <section>
          <BlurText 
            className="text-2xl font-bold tracking-tight"
            text={`Welcome Coach, ${dashboard.coachName || "Coach"}!`}
            delay={150}
            animateBy="words"
            direction="top"
          />
          

          <BlurText 
            className="mt-1 text-muted-foreground"
            text="Track your players, team performance, and match activity from one place."
            delay={150}
            animateBy="words"
            direction="top"
          />
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Registered Players"
            value={dashboard.totalPlayers}
            note={`+${dashboard.playersThisMonth} this month`}
            icon={Users}
            iconColor="text-indigo-400"
          />

          <StatCard
            title="Matches Recorded"
            value={dashboard.totalMatches}
            note={
               dashboard.lastMatch
                  ? `Last match: ${new Date(
                      dashboard.lastMatch
                   ).toLocaleDateString()}`
                 : "No matches recorded"
                }
            icon={Trophy}
            iconColor="text-amber-400"
          />

          <StatCard
              title="Recruiter Messages"
              value={dashboard.unreadMessages}
              note={
                  dashboard.unreadMessages === 1
                      ? "1 unread message"
                      : `${dashboard.unreadMessages} unread messages`
              }
              icon={MessageSquare}
              iconColor="text-blue-400"
          />

          <StatCard
            title="Avg. Team Rating"
            value={`${dashboard.averageRating}/10`}
            note="Across all registered players"
            icon={TrendingUp}
            iconColor="text-emerald-400"
          />
        </section>

        <section>
          <PendingTasksWidget items={pendingTasks} />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
        <ActivityFeed
            title="Recent Activity"
            items={dashboard.recentActivity || []}
        />

          <PlayerRatingList
            title="Top Players"
            players={dashboard.topPlayers.map(player => ({
              name: `${player.firstName} ${player.lastName}`,
              rating: Number(player.overallRating) || 0,
              position: player.primaryPosition,
              avatar: player.playerImageURL,
            }))}
          />
        </section>
      </div>
    </AppLayout>
  );
}