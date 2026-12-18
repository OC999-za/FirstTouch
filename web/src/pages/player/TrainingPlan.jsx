import AppLayout from "@/components/layout/AppLayout";
import { Dumbbell, Timer, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useTrainingData } from "@/context/TrainingDataContext";
import { mockPlayers } from "@/data/mockPlayers";

// TODO: resolve from real logged-in player once player auth is wired up —
// see the same note in player/Progress.jsx.
const CURRENT_PLAYER_ID = mockPlayers[0]?.id;

const STATUS_VARIANT = {
  Scheduled: "outline",
  Completed: "default",
  Missed: "destructive",
};

export default function TrainingPlan() {
  const { sessions, drills, playerSessions } = useTrainingData();

  const mySessions = playerSessions
    .filter((ps) => ps.playerId === CURRENT_PLAYER_ID)
    .map((ps) => ({
      ...ps,
      session: sessions.find((s) => s.id === ps.sessionId),
    }))
    .filter((ps) => ps.session)
    .sort((a, b) => new Date(a.session.date) - new Date(b.session.date));

  return (
    <AppLayout role="player" title="Training Plan">
      <div className="space-y-6">
        <section className="grid gap-4">
          {mySessions.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No training sessions assigned yet.
            </p>
          )}

          {mySessions.map((ps) => {
            const sessionDrills = ps.session.drillIds
              .map((id) => drills.find((d) => d.id === id))
              .filter(Boolean);
            const totalMinutes = sessionDrills.reduce(
              (sum, d) => sum + (d.duration || 0),
              0,
            );

            return (
              <Card key={ps.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <Dumbbell className="w-5 h-5 text-primary" />
                        <CardTitle>{ps.session.title}</CardTitle>
                      </div>
                      <p className="flex items-center gap-1 mt-1 text-sm text-muted-foreground">
                        <CalendarDays className="w-3.5 h-3.5" />
                        {new Date(ps.session.date).toLocaleDateString("en-ZA", {
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <Badge variant={STATUS_VARIANT[ps.status]}>
                      {ps.status}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Timer className="w-4 h-4" />
                    {totalMinutes} min total
                  </div>

                  <div className="space-y-1.5">
                    {sessionDrills.map((d) => (
                      <div
                        key={d.id}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <Badge variant="secondary">{d.drillName}</Badge>
                        {d.coachingTips && (
                          <span className="text-xs text-muted-foreground">
                            {d.coachingTips}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>

                  {ps.session.notes && (
                    <p className="text-sm text-muted-foreground">
                      {ps.session.notes}
                    </p>
                  )}

                  {ps.status === "Completed" && ps.coachNotes && (
                    <p className="px-3 py-2 text-sm border border-primary/20 bg-primary/5 text-primary">
                      Coach's note: {ps.coachNotes}
                    </p>
                  )}
                  {ps.status === "Missed" && ps.coachNotes && (
                    <p className="px-3 py-2 text-sm border border-destructive/20 bg-destructive/5 text-destructive">
                      {ps.coachNotes}
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </section>
      </div>
    </AppLayout>
  );
}
