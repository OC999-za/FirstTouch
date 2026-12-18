import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  TrendingUp,
  TrendingDown,
  Minus,
  CheckCircle2,
  Clock,
  Circle,
} from "lucide-react";
import { useTrainingData } from "@/context/TrainingDataContext";
import { trainingApi } from "@/lib/api/trainingApi";
import { progressApi } from "@/lib/api/progressApi";
import { developmentApi } from "@/lib/api/developmentApi";
import { useToast } from "@/context/ToastContext";

const CATEGORY_FIELD = {
  Technical: "technicalScore",
  Tactical: "tacticalScore",
  Physical: "physicalScore",
  Mental: "mentalScore",
};

const PREVIOUS_FIELD = {
  Technical: "technicalScorePrevious",
  Tactical: "tacticalScorePrevious",
  Physical: "physicalScorePrevious",
};

const LOGGABLE_CATEGORY_FIELD = {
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
const SESSION_STATUS_VARIANT = {
  Scheduled: "secondary",
  Completed: "default",
  Missed: "destructive",
};

const INITIAL_SCORE_FORM = {
  mentalScore: "",
  progressNote: "",
};

function playerScoreHistory(developmentScores, playerId) {
  return developmentScores
    .filter((s) => s.playerId === playerId)
    .sort((a, b) => new Date(a.progressDate) - new Date(b.progressDate));
}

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
      <Progress value={pct} />
    </div>
  );
}

function TrendIcon({ current, previous, noData }) {
  if (noData)
    return (
      <Minus
        className="w-3.5 h-3.5 text-muted-foreground/40"
        title="Not enough match history yet to show a trend"
      />
    );
  if (previous == null)
    return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
  if (current > previous)
    return <TrendingUp className="w-3.5 h-3.5 text-primary" />;
  if (current < previous)
    return <TrendingDown className="w-3.5 h-3.5 text-destructive" />;
  return <Minus className="w-3.5 h-3.5 text-muted-foreground" />;
}

export default function Development() {
  const navigate = useNavigate();
  const toast = useToast();

  // Context data (still using for addDevelopmentScore)
  const { addDevelopmentScore } = useTrainingData();

  // ─── Roster ────────────────────────────────
  const [roster, setRoster] = useState([]);
  const [loadingRoster, setLoadingRoster] = useState(true);
  const [activePlayerId, setActivePlayerId] = useState(null);

  // ─── Sessions (API) ──────────────────────
  const [playerSessions, setPlayerSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // ─── Checkpoints (API) ────────────────────
  const [checkpoints, setCheckpoints] = useState([]);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);

  // ─── Development Scores (API) ─────────────
  const [developmentScores, setDevelopmentScores] = useState([]);
  const [loadingScores, setLoadingScores] = useState(false);

  // ─── Recommended Drills (API) ─────────────
  const [playerRecommendations, setPlayerRecommendations] = useState([]);
  const [loadingRecommendations, setLoadingRecommendations] = useState(false);

  // ─── Score form ──────────────────────────
  const [scoreForm, setScoreForm] = useState(INITIAL_SCORE_FORM);
  const [scoreSaved, setScoreSaved] = useState(false);

  // ─── Fetch roster on mount ────────────────
  useEffect(() => {
    const fetchRoster = async () => {
      try {
        const res = await trainingApi.getRoster();
        if (res?.success) {
          setRoster(res.data);
          if (res.data.length > 0) {
            setActivePlayerId(res.data[0].id);
          }
        } else {
          console.error("Failed to fetch roster:", res?.message);
        }
      } catch (error) {
        console.error("Error fetching roster:", error);
      } finally {
        setLoadingRoster(false);
      }
    };
    fetchRoster();
  }, []);

  // ─── Fetch player data when activePlayerId changes ──
  useEffect(() => {
    if (!activePlayerId) return;

    const fetchPlayerData = async () => {
      setLoadingSessions(true);
      setLoadingCheckpoints(true);
      setLoadingScores(true);
      setLoadingRecommendations(true);
      try {
        const [sessionsRes, checkpointsRes, scoresRes, recsRes] = await Promise.all([
          trainingApi.getPlayerSessions(activePlayerId),
          progressApi.getPlayerCheckpoints(activePlayerId),
          developmentApi.getScores(activePlayerId),
          trainingApi.getPlayerRecommendations(activePlayerId),
        ]);

        if (sessionsRes?.success) {
          setPlayerSessions(sessionsRes.data || []);
        }
        if (checkpointsRes?.success) {
          setCheckpoints(checkpointsRes.data || []);
        }
        if (scoresRes?.success) {
          setDevelopmentScores(scoresRes.data || []);
        }
        if (recsRes?.success) {
          setPlayerRecommendations(recsRes.data || []);
        }
      } catch (error) {
        console.error("Error fetching player data:", error);
      } finally {
        setLoadingSessions(false);
        setLoadingCheckpoints(false);
        setLoadingScores(false);
        setLoadingRecommendations(false);
      }
    };

    fetchPlayerData();
  }, [activePlayerId]);

  const activePlayer = roster.find((p) => p.id === activePlayerId);

  // ─── Derived data ──────────────────────────
  const myCheckpoints = checkpoints;
  // Use real recommendations from the API
  const myRecommendations = playerRecommendations;

  const history = playerScoreHistory(developmentScores, activePlayerId);
  const latest = history[history.length - 1] || null;
  const previous = history[history.length - 2] || null;

  // Training attendance
  const completedSessions = playerSessions.filter(s => s.status === "Completed").length;
  const totalSessions = playerSessions.length;

  // Recent sessions
  const recentSessions = playerSessions.slice(0, 5);

  // ─── Score submit ──────────────────────────
  async function handleScoreSubmit(e) {
    e.preventDefault();
    try {
      await developmentApi.addScore({
        playerId: activePlayerId,
        mentalScore: Number(scoreForm.mentalScore) || 0,
        progressNote: scoreForm.progressNote,
      });
      // Refresh scores after saving
      const refreshed = await developmentApi.getScores(activePlayerId);
      setDevelopmentScores(refreshed.data || []);
      setScoreForm(INITIAL_SCORE_FORM);
      setScoreSaved(true);
      setTimeout(() => setScoreSaved(false), 2500);
    } catch (error) {
      console.error("Failed to save score:", error);
      toast.error("Could not save score. Please try again.");
    }
  }

  // ─── Loading state ──────────────────────
  if (loadingRoster) {
    return (
      <AppLayout role="coach" title="Development">
        <div className="flex items-center justify-center py-20">
          <p className="text-muted-foreground">Loading players...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="coach" title="Development">
      <div className="space-y-6">

        {/* Player selector */}
        <div className="flex flex-wrap gap-2">
          {roster.map((p) => (
            <button
              key={p.id}
              onClick={() => setActivePlayerId(p.id)}
              className={`px-3 py-1.5 text-sm border transition-colors ${
                activePlayerId === p.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border hover:bg-muted/40"
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>

        {activePlayer && (
          <div className="grid gap-5 lg:grid-cols-3">
            {/* Completion bars */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Completion</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <CompletionBar
                  label="Training Attendance"
                  completed={completedSessions}
                  total={totalSessions}
                />
                <CompletionBar
                  label="Checkpoints Achieved"
                  completed={myCheckpoints.filter((c) => c.status === "Achieved").length}
                  total={myCheckpoints.length}
                />
                <CompletionBar
                  label="Recommended Drills Completed"
                  completed={myRecommendations.filter((r) => r.status === "Completed").length}
                  total={myRecommendations.length}
                />
              </CardContent>
            </Card>

            {/* Skill ratings */}
            <Card>
              <CardHeader>
                <CardTitle>Skill Ratings</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Technical/Vision/Physical from match performance · Mental
                  from your last log
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingScores ? (
                  <p className="text-sm text-muted-foreground">Loading scores...</p>
                ) : latest ? (
                  Object.entries(CATEGORY_FIELD).map(([label, field]) => {
                    const previousField = PREVIOUS_FIELD[label];
                    const isWindowed = Boolean(previousField);
                    return (
                    <div key={label} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-1.5">
                          {label}{" "}
                          <TrendIcon
                            current={latest[field]}
                            previous={
                              isWindowed
                                ? latest[previousField]
                                : previous?.[field]
                            }
                            noData={isWindowed && !latest.hasTrendData}
                          />
                        </span>
                        <span className="font-medium">
                          {latest[field] ?? "Not logged"}
                        </span>
                      </div>
                      <Progress value={latest[field] ?? 0} />
                    </div>
                    );
                  })
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No scores logged yet.
                  </p>
                )}
                {latest?.progressNote && (
                  <p className="pt-2 text-xs border-t text-muted-foreground border-border">
                    Last note: {latest.progressNote}
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Checkpoints list */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Checkpoints</CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/coach/progress-checkpoints")}
                  >
                    Manage
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {loadingCheckpoints ? (
                  <p className="text-sm text-muted-foreground">Loading checkpoints...</p>
                ) : myCheckpoints.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No checkpoints set for {activePlayer.name} yet.
                  </p>
                ) : (
                  myCheckpoints.map((c) => {
                    const StatusIcon = STATUS_ICON[c.status];
                    return (
                      <div
                        key={c.id}
                        className="flex items-center justify-between px-3 py-2 border border-border"
                      >
                        <div>
                          <p className="text-sm font-medium">{c.title}</p>
                          <p className="text-xs text-muted-foreground">{c.category}</p>
                        </div>
                        <Badge variant={STATUS_VARIANT[c.status]}>
                          <StatusIcon className="w-3 h-3 mr-1" /> {c.status}
                        </Badge>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            {/* Log new score */}
            <Card>
              <CardHeader>
                <CardTitle>Log Development Score</CardTitle>
                <p className="text-xs text-muted-foreground">
                  Technical, Vision and Physical are calculated automatically
                  from match performances. Mental is your call.
                </p>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleScoreSubmit} className="space-y-3">
                  {Object.entries(LOGGABLE_CATEGORY_FIELD).map(([label, field]) => (
                    <div key={field} className="space-y-1">
                      <Label className="text-xs">{label} (0-100)</Label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={scoreForm[field]}
                        onChange={(e) =>
                          setScoreForm((p) => ({
                            ...p,
                            [field]: e.target.value,
                          }))
                        }
                        className="flex h-8 w-full border border-input bg-background px-2 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      />
                    </div>
                  ))}
                  <div className="space-y-1">
                    <Label className="text-xs">Note</Label>
                    <Textarea
                      rows={2}
                      value={scoreForm.progressNote}
                      onChange={(e) =>
                        setScoreForm((p) => ({
                          ...p,
                          progressNote: e.target.value,
                        }))
                      }
                    />
                  </div>
                  {scoreSaved && (
                    <p className="text-xs text-primary">Score logged.</p>
                  )}
                  <Button type="submit" size="sm" className="w-full">
                    Save Score
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Recent sessions */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Recent Training Sessions</CardTitle>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate("/coach/training-schedule")}
                  >
                    Manage
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {loadingSessions ? (
                  <p className="text-sm text-muted-foreground">Loading sessions...</p>
                ) : recentSessions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No sessions recorded for {activePlayer.name} yet.
                  </p>
                ) : (
                  recentSessions.map((ps) => (
                    <div
                      key={ps.id}
                      className="flex items-center justify-between px-3 py-2 border border-border"
                    >
                      <div>
                        <p className="text-sm font-medium">
                          {ps.session?.title || "Session"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {ps.session?.date
                            ? new Date(ps.session.date).toLocaleDateString("en-ZA", {
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                              })
                            : "Date unknown"}
                          {ps.coachNotes && ` · ${ps.coachNotes}`}
                        </p>
                      </div>
                      <Badge variant={SESSION_STATUS_VARIANT[ps.status]}>
                        {ps.status}
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </AppLayout>
  );
}