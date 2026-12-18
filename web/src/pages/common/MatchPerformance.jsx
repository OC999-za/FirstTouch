import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import axios from "axios";
import { animate, motion } from "motion/react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceDot,
} from "recharts";
import AppLayout from "@/components/layout/AppLayout";
import { useAuth } from "@/context/useAuth";
import { useToast } from "@/context/ToastContext";
import { playersApi } from "@/lib/api/players";
import {
  getMatchesForPlayer,
  getMatchVideos,
  updatePlayerPerformance,
  getMyMatchNote,
  saveMyMatchNote,
} from "@/services/matchService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Pencil,
  Film,
  Save,
  X,
  NotebookPen,
  Lock,
  Trophy,
  MapPin,
  CalendarDays,
  Timer,
  AlertCircle,
} from "lucide-react";

// Uploaded files are served by the API at /uploads (outside the /api prefix).
const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:5000/api").replace(/\/api\/?$/, "");
const mediaUrl = (filePath) => `${API_ORIGIN}/uploads/${String(filePath).replace(/\\/g, "/").replace(/^\/+/, "")}`;

const ROLE_LAYOUT = {
  coach: "coach",
  player: "player",
  recruiter: "recruiter",
  admin: "admin",
};

// ── Position-aware stat sets ────────────────────────────────────────────────
// primaryPosition values vary ("ST", "Forward", "CB", "Goalkeeper"...), so we
// bucket them into four groups to decide which numbers matter most.
function positionGroup(position = "") {
  const p = position.toLowerCase();
  if (/gk|goal ?keeper|keeper/.test(p)) return "GK";
  if (/cb|lb|rb|lwb|rwb|def|back|sweeper/.test(p)) return "DEF";
  if (/cm|cdm|cam|dm|am|lm|rm|mid/.test(p)) return "MID";
  return "FWD";
}

const KEY_METRICS = {
  FWD: ["goals", "assists", "shots", "shotsOnTarget", "keyPasses", "dribblesCompleted"],
  MID: ["passesCompleted", "keyPasses", "assists", "dribblesCompleted", "interceptions", "tackles"],
  DEF: ["tackles", "interceptions", "clearances", "blocks", "aerialDuelsWon", "passesCompleted"],
  GK: ["saves", "claims", "sweeperActions", "passesFromBack", "penaltiesSaved", "cleanSheets"],
};

const SUMMARY_TILES = {
  FWD: ["goals", "assists", "shots", "keyPasses"],
  MID: ["assists", "keyPasses", "passesCompleted", "tackles"],
  DEF: ["tackles", "interceptions", "clearances", "aerialDuelsWon"],
  GK: ["saves", "goalsConceded", "claims", "penaltiesSaved"],
};

const LABELS = {
  minutesPlayed: "Minutes",
  goals: "Goals",
  assists: "Assists",
  shots: "Shots",
  shotsOnTarget: "Shots on Target",
  shotsOffTarget: "Shots off Target",
  shotsBlocked: "Shots Blocked",
  bigChancesMissed: "Big Chances Missed",
  goalsFromHeaders: "Headed Goals",
  passes: "Passes",
  passesCompleted: "Passes Completed",
  keyPasses: "Key Passes",
  crosses: "Crosses",
  crossesCompleted: "Crosses Completed",
  throughBalls: "Through Balls",
  longBalls: "Long Balls",
  dribblesCompleted: "Dribbles",
  tackles: "Tackles Won",
  tacklesAttempted: "Tackles Attempted",
  interceptions: "Interceptions",
  clearances: "Clearances",
  blocks: "Blocks",
  aerialDuelsWon: "Aerials Won",
  aerialDuelsLost: "Aerials Lost",
  saves: "Saves",
  goalsConceded: "Goals Conceded",
  cleanSheets: "Clean Sheets",
  penaltiesSaved: "Penalties Saved",
  claims: "Claims",
  sweeperActions: "Sweeper Actions",
  passesFromBack: "Passes from Back",
  fouls: "Fouls",
  foulsWon: "Fouls Won",
  offsides: "Offsides",
  yellowCards: "Yellow Cards",
  redCards: "Red Cards",
  ownGoals: "Own Goals",
};

const STAT_GROUPS = [
  { title: "Attacking", fields: ["goals", "assists", "shots", "shotsOnTarget", "shotsOffTarget", "shotsBlocked", "bigChancesMissed", "goalsFromHeaders", "dribblesCompleted", "offsides"] },
  { title: "Passing", fields: ["passes", "passesCompleted", "keyPasses", "crosses", "crossesCompleted", "throughBalls", "longBalls"] },
  { title: "Defending", fields: ["tackles", "tacklesAttempted", "interceptions", "clearances", "blocks", "aerialDuelsWon", "aerialDuelsLost"] },
  { title: "Goalkeeping", fields: ["saves", "goalsConceded", "cleanSheets", "penaltiesSaved", "claims", "sweeperActions", "passesFromBack"] },
  { title: "Discipline", fields: ["fouls", "foulsWon", "yellowCards", "redCards", "ownGoals"] },
];

// Fields an admin can correct; the API recalculates rating & accuracy itself.
const EDITABLE_FIELDS = ["minutesPlayed", ...STAT_GROUPS.flatMap((g) => g.fields)];

const num = (v) => (v == null || v === "" || Number.isNaN(Number(v)) ? 0 : Number(v));

function formatDate(d, opts = { day: "numeric", month: "long", year: "numeric" }) {
  return d ? new Date(d).toLocaleDateString("en-ZA", opts) : "—";
}

function resultInfo(m) {
  const type = (m.resultType || "").toUpperCase();
  const score = `${m.teamScore ?? "-"}–${m.opponentScore ?? "-"}`;
  if (type === "WIN") return { letter: "W", label: "Win", score, className: "text-primary", badge: "default" };
  if (type === "LOSS") return { letter: "L", label: "Loss", score, className: "text-destructive", badge: "destructive" };
  return { letter: "D", label: "Draw", score, className: "text-yellow-600", badge: "secondary" };
}

// ── Small animated building blocks ─────────────────────────────────────────
function CountUp({ value, decimals = 0, duration = 1.1 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const controls = animate(0, Number(value) || 0, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => setDisplay(v),
    });
    return () => controls.stop();
  }, [value, duration]);
  return <>{display.toFixed(decimals)}</>;
}

function RatingRing({ rating }) {
  const r = 52;
  const circumference = 2 * Math.PI * r;
  const pct = Math.min(Math.max(num(rating) / 10, 0), 1);
  return (
    <div className="relative w-36 h-36 shrink-0">
      <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
        <circle cx="60" cy="60" r={r} className="fill-none stroke-muted" strokeWidth="10" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          className="fill-none stroke-primary"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - pct) }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold text-primary">
          {rating == null ? "—" : <CountUp value={rating} decimals={1} />}
        </span>
        <span className="text-xs text-muted-foreground">out of 10</span>
      </div>
    </div>
  );
}

function ComparisonBar({ label, value, average, delay }) {
  const max = Math.max(value, average, 1);
  const better = value > average;
  const diff = value - average;
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span>
          <strong>{value}</strong>
          {average > 0 || value > 0 ? (
            <span className={`ml-2 text-xs ${better ? "text-primary" : diff < 0 ? "text-destructive" : "text-muted-foreground"}`}>
              {diff === 0 ? "= avg" : `${diff > 0 ? "+" : ""}${diff.toFixed(1)} vs avg`}
            </span>
          ) : null}
        </span>
      </div>
      <div className="relative h-2.5 rounded-full bg-muted overflow-hidden">
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${(value / max) * 100}%` }}
          transition={{ duration: 0.9, delay, ease: "easeOut" }}
        />
        {average > 0 && (
          <div
            className="absolute inset-y-0 w-0.5 bg-foreground/70"
            style={{ left: `calc(${(average / max) * 100}% - 1px)` }}
            title={`Season average: ${average.toFixed(1)}`}
          />
        )}
      </div>
    </div>
  );
}

const fadeUp = (i = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, delay: i * 0.07, ease: "easeOut" },
});

// ── Page ────────────────────────────────────────────────────────────────────
export default function MatchPerformance() {
  const navigate = useNavigate();
  const { id, matchId } = useParams();
  const { currentUser } = useAuth();
  const toast = useToast();

  const role = currentUser?.role?.toLowerCase() || "recruiter";
  const isAdmin = role === "admin";

  const [player, setPlayer] = useState(null);
  const [matches, setMatches] = useState([]);
  const [videos, setVideos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editMode, setEditMode] = useState(false);
  const [editedStats, setEditedStats] = useState({});
  const [savingStats, setSavingStats] = useState(false);

  // Private notes: each user only ever loads/saves their own note.
  const [note, setNote] = useState("");
  const [savedNote, setSavedNote] = useState("");
  const [noteUpdatedAt, setNoteUpdatedAt] = useState(null);
  const [savingNote, setSavingNote] = useState(false);

  // ── Load player + every match they played (for averages, form & navigation)
  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [profile, matchRes] = await Promise.all([
        playersApi.getProfile(id),
        getMatchesForPlayer(id),
      ]);
      setPlayer(profile);
      setMatches(matchRes?.success ? matchRes.matches || [] : []);
    } catch (err) {
      console.error("Failed to load match performance:", err);
      setError(err.message || "Failed to load match performance.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    setEditMode(false);
    loadData();
  }, [loadData, matchId]);

  // Match videos are optional – a failure here shouldn't break the page.
  useEffect(() => {
    let cancelled = false;
    getMatchVideos(matchId)
      .then((res) => !cancelled && setVideos(res?.data || []))
      .catch(() => !cancelled && setVideos([]));
    return () => {
      cancelled = true;
    };
  }, [matchId]);

  const chronological = useMemo(
    () => [...matches].sort((a, b) => new Date(a.matchDate) - new Date(b.matchDate)),
    [matches]
  );
  const index = chronological.findIndex((m) => String(m.MatchID) === String(matchId));
  const match = index >= 0 ? chronological[index] : null;
  const perf = match?.playerPerformance || null;
  const prevMatch = index > 0 ? chronological[index - 1] : null;
  const nextMatch = index >= 0 && index < chronological.length - 1 ? chronological[index + 1] : null;

  useEffect(() => {
    let cancelled = false;
    setNote("");
    setSavedNote("");
    setNoteUpdatedAt(null);
    getMyMatchNote(matchId, id)
      .then((res) => {
        if (cancelled || !res?.success) return;
        setNote(res.note || "");
        setSavedNote(res.note || "");
        setNoteUpdatedAt(res.updatedAt || null);
      })
      .catch((err) => console.error("Failed to load note:", err));
    return () => {
      cancelled = true;
    };
  }, [matchId, id]);

  const group = positionGroup(perf?.position || player?.primaryPosition);
  const playerName = player ? `${player.firstName || ""} ${player.lastName || ""}`.trim() : "";

  // Averages across the player's *other* matches give each number context.
  const averages = useMemo(() => {
    const others = matches.filter((m) => String(m.MatchID) !== String(matchId));
    const out = {};
    for (const f of [...EDITABLE_FIELDS, "rating"]) {
      out[f] = others.length ? others.reduce((s, m) => s + num(m.playerPerformance?.[f]), 0) / others.length : 0;
    }
    return { values: out, count: others.length };
  }, [matches, matchId]);

  const formData = chronological.map((m) => ({
    id: m.MatchID,
    key: String(m.MatchID), // unique x value – several matches can share a date label
    label: formatDate(m.matchDate, { day: "numeric", month: "short" }),
    opponent: m.opponentName,
    rating: m.playerPerformance?.rating != null ? Number(m.playerPerformance.rating) : null,
  }));
  const current = formData[index];

  const shown = editMode ? editedStats : perf || {};
  const visibleGroups = STAT_GROUPS.map((g) => ({
    ...g,
    fields: g.fields.filter((f) => editMode || (shown[f] != null && (num(shown[f]) !== 0 || g.title !== "Goalkeeping" || group === "GK"))),
  })).filter((g) => g.fields.length && (editMode || g.title !== "Goalkeeping" || group === "GK"));

  // ── Actions ───────────────────────────────────────────────────────────────
  function startEdit() {
    const seed = {};
    EDITABLE_FIELDS.forEach((f) => (seed[f] = perf?.[f] ?? 0));
    setEditedStats(seed);
    setEditMode(true);
  }

  async function saveStats() {
    try {
      setSavingStats(true);
      const payload = {};
      EDITABLE_FIELDS.forEach((f) => (payload[f] = num(editedStats[f])));
      await updatePlayerPerformance(matchId, id, payload);
      toast.success("Match stats updated – rating recalculated.");
      setEditMode(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || "Failed to update stats.");
    } finally {
      setSavingStats(false);
    }
  }

  async function saveNote() {
    try {
      setSavingNote(true);
      await saveMyMatchNote(matchId, id, note.trim());
      setSavedNote(note.trim());
      setNoteUpdatedAt(new Date().toISOString());
      toast.success("Note saved.");
    } catch (err) {
      toast.error(err.message || "Failed to save note.");
    } finally {
      setSavingNote(false);
    }
  }

  async function moderateVideo(video, action) {
    try {
      const token = localStorage.getItem("firsttouch_token");
      const body = action === "reject" ? { reason: "Needs review" } : {};
      await axios.put(`${API_ORIGIN}/api/media/${action}/${video.id}`, body, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setVideos((vs) => vs.map((v) => (v.id === video.id ? { ...v, status: action === "approve" ? "Approved" : "Rejected" } : v)));
      toast.success(action === "approve" ? "Video approved." : "Video rejected.");
    } catch (err) {
      toast.error(err.message || "Failed to update video.");
    }
  }

  function downloadReport() {
    const res = resultInfo(match);
    const rows = [
      ["Player", playerName],
      ["Team", player?.teamName || ""],
      ["Date", formatDate(match.matchDate)],
      ["Opponent", match.opponentName],
      ["Competition", match.competition],
      ["Venue", match.venue],
      ["Result", `${res.label} ${res.score}`],
      ["Position", perf.position || player?.primaryPosition || ""],
      ["Rating", perf.rating ?? ""],
      ["Pass Accuracy (%)", perf.passAccuracy ?? ""],
      ["Shot Accuracy (%)", perf.shotAccuracy ?? ""],
      ...EDITABLE_FIELDS.map((f) => [LABELS[f], perf[f] ?? 0]),
      ["My Notes (private)", savedNote],
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `${playerName.replace(/\s+/g, "_")}_vs_${String(match.opponentName).replace(/\s+/g, "_")}_${String(match.matchDate).slice(0, 10)}.csv`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  // ── States ────────────────────────────────────────────────────────────────
  const layoutRole = ROLE_LAYOUT[role];

  if (loading) {
    return (
      <AppLayout role={layoutRole} title="Match Performance">
        <div className="space-y-5">
          <Skeleton className="h-36" />
          <div className="grid gap-5 lg:grid-cols-3">
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
            <Skeleton className="h-72" />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Skeleton className="h-80" />
            <Skeleton className="h-80" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (error || !match || !perf) {
    return (
      <AppLayout role={layoutRole} title="Match Performance">
        <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
          <AlertCircle className="w-10 h-10 text-muted-foreground" />
          <div>
            <p className="text-lg font-semibold">{error ? "Couldn't load this match" : "Match not found"}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {error || "This player has no recorded performance for this match."}
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(-1)}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            {error && (
              <Button onClick={() => { setLoading(true); loadData(); }}>Try again</Button>
            )}
          </div>
        </div>
      </AppLayout>
    );
  }

  const res = resultInfo(match);
  const video = videos[0] || null;
  const videoStatus = (video?.status || "").toLowerCase();
  const tiles = SUMMARY_TILES[group];
  const keyMetrics = KEY_METRICS[group];
  const ratingDiff = averages.count ? num(perf.rating) - averages.values.rating : null;

  return (
    <AppLayout role={layoutRole} title="Match Performance">
      <div className="space-y-5">
        {/* Back + actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!prevMatch}
              onClick={() => navigate(`/player/${id}/match/${prevMatch.MatchID}`)}
              title={prevMatch ? `vs ${prevMatch.opponentName}` : "No earlier match"}
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Previous</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!nextMatch}
              onClick={() => navigate(`/player/${id}/match/${nextMatch.MatchID}`)}
              title={nextMatch ? `vs ${nextMatch.opponentName}` : "No later match"}
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
            {isAdmin &&
              (editMode ? (
                <>
                  <Button size="sm" onClick={saveStats} disabled={savingStats}>
                    <Save className="w-4 h-4 mr-2" />
                    {savingStats ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setEditMode(false)} disabled={savingStats}>
                    <X className="w-4 h-4" />
                  </Button>
                </>
              ) : (
                <Button variant="outline" size="sm" onClick={startEdit}>
                  <Pencil className="w-4 h-4 mr-2" />
                  Edit Match Data
                </Button>
              ))}
            <Button variant="outline" size="sm" onClick={downloadReport}>
              <Download className="w-4 h-4 mr-2" />
              Download Report
            </Button>
          </div>
        </div>

        {/* Scoreboard hero */}
        <motion.div {...fadeUp(0)}>
          {/* py-0/gap-0 override Card's built-in padding so the gradient panel fills it edge to edge */}
          <Card className="gap-0 py-0 overflow-hidden">
            <div className="relative w-full px-6 py-8 md:px-10 bg-linear-to-br from-primary/15 via-primary/5 to-transparent">
              <div className="grid items-center gap-6 md:grid-cols-[1fr_auto_1fr]">
                <div className="flex items-center justify-center gap-4 md:justify-start">
                  {player?.playerImageURL ? (
                    <img
                      src={`${API_ORIGIN}/${player.playerImageURL.replace(/^\/+/, "")}`}
                      alt={playerName}
                      className="object-cover w-16 h-16 rounded-full ring-2 ring-primary"
                    />
                  ) : (
                    <div className="flex items-center justify-center w-16 h-16 text-xl font-bold rounded-full bg-primary text-primary-foreground">
                      {(player?.firstName?.[0] || "") + (player?.lastName?.[0] || "")}
                    </div>
                  )}
                  <div>
                    <p className="text-xl font-bold">{playerName}</p>
                    <p className="text-sm text-muted-foreground">
                      {perf.position || player?.primaryPosition} · {player?.teamName || "Free Agent"}
                    </p>
                  </div>
                </div>

                <div className="text-center">
                  <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground">
                    {player?.teamName || "Team"} vs {match.opponentName}
                  </p>
                  <div className="flex items-center justify-center gap-3 mt-1">
                    <span className="text-5xl font-black tabular-nums">
                      <CountUp value={match.teamScore} duration={0.8} />
                    </span>
                    <span className="text-3xl text-muted-foreground">–</span>
                    <span className="text-5xl font-black tabular-nums">
                      <CountUp value={match.opponentScore} duration={0.8} />
                    </span>
                  </div>
                  <Badge variant={res.badge} className="mt-2">{res.label}</Badge>
                </div>

                <div className="grid grid-cols-2 text-sm gap-x-5 gap-y-1.5 justify-self-center md:justify-self-end">
                  <span className="flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="w-4 h-4" />{formatDate(match.matchDate)}</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground"><Trophy className="w-4 h-4" />{match.competition || "—"}</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground"><MapPin className="w-4 h-4" />{match.venue || "—"}</span>
                  <span className="flex items-center gap-1.5 text-muted-foreground"><Timer className="w-4 h-4" />{num(perf.minutesPlayed)}' played</span>
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        {isAdmin && editMode && (
          <Badge className="mx-auto block w-fit">Admin edit mode – the rating is recalculated when you save</Badge>
        )}

        {/* Top 3-col grid */}
        <div className="grid gap-5 lg:grid-cols-3">
          {/* Rating + summary */}
          <motion.div {...fadeUp(1)}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Performance Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center gap-5">
                  <RatingRing rating={perf.rating} />
                  <div className="space-y-2 text-sm">
                    <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground">Match Rating</p>
                    {ratingDiff != null && (
                      <p className={ratingDiff >= 0 ? "text-primary font-semibold" : "text-destructive font-semibold"}>
                        {ratingDiff >= 0 ? "▲" : "▼"} {Math.abs(ratingDiff).toFixed(1)} vs season avg
                      </p>
                    )}
                    {perf.passAccuracy != null && <p className="text-muted-foreground">Pass accuracy <strong className="text-foreground">{num(perf.passAccuracy).toFixed(0)}%</strong></p>}
                    {perf.shotAccuracy != null && group !== "GK" && <p className="text-muted-foreground">Shot accuracy <strong className="text-foreground">{num(perf.shotAccuracy).toFixed(0)}%</strong></p>}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {tiles.map((f, i) => (
                    <motion.div key={f} {...fadeUp(i + 2)} className="p-4 border rounded-xl bg-muted/40 border-border">
                      <p className="text-3xl font-bold tabular-nums">
                        <CountUp value={num(shown[f])} />
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">{LABELS[f]}</p>
                    </motion.div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* This match vs season average */}
          <motion.div {...fadeUp(2)}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Key Contributions</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {averages.count
                    ? `This match vs average of ${averages.count} other match${averages.count === 1 ? "" : "es"} (marker)`
                    : "First recorded match – no average yet"}
                </p>
              </CardHeader>
              <CardContent className="space-y-4">
                {keyMetrics.map((f, i) => (
                  <ComparisonBar key={f} label={LABELS[f]} value={num(perf[f])} average={averages.values[f]} delay={0.15 + i * 0.08} />
                ))}
              </CardContent>
            </Card>
          </motion.div>

          {/* Form across matches */}
          <motion.div {...fadeUp(3)}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Form</CardTitle>
                <p className="text-xs text-muted-foreground">Match rating across the season – click a point to open that match</p>
              </CardHeader>
              <CardContent>
                {formData.filter((d) => d.rating != null).length > 1 ? (
                  <ResponsiveContainer width="100%" height={240}>
                    <LineChart
                      data={formData}
                      margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                      onClick={(e) => {
                        // recharts 3 reports the hovered index; older versions the payload
                        const i = e?.activeIndex ?? e?.activeTooltipIndex;
                        const p = e?.activePayload?.[0]?.payload ?? (i != null ? formData[Number(i)] : null);
                        if (p && String(p.id) !== String(matchId)) navigate(`/player/${id}/match/${p.id}`);
                      }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="key"
                        tick={{ fontSize: 11 }}
                        interval="preserveStartEnd"
                        tickFormatter={(k) => formData.find((d) => d.key === k)?.label ?? ""}
                      />
                      <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                      <Tooltip
                        formatter={(v) => [v, "Rating"]}
                        labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.label} · vs ${p[0].payload.opponent}` : "")}
                      />
                      <Line
                        type="monotone"
                        dataKey="rating"
                        stroke="var(--primary)"
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                        activeDot={{ r: 6, cursor: "pointer" }}
                        connectNulls
                        animationDuration={1200}
                      />
                      {current?.rating != null && (
                        <ReferenceDot x={current.key} y={current.rating} r={8} fill="var(--accent)" stroke="var(--background)" strokeWidth={2} />
                      )}
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex items-center justify-center text-sm h-60 text-muted-foreground">
                    Not enough matches yet to show form.
                  </div>
                )}
                <p className="mt-2 text-xs text-center text-muted-foreground">
                  Match {index + 1} of {chronological.length}
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Bottom 2-col */}
        <div className="grid gap-5 lg:grid-cols-2">
          {/* Match Video */}
          <motion.div {...fadeUp(4)}>
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Match Video</CardTitle>
                  {video && (
                    <Badge variant={videoStatus === "approved" ? "default" : videoStatus === "rejected" ? "destructive" : "secondary"}>
                      {videoStatus === "approved" ? "Approved" : videoStatus === "rejected" ? "Rejected" : "Pending approval"}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {video ? (
                  <>
                    <video src={mediaUrl(video.filePath)} controls preload="metadata" className="object-contain w-full h-64 bg-black rounded-xl" />
                    <div>
                      <p className="text-sm font-semibold">{video.title}</p>
                      {video.description && <p className="text-xs text-muted-foreground mt-0.5">{video.description}</p>}
                      {video.uploadedByName && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Uploaded by {video.uploadedByName} · {formatDate(video.uploadedAt)}
                        </p>
                      )}
                    </div>
                    {isAdmin && videoStatus === "pending" && (
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => moderateVideo(video, "approve")}>Approve</Button>
                        <Button size="sm" variant="outline" onClick={() => moderateVideo(video, "reject")}>Reject</Button>
                      </div>
                    )}
                    {videos.length > 1 && (
                      <p className="text-xs text-muted-foreground">+{videos.length - 1} more video{videos.length > 2 ? "s" : ""} for this match</p>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center h-64 gap-2 rounded-xl text-muted-foreground bg-muted/30">
                    <Film className="w-8 h-8" />
                    <p className="text-sm">No match video available yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>

          {/* Detailed Stats */}
          <motion.div {...fadeUp(5)}>
            <Card className="h-full">
              <CardHeader>
                <CardTitle>Detailed Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {editMode && (
                  <div className="flex items-center justify-between gap-3 pb-2 border-b border-border">
                    <Label className="text-sm">{LABELS.minutesPlayed}</Label>
                    <Input
                      type="number"
                      min="0"
                      max="130"
                      value={editedStats.minutesPlayed}
                      onChange={(e) => setEditedStats((s) => ({ ...s, minutesPlayed: e.target.value }))}
                      className="w-24 text-right h-8"
                    />
                  </div>
                )}
                {visibleGroups.map((g) => (
                  <div key={g.title}>
                    <p className="mb-2 text-xs font-semibold tracking-wide uppercase text-muted-foreground">{g.title}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                      {g.fields.map((f) => (
                        <div key={f} className="flex items-center justify-between py-1 text-sm border-b border-border/60">
                          <span className="text-muted-foreground">{LABELS[f]}</span>
                          {editMode ? (
                            <Input
                              type="number"
                              min="0"
                              value={editedStats[f]}
                              onChange={(e) => setEditedStats((s) => ({ ...s, [f]: e.target.value }))}
                              className="w-20 text-right h-7"
                            />
                          ) : (
                            <strong className="tabular-nums">{num(shown[f])}</strong>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Private notes – visible only to the logged-in user */}
        <motion.div {...fadeUp(6)}>
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2">
                  <NotebookPen className="w-5 h-5 text-primary" />
                  My Notes
                </CardTitle>
                <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <Lock className="w-3.5 h-3.5" />
                  Private – only you can see these notes
                </span>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                placeholder={
                  role === "player"
                    ? "What went well, what to work on next time..."
                    : role === "recruiter"
                      ? "Your scouting assessment of this performance..."
                      : "Your assessment of this performance and next steps..."
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={4}
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-muted-foreground">
                  {noteUpdatedAt ? `Last saved ${new Date(noteUpdatedAt).toLocaleString("en-ZA")}` : "Not saved yet"}
                </span>
                <Button onClick={saveNote} disabled={savingNote || note.trim() === savedNote}>
                  {savingNote ? "Saving..." : "Save Note"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </AppLayout>
  );
}
