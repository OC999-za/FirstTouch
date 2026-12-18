import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress as ProgressBar } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  CheckCircle2,
  Clock,
  Circle,
  TrendingUp,
  TrendingDown,
  Minus,
  Flag,
} from "lucide-react";
import { useTrainingData } from "@/context/TrainingDataContext";
import { mockPlayers } from "@/data/mockPlayers";

// TODO: once player accounts are wired to real login, resolve this from
// useAuth()'s currentUser instead of a hardcoded demo player. None of the
// other player-side pages (Dashboard/Performance) do this yet either.
const CURRENT_PLAYER_ID = mockPlayers[0]?.id;

const CATEGORY_FIELD = {
  Technical: "technicalScore",
  Tactical: "tacticalScore",
  Physical: "physicalScore",
  Mental: "mentalScore",
};

const STATUS_ICON = {
  "Not Started": Circle,
  "In Progress": Clock,
  Achieved: CheckCircle2,
};
const STATUS_VARIANT = {
  "Not Started": "secondary",
  "In Progress": "outline",
  Achieved: "default",
};

function CompletionBar({ label, completed, total }) {
  const pct = total ? Math.round((completed / total) * 100) : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium">
          {completed}/{total} · {pct}%
        </span>
      </div>
      <ProgressBar value={pct} />
    </div>
  );
}

function TrendIcon({ current, previous }) {
  if (previous == null)
    return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
  if (current > previous)
    return <TrendingUp className="w-3.5 h-3.5 text-primary" />;
  if (current < previous)
    return <TrendingDown className="w-3.5 h-3.5 text-destructive" />;
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
}

export default function Progress() {
  const {
    playerSessions,
    checkpoints,
    playerRecommendations,
    developmentScores,
    drills,
  } = useTrainingData();

  const mySessions = playerSessions.filter(
    (ps) => ps.playerId === CURRENT_PLAYER_ID,
  );
  const myCheckpoints = checkpoints.filter(
    (c) => c.playerId === CURRENT_PLAYER_ID,
  );
  const myRecommendations = playerRecommendations.filter(
    (r) => r.playerId === CURRENT_PLAYER_ID,
  );

  const history = developmentScores
    .filter((s) => s.playerId === CURRENT_PLAYER_ID)
    .sort((a, b) => new Date(a.progressDate) - new Date(b.progressDate));
  const latest = history[history.length - 1] || null;
  const previous = history[history.length - 2] || null;

  return (
    <AppLayout role="player" title="Progress">
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Completion</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <CompletionBar
              label="Training Attendance"
              completed={
                mySessions.filter((s) => s.status === "Completed").length
              }
              total={mySessions.length}
            />
            <CompletionBar
              label="Checkpoints Achieved"
              completed={
                myCheckpoints.filter((c) => c.status === "Achieved").length
              }
              total={myCheckpoints.length}
            />
            <CompletionBar
              label="Recommended Drills Completed"
              completed={
                myRecommendations.filter((r) => r.status === "Completed").length
              }
              total={myRecommendations.length}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Skill Ratings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {latest ? (
              Object.entries(CATEGORY_FIELD).map(([label, field]) => (
                <div key={label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-1.5">
                      {label}{" "}
                      <TrendIcon
                        current={latest[field]}
                        previous={previous?.[field]}
                      />
                    </span>
                    <span className="font-medium">{latest[field]}</span>
                  </div>
                  <ProgressBar value={latest[field]} />
                </div>
              ))
            ) : (
              <p className="text-sm text-muted-foreground">
                Your coach hasn't logged any scores yet.
              </p>
            )}
            {latest?.progressNote && (
              <p className="pt-2 text-xs border-t text-muted-foreground border-border">
                Coach's note: {latest.progressNote}
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Checkpoints</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {myCheckpoints.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No checkpoints set yet.
              </p>
            )}
            {myCheckpoints.map((c) => {
              const StatusIcon = STATUS_ICON[c.status];
              return (
                <div
                  key={c.id}
                  className="p-3 space-y-1.5 border border-border"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{c.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {c.category}
                      </p>
                    </div>
                    <Badge variant={STATUS_VARIANT[c.status]}>
                      <StatusIcon className="w-3 h-3 mr-1" /> {c.status}
                    </Badge>
                  </div>
                  {c.description && (
                    <p className="text-sm text-muted-foreground">
                      {c.description}
                    </p>
                  )}
                  {c.targetDate && (
                    <p className="flex items-center gap-1 text-xs text-muted-foreground">
                      <Flag className="w-3 h-3" /> Target:{" "}
                      {new Date(c.targetDate).toLocaleDateString("en-ZA")}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recommended Drills</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {myRecommendations.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No drills recommended yet.
              </p>
            )}
            {myRecommendations.map((r) => {
              const drill = drills.find((d) => d.id === r.drillId);
              return (
                <div key={r.id} className="p-3 space-y-1 border border-border">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">
                      {drill?.drillName || "Drill"}
                    </p>
                    <Badge
                      variant={
                        r.status === "Completed" ? "default" : "secondary"
                      }
                    >
                      {r.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">{r.focusArea}</p>
                  {r.recommendation && (
                    <p className="text-sm text-muted-foreground">
                      {r.recommendation}
                    </p>
                  )}
                  {drill?.coachingTips && (
                    <p className="px-3 py-2 mt-1 text-xs border border-primary/20 bg-primary/5 text-primary">
                      Coaching tip: {drill.coachingTips}
                    </p>
                  )}
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
