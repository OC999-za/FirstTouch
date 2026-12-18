import { useState, useRef, useEffect, Fragment } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Search, Plus, X, CheckCircle2, Pencil,
  Upload, Play, Film, Trash2, Clock, XCircle,
} from "lucide-react";
import {
  Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow,
} from "@/components/ui/table";
import { useAuth } from "@/context/useAuth";
import { getCoachMatches, createMatch, uploadMatchVideo, getMatchVideos, updatePlayerPerformance } from "@/services/matchService";
import { deleteMedia } from "@/services/PlayerService";
import { trainingApi } from "@/lib/api/trainingApi.js";
import axios from "axios";
const COMPETITIONS = ["Gauteng Development League", "SAB League", "Friendly", "Cup", "School League"];
const VENUES = ["Home", "Away", "Neutral"];

function resultFromGoals(ours, theirs) {
  if (ours > theirs) return "Won";
  if (ours < theirs) return "Lost";
  return "Draw";
}

function resultVariant(result) {
  if (result === "Won") return "default";
  if (result === "Draw") return "secondary";
  return "destructive";
}

function TopPerformers({ players }) {
  const sorted = [...players].sort((a, b) => b.rating - a.rating).slice(0, 3);
  return (
    <div className="space-y-3">
      {sorted.map((p, i) => (
        <div key={i} className="flex items-center justify-between pb-3 border-b border-border last:border-0 last:pb-0">
          <div>
            <p className="text-sm font-medium">
              {p.name}
              <span className="ml-2 inline-block border border-border px-1.5 py-0.5 text-xs text-muted-foreground">
                {p.position}
              </span>
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {p.goals > 0 ? `${p.goals} goal${p.goals > 1 ? "s" : ""}` : ""}
              {p.goals > 0 && p.assists > 0 ? ", " : ""}
              {p.assists > 0 ? `${p.assists} assist${p.assists > 1 ? "s" : ""}` : ""}
              {p.goals === 0 && p.assists === 0 ? `${p.minutes} mins played` : ""}
            </p>
          </div>
          <span className="text-2xl font-bold text-primary">{p.rating.toFixed(1)}</span>
        </div>
      ))}
    </div>
  );
}

const STATUS_VARIANT = { pending_approval: "secondary", approved: "default", rejected: "destructive" };
const STATUS_LABEL = { pending_approval: "Pending approval", approved: "Approved", rejected: "Rejected" };

const STAT_GROUPS = [
  {
    key: "passing", label: "Passing",
    fields: [
      { key: "passes", label: "Passes" },
      { key: "passesCompleted", label: "Passes Completed" },
      { key: "passAccuracy", label: "Pass Accuracy (%)", decimal: true },
      { key: "keyPasses", label: "Key Passes" },
      { key: "crosses", label: "Crosses" },
      { key: "crossesCompleted", label: "Crosses Completed" },
      { key: "throughBalls", label: "Through Balls" },
      { key: "longBalls", label: "Long Balls" },
    ],
  },
  {
    key: "shooting", label: "Shooting",
    fields: [
      { key: "shots", label: "Shots" },
      { key: "shotsOnTarget", label: "Shots On Target" },
      { key: "shotAccuracy", label: "Shot Accuracy (%)", decimal: true },
      { key: "shotsBlocked", label: "Shots Blocked" },
      { key: "shotsOffTarget", label: "Shots Off Target" },
      { key: "bigChancesMissed", label: "Big Chances Missed" },
      { key: "goalsFromHeaders", label: "Goals From Headers" },
      { key: "dribblesCompleted", label: "Dribbles Completed" },
    ],
  },
  {
    key: "defensive", label: "Defensive",
    fields: [
      { key: "tackles", label: "Tackles" },
      { key: "tacklesAttempted", label: "Tackles Attempted" },
      { key: "interceptions", label: "Interceptions" },
      { key: "clearances", label: "Clearances" },
      { key: "blocks", label: "Blocks" },
      { key: "aerialDuelsWon", label: "Aerial Duels Won" },
      { key: "aerialDuelsLost", label: "Aerial Duels Lost" },
    ],
  },
  {
    key: "goalkeeper", label: "Goalkeeper", gkOnly: true,
    fields: [
      { key: "saves", label: "Saves" },
      { key: "goalsConceded", label: "Goals Conceded" },
      { key: "cleanSheets", label: "Clean Sheets" },
      { key: "penaltiesSaved", label: "Penalties Saved" },
      { key: "claims", label: "Claims" },
      { key: "sweeperActions", label: "Sweeper Actions" },
      { key: "passesFromBack", label: "Passes From Back" },
    ],
  },
  {
    key: "discipline", label: "Discipline",
    fields: [
      { key: "fouls", label: "Fouls" },
      { key: "foulsWon", label: "Fouls Won" },
      { key: "offsides", label: "Offsides" },
      { key: "yellowCards", label: "Yellow Cards" },
      { key: "redCards", label: "Red Cards" },
      { key: "ownGoals", label: "Own Goals" },
    ],
  },
];

const ALL_STAT_FIELD_KEYS = STAT_GROUPS.flatMap((g) => g.fields.map((f) => f.key));

function AdminApprovalActions({ onApprove, onReject }) {
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [rejectNote, setRejectNote] = useState("");

  return (
    <div className="pt-2 space-y-2 border-t border-border">
      {!showRejectForm ? (
        <div className="flex gap-2">
          <Button size="sm" onClick={onApprove}>
            <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Approve
          </Button>
          <Button size="sm" variant="outline" onClick={() => setShowRejectForm(true)}>
            <XCircle className="w-3.5 h-3.5 mr-1.5" /> Reject
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea rows={2} placeholder="Reason for rejection (will be sent to coach)..." value={rejectNote} onChange={(e) => setRejectNote(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" variant="destructive" onClick={() => { onReject(rejectNote); setShowRejectForm(false); }}>
              Confirm rejection
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowRejectForm(false)}>Cancel</Button>
          </div>
        </div>
      )}
    </div>
  );
}

function VideoUploadPanel({ matchId, videos, isAdmin, onAdd, onEdit, onDelete, onApprove, onReject }) {
  const fileRef = useRef();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [form, setForm] = useState({ title: "", description: "" });
  const [formErrors, setFormErrors] = useState({});

  const matchVideos = videos;

  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 10000);
  };
  const showError = (msg) => {
    setErrorMessage(msg);
    setTimeout(() => setErrorMessage(""), 10000);
  };

  function handleFile(f) {
    setFileError("");
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      setFileError("Please select a video file.");
      return;
    }
    if (f.size > 500 * 1024 * 1024) {
      setFileError("File must be under 500MB.");
      return;
    }
    setFile(f);
  }

  function validate() {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required.";
    if (!editingId && !file) e.file = "Please select a video file.";
    return e;
  }

  async function handleSubmit() {
    const e = validate();
    if (Object.keys(e).length > 0) { setFormErrors(e); return; }

    if (editingId) {
      onEdit(editingId, { title: form.title, description: form.description });
    } else {
      try {
        await onAdd({
          file: file,
          matchId: matchId,
          title: form.title,
          description: form.description,
        });
        showSuccess("Match video uploaded successfully!");
      } catch (error) {
        console.error("Upload failed:", error);
        showError("Failed to upload match video.");
      }
    }

    setForm({ title: "", description: "" });
    setFile(null);
    setFormErrors({});
    setShowForm(false);
    setEditingId(null);
  }

  async function handleDelete(videoId) {
    if (!confirmDeleteId) {
      setConfirmDeleteId(videoId);
      return;
    }
    try {
      await onDelete(videoId);
      showSuccess("Match video deleted successfully.");
    } catch (error) {
      console.error("Delete failed:", error);
      showError("Delete failed.");
    } finally {
      setConfirmDeleteId(null);
    }
  }

  function cancelDelete() {
    setConfirmDeleteId(null);
  }

  function startEdit(video) {
    setEditingId(video.id);
    setForm({ title: video.title, description: video.description || "" });
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setFile(null);
    setForm({ title: "", description: "" });
    setFormErrors({});
    setFileError("");
  }

  const API_URL = "http://localhost:5000";

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Match Video</p>
        {!showForm && !isAdmin && (
          <Button size="sm" variant="outline" onClick={() => setShowForm(true)}>
            <Upload className="w-3.5 h-3.5 mr-1.5" /> Upload video
          </Button>
        )}
      </div>
      {errorMsg && (
        <div className="flex items-center gap-2 px-4 py-3 text-sm border border-red-200 bg-red-50 text-red-700 rounded-md">
          <XCircle className="w-4 h-4 shrink-0" /> {errorMsg}
        </div>
      )}
      {successMessage && (
        <div className="p-3 mb-4 text-sm border border-green-200 bg-green-50 text-green-700 rounded-md">
          <CheckCircle2 className="w-4 h-4 inline mr-2" /> {successMessage}
        </div>
      )}
      {errorMessage && (
        <div className="p-3 mb-4 text-sm border border-red-200 bg-red-50 text-red-700 rounded-md">
          <XCircle className="w-4 h-4 inline mr-2" /> {errorMessage}
        </div>
      )}

      {showForm && !isAdmin && (
        <div className="p-4 space-y-4 border border-border bg-muted/20">
          <p className="text-sm font-medium">{editingId ? "Edit video details" : "Upload match video"}</p>
          {!editingId && (
            <div className="space-y-1.5">
              <Label>Video file <span className="text-destructive">*</span></Label>
              <div
                onClick={() => fileRef.current?.click()}
                className={`flex flex-col items-center justify-center gap-2 border-2 border-dashed px-6 py-6 cursor-pointer transition-colors ${
                  file ? "border-primary/40 bg-primary/5" : "border-border hover:border-primary/40"
                }`}
              >
                <Film className="w-5 h-5 text-muted-foreground" />
                {file ? (
                  <p className="text-sm font-medium text-primary">{file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Click to select a video file (max 500MB)</p>
                )}
                <input ref={fileRef} type="file" accept="video/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
              </div>
              {fileError && <p className="text-sm text-destructive">{fileError}</p>}
              {formErrors.file && <p className="text-sm text-destructive">{formErrors.file}</p>}
            </div>
          )}
          <div className="space-y-1.5">
            <Label>Video Title <span className="text-destructive">*</span></Label>
            <Input
              placeholder="e.g. Full Match vs City Academy"
              value={form.title}
              onChange={(e) => { setForm((p) => ({ ...p, title: e.target.value })); setFormErrors((p) => ({ ...p, title: undefined })); }}
            />
            {formErrors.title && <p className="text-sm text-destructive">{formErrors.title}</p>}
          </div>
          <div className="space-y-1.5">
            <Label>Description <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Textarea rows={2} placeholder="Brief description..." value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={cancelForm}>Cancel</Button>
            <Button size="sm" onClick={handleSubmit}>{editingId ? "Save changes" : "Upload video"}</Button>
          </div>
        </div>
      )}

      {matchVideos.length === 0 && !showForm && (
        <p className="py-2 text-sm text-muted-foreground">No video uploaded yet. Click "Upload video" to add match footage.</p>
      )}

      {matchVideos.map((video) => (
        <div key={video.id} className="p-4 space-y-3 border border-border">
          <div className="flex items-start gap-3">
            {video.filePath ? (
              <video src={`${API_URL}/uploads/${video.filePath}`} controls className="object-cover h-16 bg-black w-28 shrink-0" />
            ) : video.localUrl ? (
              <video src={video.localUrl} controls className="object-cover h-16 bg-black w-28 shrink-0" />
            ) : (
              <div className="flex items-center justify-center h-16 w-28 bg-muted shrink-0">
                <Play className="w-5 h-5 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-medium">{video.title}</p>
              </div>
              {video.description && <p className="text-xs text-muted-foreground mt-0.5">{video.description}</p>}
              {confirmDeleteId === video.id && (
                <div className="flex items-center gap-3 p-3 mt-2 border border-yellow-200 bg-yellow-50 rounded">
                  <span className="text-sm text-yellow-800">Are you sure you want to delete this video?</span>
                  <Button size="sm" variant="destructive" onClick={() => handleDelete(video.id)}>Yes, delete</Button>
                  <Button size="sm" variant="outline" onClick={cancelDelete}>Cancel</Button>
                </div>
              )}
              <p className="mt-1 text-xs text-muted-foreground">Uploaded {video.uploadedAt ? new Date(video.uploadedAt).toLocaleDateString() : 'Date pending'}</p>
            </div>
          </div>
          {video.status === "rejected" && video.adminNote && (
            <div className="px-3 py-2 text-xs border text-destructive border-destructive/20 bg-destructive/5">
              Rejected: {video.adminNote}
            </div>
          )}
          {!isAdmin && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => startEdit(video)}>
                <Pencil className="w-3 h-3 mr-1" /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleDelete(video.id)}>
                <Trash2 className="w-3 h-3 mr-1" /> Remove
              </Button>
            </div>
          )}
          {isAdmin && video.status === "pending_approval" && (
            <AdminApprovalActions
              onApprove={() => onApprove(video.id)}
              onReject={(note) => onReject(video.id, note)}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export default function MatchResults() {
  const { currentUser } = useAuth();
  const role = currentUser?.role?.toLowerCase() || "coach";
  const isAdmin = role === "admin";

  // ─── API state ──────────────────────────
  const [matches, setMatches] = useState([]);        // current page
  const [totalMatches, setTotalMatches] = useState(0);
  const [loading, setLoading] = useState(false);
  const [videosByMatch, setVideosByMatch] = useState({});
  const [loadingVideos, setLoadingVideos] = useState({});
  const [squad, setSquad] = useState([]);

  // ─── Pagination state ────────────────────
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(5);

  // ─── UI state ────────────────────────────
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [editingPlayer, setEditingPlayer] = useState(null);
  const [success, setSuccess] = useState("");
  const [matchSaveError, setMatchSaveError] = useState("");
  const [matchSaveSuccess, setMatchSaveSuccess] = useState("");

  const INITIAL_FORM = { date: "", opponent: "", ourGoals: "", theirGoals: "", competition: "", venue: "Home", notes: "" };
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [perfRows, setPerfRows] = useState([]);
  const [editRow, setEditRow] = useState(null);
  const [statsTab, setStatsTab] = useState("basic");

  const [newMatchVideo, setNewMatchVideo] = useState({ title: "", description: "" });
  const [newMatchVideoFile, setNewMatchVideoFile] = useState(null);
  const [newMatchVideoError, setNewMatchVideoError] = useState("");
  const newVideoFileRef = useRef();

  // ─── Fetch roster ────────────────────────
  useEffect(() => {
    const fetchRoster = async () => {
      try {
        const res = await trainingApi.getRoster();
        if (res?.success) {
          setSquad(res.data);
        } else {
          console.error("Failed to fetch roster:", res?.message);
        }
      } catch (err) {
        console.error("Error fetching roster:", err);
      }
    };
    if (!isAdmin) fetchRoster();
  }, [isAdmin]);

  useEffect(() => {
    if (squad.length > 0) {
      setPerfRows(
        squad.map((p) => ({
          playerId: p.id,
          name: p.name,
          position: p.position,
          minutes: "90",
          goals: "0",
          assists: "0",
        }))
      );
    }
  }, [squad]);

  // ─── Fetch matches with pagination ──────
 const fetchMatches = async () => {
  try {
    setLoading(true);
    const response = await getCoachMatches(pageSize, page * pageSize);
    if (response?.success) {
      const playerNameMap = {};
      squad.forEach(p => { playerNameMap[p.id] = p.name; });

      const matchesWithId = (response.matches || []).map(m => ({
        id: m.MatchID || m.matchId || m.id,
        date: m.matchDate || m.date,
        opponent: m.opponentName || m.opponent,
        homeTeam: m.homeTeam || "N/A",
        coachName: m.coachName || "N/A",
        ourGoals: m.teamScore || m.ourGoals,
        theirGoals: m.opponentScore || m.theirGoals,
        status: m.status || "pending_approval",
        notes: m.notes || "",
        venue: m.venue || "",
        competition: m.competition || "",
        players: (m.players || []).map(p => {
          const fullName = `${p.firstName || ''} ${p.lastName || ''}`.trim();
          const name = fullName || playerNameMap[p.PlayerID] || `Player ${p.PlayerID}`;
          return {
            id: p.PlayerID,
            name: name,
            position: p.position || p.primaryPosition || "",
            minutes: p.minutesPlayed || 0,
            goals: p.goals || 0,
            assists: p.assists || 0,
            rating: p.rating || 0,
            coachComment: p.coachComment || "",
            // Passing
            passes: p.passes || 0,
            passesCompleted: p.passesCompleted || 0,
            passAccuracy: p.passAccuracy || 0,
            keyPasses: p.keyPasses || 0,
            crosses: p.crosses || 0,
            crossesCompleted: p.crossesCompleted || 0,
            throughBalls: p.throughBalls || 0,
            longBalls: p.longBalls || 0,
            // Shooting
            shots: p.shots || 0,
            shotsOnTarget: p.shotsOnTarget || 0,
            shotAccuracy: p.shotAccuracy || 0,
            shotsBlocked: p.shotsBlocked || 0,
            shotsOffTarget: p.shotsOffTarget || 0,
            bigChancesMissed: p.bigChancesMissed || 0,
            goalsFromHeaders: p.goalsFromHeaders || 0,
            dribblesCompleted: p.dribblesCompleted || 0,
            // Defensive
            tackles: p.tackles || 0,
            tacklesAttempted: p.tacklesAttempted || 0,
            interceptions: p.interceptions || 0,
            clearances: p.clearances || 0,
            blocks: p.blocks || 0,
            aerialDuelsWon: p.aerialDuelsWon || 0,
            aerialDuelsLost: p.aerialDuelsLost || 0,
            // Goalkeeper
            saves: p.saves || 0,
            goalsConceded: p.goalsConceded || 0,
            cleanSheets: p.cleanSheets || 0,
            penaltiesSaved: p.penaltiesSaved || 0,
            claims: p.claims || 0,
            sweeperActions: p.sweeperActions || 0,
            passesFromBack: p.passesFromBack || 0,
            // Discipline
            fouls: p.fouls || 0,
            foulsWon: p.foulsWon || 0,
            offsides: p.offsides || 0,
            yellowCards: p.yellowCards || 0,
            redCards: p.redCards || 0,
            ownGoals: p.ownGoals || 0,
          };
        })
      }));
      setMatches(matchesWithId);
      setTotalMatches(response.total || 0);
    }
  } catch (error) {
    console.error("Failed to fetch matches:", error);
    setMatchSaveError("Could not load matches.");
    setTimeout(() => setMatchSaveError(""), 4000);
  } finally {
    setLoading(false);
  }
};

  // ─── Fetch when page, pageSize, or isAdmin changes ──
  useEffect(() => {
    fetchMatches();
  }, [page, pageSize, isAdmin]);

  // ─── Load videos on expand ──────────────
  useEffect(() => {
    if (expandedId) {
      loadMatchVideos(expandedId);
    }
  }, [expandedId]);

  const loadMatchVideos = async (matchId) => {
    setLoadingVideos(prev => ({ ...prev, [matchId]: true }));
    try {
      const response = await getMatchVideos(matchId);
      console.log("Match videos response:", response);
      setVideosByMatch(prev => ({ ...prev, [matchId]: response.data || [] }));
    } catch (error) {
      console.error("Failed to load match videos:", error);
    } finally {
      setLoadingVideos(prev => ({ ...prev, [matchId]: false }));
    }
  };

  // ─── Handlers ────────────────────────────
  function handleFormChange(e) {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    if (formErrors[id]) setFormErrors((prev) => ({ ...prev, [id]: undefined }));
  }

  function handlePerfChange(index, field, value) {
    setPerfRows((prev) => prev.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  }

  function validateForm() {
    const e = {};
    if (!form.date) e.date = "Date is required.";
    if (!form.opponent.trim()) e.opponent = "Opponent is required.";
    if (form.ourGoals === "" || isNaN(form.ourGoals)) e.ourGoals = "Required.";
    if (form.theirGoals === "" || isNaN(form.theirGoals)) e.theirGoals = "Required.";
    if (!form.competition) e.competition = "Competition is required.";
    return e;
  }

  async function handleSave(e) {
    e.preventDefault();

    if (squad.length === 0) {
     setMatchSaveError("Roster not loaded yet. Please wait and try again.");
      setTimeout(() => setMatchSaveError(""), 4000);
      return;
    }

    const errors = validateForm();
    if (Object.keys(errors).length > 0) { setFormErrors(errors); return; }

    const matchData = {
      opponent: form.opponent,
      date: form.date,
      venue: form.venue,
      competition: form.competition,
      opponentScore: Number(form.theirGoals),
      teamScore: Number(form.ourGoals),
      notes: form.notes,
    };

    const performances = perfRows.map((r) => ({
      playerId: r.playerId,
      minutes: Number(r.minutes) || 0,
      goals: Number(r.goals) || 0,
      assists: Number(r.assists) || 0,
      coachComment: r.coachComment || '',
      passes: Number(r.passes) || 0,
      passesCompleted: Number(r.passesCompleted) || 0,
      passAccuracy: Number(r.passAccuracy) || 0,
      shotAccuracy: Number(r.shotAccuracy) || 0,
      keyPasses: Number(r.keyPasses) || 0,
      crosses: Number(r.crosses) || 0,
      crossesCompleted: Number(r.crossesCompleted) || 0,
      throughBalls: Number(r.throughBalls) || 0,
      longBalls: Number(r.longBalls) || 0,
      shots: Number(r.shots) || 0,
      shotsOnTarget: Number(r.shotsOnTarget) || 0,
      shotsBlocked: Number(r.shotsBlocked) || 0,
      shotsOffTarget: Number(r.shotsOffTarget) || 0,
      bigChancesMissed: Number(r.bigChancesMissed) || 0,
      goalsFromHeaders: Number(r.goalsFromHeaders) || 0,
      dribblesCompleted: Number(r.dribblesCompleted) || 0,
      tackles: Number(r.tackles) || 0,
      tacklesAttempted: Number(r.tacklesAttempted) || 0,
      interceptions: Number(r.interceptions) || 0,
      clearances: Number(r.clearances) || 0,
      blocks: Number(r.blocks) || 0,
      aerialDuelsWon: Number(r.aerialDuelsWon) || 0,
      aerialDuelsLost: Number(r.aerialDuelsLost) || 0,
      saves: Number(r.saves) || 0,
      goalsConceded: Number(r.goalsConceded) || 0,
      cleanSheets: Number(r.cleanSheets) || 0,
      penaltiesSaved: Number(r.penaltiesSaved) || 0,
      claims: Number(r.claims) || 0,
      sweeperActions: Number(r.sweeperActions) || 0,
      passesFromBack: Number(r.passesFromBack) || 0,
      fouls: Number(r.fouls) || 0,
      foulsWon: Number(r.foulsWon) || 0,
      offsides: Number(r.offsides) || 0,
      yellowCards: Number(r.yellowCards) || 0,
      redCards: Number(r.redCards) || 0,
      ownGoals: Number(r.ownGoals) || 0,
    }));

    try {
      const result = await createMatch(matchData, performances);
      const newMatchId = result.matchId;

      if (newMatchVideoFile && newMatchVideo.title.trim()) {
        const formData = new FormData();
        formData.append("media", newMatchVideoFile);
        formData.append("matchId", newMatchId);
        formData.append("title", newMatchVideo.title);
        formData.append("description", newMatchVideo.description);
        await uploadMatchVideo(formData);
      }

      // Refetch the current page (the new match might be on page 0, but we stay on current page)
      await fetchMatches();

      setForm(INITIAL_FORM);
      setPerfRows(squad.map((p) => ({ ...p, minutes: "90", goals: "0", assists: "0" })));
      setNewMatchVideo({ title: "", description: "" });
      setNewMatchVideoFile(null);
      setShowForm(false);
      setMatchSaveSuccess("Match recorded — pending admin approval.");
      setTimeout(() => setMatchSaveSuccess(""), 3000);
    } catch (error) {
      console.error("Failed to save match:", error);
      setMatchSaveError("Failed to save match. Check console.");
      setTimeout(() => setMatchSaveError(""), 4000);
    }
  }

  function handleEditPlayer(matchId, playerIndex) {
    const match = matches.find((m) => m.id === matchId);
    if (!match) return;
    const player = match.players?.[playerIndex];
    if (!player) return;
    setEditRow({ matchId, playerIndex, playerId: player.id, ...player });
    setEditingPlayer({ matchId, playerIndex });
    setStatsTab("basic");
  }

  async function handleSaveEditPlayer() {
    if (!editRow) return;

    const { matchId, playerId, ...stats } = editRow;

    const updatedStats = {};
    ALL_STAT_FIELD_KEYS.forEach((key) => {
      const raw = editRow[key];
      updatedStats[key] = raw === "" || raw == null ? 0 : Number(raw);
    });
    updatedStats.minutesPlayed = Number(editRow.minutes) || 0;
    updatedStats.goals = Number(editRow.goals) || 0;
    updatedStats.assists = Number(editRow.assists) || 0;
    updatedStats.coachComment = editRow.coachComment || "";

    try {
      await updatePlayerPerformance(matchId, playerId, updatedStats);
      await fetchMatches(); // refresh current page

      setEditingPlayer(null);
      setEditRow(null);
      setSuccess("Player performance updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (error) {
      console.error("Failed to update performance:", error);
      setMatchSaveError("Failed to update player performance.");
      setTimeout(() => setMatchSaveError(""), 4000);
    }
  }

  // ─── Filter (client‑side on current page) ──
  const filtered = matches.filter(
    (m) =>
      m.opponent?.toLowerCase().includes(search.toLowerCase()) ||
      m.competition?.toLowerCase().includes(search.toLowerCase()) ||
      resultFromGoals(m.ourGoals || 0, m.theirGoals || 0).toLowerCase().includes(search.toLowerCase())
  );

  // Reset page when search changes
  useEffect(() => {
    setPage(0);
  }, [search]);

  return (
    <AppLayout role={isAdmin ? "admin" : "coach"} title={isAdmin ? "Match Approvals" : "Match Results"}>
      <div className="space-y-6">
        <section className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <Search className="absolute w-4 h-4 -translate-y-1/2 left-3 top-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Search matches..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            {!isAdmin && (
              <Button onClick={() => setShowForm((v) => !v)}>
                {showForm ? <X className="w-4 h-4 mr-2" /> : <Plus className="w-4 h-4 mr-2" />}
                {showForm ? "Cancel" : "Record Match"}
              </Button>
            )}
          </div>
        </section>

        {matchSaveSuccess && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {matchSaveSuccess}
          </div>
        )}
        {matchSaveError && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-destructive/30 bg-destructive/5 text-destructive">
            <XCircle className="w-4 h-4 shrink-0" /> {matchSaveError}
          </div>
        )}
        {success && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
          </div>
        )}

        {loading && <p className="text-center text-muted-foreground">Loading matches...</p>}

        {/* ─── Record Match Form ────────────────── */}
        {showForm && !isAdmin && (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid gap-5 lg:grid-cols-2">
              <Card>
                <CardHeader><CardTitle>Match Details</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="date">Match Date <span className="text-destructive">*</span></Label>
                    <Input id="date" type="date" value={form.date} onChange={handleFormChange} />
                    {formErrors.date && <p className="text-sm text-destructive">{formErrors.date}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="opponent">Opponent <span className="text-destructive">*</span></Label>
                    <Input id="opponent" placeholder="e.g. Riverside FC" value={form.opponent} onChange={handleFormChange} />
                    {formErrors.opponent && <p className="text-sm text-destructive">{formErrors.opponent}</p>}
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="ourGoals">Our Goals <span className="text-destructive">*</span></Label>
                      <Input id="ourGoals" type="number" min="0" placeholder="0" value={form.ourGoals} onChange={handleFormChange} />
                      {formErrors.ourGoals && <p className="text-sm text-destructive">{formErrors.ourGoals}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="theirGoals">Their Goals <span className="text-destructive">*</span></Label>
                      <Input id="theirGoals" type="number" min="0" placeholder="0" value={form.theirGoals} onChange={handleFormChange} />
                      {formErrors.theirGoals && <p className="text-sm text-destructive">{formErrors.theirGoals}</p>}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="competition">Competition <span className="text-destructive">*</span></Label>
                      <select id="competition" value={form.competition} onChange={handleFormChange}
                        className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">
                        <option value="">Select...</option>
                        {COMPETITIONS.map((c) => <option key={c}>{c}</option>)}
                      </select>
                      {formErrors.competition && <p className="text-sm text-destructive">{formErrors.competition}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="venue">Venue</Label>
                      <select id="venue" value={form.venue} onChange={handleFormChange}
                        className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50">
                        {VENUES.map((v) => <option key={v}>{v}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="notes">Match Notes</Label>
                    <Textarea id="notes" rows={3} placeholder="Match summary, tactics used, key moments..." value={form.notes} onChange={handleFormChange} />
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader><CardTitle>Result Preview</CardTitle></CardHeader>
                <CardContent>
                  {form.opponent && form.ourGoals !== "" && form.theirGoals !== "" ? (
                    <div className="flex flex-col items-center justify-center gap-4 py-8">
                      <p className="text-sm text-muted-foreground">First Touch Academy vs {form.opponent}</p>
                      <p className="text-6xl font-bold tracking-tight">{form.ourGoals} – {form.theirGoals}</p>
                      <Badge variant={resultVariant(resultFromGoals(Number(form.ourGoals), Number(form.theirGoals)))} className="px-4 py-1 text-base">
                        {resultFromGoals(Number(form.ourGoals), Number(form.theirGoals))}
                      </Badge>
                      {form.competition && <p className="text-sm text-muted-foreground">{form.competition} · {form.venue}</p>}
                    </div>
                  ) : (
                    <div className="flex items-center justify-center py-16 text-sm text-muted-foreground">
                      Fill in match details to preview the result.
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Player Performance Data</CardTitle>
                <p className="text-sm text-muted-foreground">
                  Log individual stats for this match. Match rating is calculated automatically from these
                  stats once saved — it's no longer entered manually.
                </p>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Player</TableHead>
                      <TableHead>Pos</TableHead>
                      <TableHead>Minutes</TableHead>
                      <TableHead>Goals</TableHead>
                      <TableHead>Assists</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {perfRows.map((row, i) => (
                      <TableRow key={row.name}>
                        <TableCell className="font-medium">{row.name}</TableCell>
                        <TableCell><span className="border border-border px-1.5 py-0.5 text-xs">{row.position}</span></TableCell>
                        <TableCell><Input type="number" min="0" max="120" className="w-20 h-8 text-sm" value={row.minutes} onChange={(e) => handlePerfChange(i, "minutes", e.target.value)} /></TableCell>
                        <TableCell><Input type="number" min="0" className="w-16 h-8 text-sm" value={row.goals} onChange={(e) => handlePerfChange(i, "goals", e.target.value)} /></TableCell>
                        <TableCell><Input type="number" min="0" className="w-16 h-8 text-sm" value={row.assists} onChange={(e) => handlePerfChange(i, "assists", e.target.value)} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Match Video</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">Optional: you can also upload this later from the match record.</p>
                  </div>
                  {!newMatchVideoFile && (
                    <Button type="button" variant="outline" size="sm" onClick={() => newVideoFileRef.current?.click()}>
                      <Upload className="w-3.5 h-3.5 mr-1.5" /> Select video
                    </Button>
                  )}
                  <input ref={newVideoFileRef} type="file" accept="video/*" className="hidden"
                    onChange={(e) => {
                      const f = e.target.files[0];
                      if (!f) return;
                      if (!f.type.startsWith("video/")) { setNewMatchVideoError("Please select a video file."); return; }
                      if (f.size > 500 * 1024 * 1024) { setNewMatchVideoError("File must be under 500MB."); return; }
                      setNewMatchVideoError("");
                      setNewMatchVideoFile(f);
                    }}
                  />
                </div>
              </CardHeader>
              <CardContent>
                {!newMatchVideoFile ? (
                  <div onClick={() => newVideoFileRef.current?.click()} className="flex flex-col items-center justify-center gap-2 px-6 py-8 transition-colors border-2 border-dashed cursor-pointer border-border hover:border-primary/40">
                    <Film className="w-6 h-6 text-muted-foreground" />
                    <p className="text-sm text-muted-foreground">Click to select match video (optional)</p>
                    <p className="text-xs text-muted-foreground">MP4, MOV, AVI · max 500MB</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex items-center gap-3 px-4 py-3 border border-primary/30 bg-primary/5">
                      <Film className="w-4 h-4 text-primary shrink-0" />
                      <span className="flex-1 text-sm truncate text-primary">{newMatchVideoFile.name} ({(newMatchVideoFile.size / (1024 * 1024)).toFixed(1)} MB)</span>
                      <button type="button" onClick={() => { setNewMatchVideoFile(null); setNewMatchVideo({ title: "", description: "" }); }}>
                        <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Video Title <span className="text-destructive">*</span></Label>
                      <Input placeholder="e.g. Full Match Highlights" value={newMatchVideo.title} onChange={(e) => setNewMatchVideo((p) => ({ ...p, title: e.target.value }))} />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description <span className="text-xs text-muted-foreground">(optional)</span></Label>
                      <Textarea rows={2} placeholder="Brief description..." value={newMatchVideo.description} onChange={(e) => setNewMatchVideo((p) => ({ ...p, description: e.target.value }))} />
                    </div>
                  </div>
                )}
                {newMatchVideoError && <p className="mt-2 text-sm text-destructive">{newMatchVideoError}</p>}
              </CardContent>
            </Card>

            <div className="flex justify-end gap-3">
              <Button variant="outline" type="button" onClick={() => { setShowForm(false); setForm(INITIAL_FORM); setFormErrors({}); setNewMatchVideoFile(null); }}>Cancel</Button>
              <Button type="submit">Save Match Result</Button>
            </div>
          </form>
        )}

        {/* ─── Match History ────────────────── */}
        <section className="space-y-4">
          <h3 className="text-lg font-semibold">Match History</h3>
          {filtered.length === 0 && !loading && <p className="py-8 text-center text-muted-foreground">No matches match your search.</p>}

          {filtered.map((match) => {
            const result = resultFromGoals(match.ourGoals || 0, match.theirGoals || 0);
            const isExpanded = expandedId === match.id;

            return (
              <Card key={match.id}>
                <CardHeader>
                  <div className="flex items-start justify-between gap-4 cursor-pointer" onClick={() => setExpandedId(isExpanded ? null : match.id)}>
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-3">
                        <CardTitle>vs {match.opponent}</CardTitle>
                        <Badge variant={resultVariant(result)}>{result}</Badge>
                        <Badge variant={STATUS_VARIANT[match.status]}>
                          {match.status === "pending_approval" && <Clock className="w-3 h-3 mr-1" />}
                          {match.status === "approved" && <CheckCircle2 className="w-3 h-3 mr-1" />}
                          {STATUS_LABEL[match.status]}
                        </Badge>
                        {match.competition && <span className="text-xs text-muted-foreground border border-border px-2 py-0.5">{match.competition}</span>}
                        {match.venue && <span className="text-xs text-muted-foreground">{match.venue}</span>}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {new Date(match.date).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })}
                      </p>
                       {/* ── NEW: Home Team & Coach ── */}
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Home Team: <span className="font-medium">{match.homeTeam}</span> | Coach: <span className="font-medium">{match.coachName}</span>
                        </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <p className="text-3xl font-bold tracking-tight">{match.ourGoals || 0} – {match.theirGoals || 0}</p>
                      <span className="text-sm text-muted-foreground">{isExpanded ? "▲" : "▼"}</span>
                    </div>
                  </div>
                </CardHeader>

                {isExpanded && (
                  <CardContent className="pt-5 space-y-5 border-t border-border">
                    {match.status === "rejected" && match.adminNote && (
                      <div className="px-3 py-2 text-xs border text-destructive border-destructive/20 bg-destructive/5">
                        Match record rejected: {match.adminNote}
                      </div>
                    )}
                    {isAdmin && match.status === "pending_approval" && (
  <div className="p-4 space-y-2 border border-border bg-muted/20">
    <p className="text-sm font-medium">This match record needs approval before it appears as official.</p>
                      <AdminApprovalActions
                        onApprove={async () => {
                          try {
                            const token = localStorage.getItem("firsttouch_token");
                            await axios.put(`http://localhost:5000/api/matches/${match.id}/approve`, {}, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            await fetchMatches();
                            setMatchSaveSuccess("Match approved successfully!");
                            setTimeout(() => setMatchSaveSuccess(""), 3000);
                          } catch (error) {
                            console.error(error);
                            setMatchSaveError("Failed to approve match.");
                            setTimeout(() => setMatchSaveError(""), 4000);
                          }
                        }}
                        onReject={async (note) => {
                          try {
                            const token = localStorage.getItem("firsttouch_token");
                            await axios.put(`http://localhost:5000/api/matches/${match.id}/reject`, { reason: note }, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            await fetchMatches();
                            setMatchSaveSuccess("Match rejected successfully.");
                            setTimeout(() => setMatchSaveSuccess(""), 3000);
                          } catch (error) {
                            console.error(error);
                            setMatchSaveError("Failed to reject match.");
                            setTimeout(() => setMatchSaveError(""), 4000);
                          }
                        }}
                      />
                    </div>
                  )}

                    <div className="grid gap-5 lg:grid-cols-2">
                      <div>
                        <p className="mb-2 text-sm font-semibold">Match Notes</p>
                        <p className="text-sm leading-relaxed text-muted-foreground">{match.notes || "No notes recorded."}</p>
                      </div>
                      <div>
                        <p className="mb-2 text-sm font-semibold">Top Performers</p>
                        <TopPerformers players={match.players || []} />
                      </div>
                    </div>

                    <div>
                      <p className="mb-2 text-sm font-semibold">Player Performance Data</p>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Player</TableHead>
                            <TableHead>Pos</TableHead>
                            <TableHead>Minutes</TableHead>
                            <TableHead>Goals</TableHead>
                            <TableHead>Assists</TableHead>
                            <TableHead>Rating</TableHead>
                            <TableHead>Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {(match.players || []).map((player, pi) => {
                            const isEditing = editingPlayer?.matchId === match.id && editingPlayer?.playerIndex === pi;
                            const isGk = (player.position || "").toUpperCase() === "GK" || (player.position || "").toLowerCase() === "goalkeeper";
                            const visibleGroups = STAT_GROUPS.filter((g) => !g.gkOnly || isGk);

                            return (
                              <Fragment key={pi}>
                                <TableRow>
                                  <TableCell className="font-medium">{player.name}</TableCell>
                                  <TableCell><span className="border border-border px-1.5 py-0.5 text-xs">{player.position}</span></TableCell>
                                  <TableCell>{player.minutes}'</TableCell>
                                  <TableCell>{player.goals}</TableCell>
                                  <TableCell>{player.assists}</TableCell>
                                  <TableCell>
                                    <span className={`font-bold ${player.rating >= 8 ? "text-primary" : player.rating >= 7 ? "text-yellow-600" : "text-destructive"}`}>
                                      {player.rating > 0 ? player.rating.toFixed(1) : "—"}
                                    </span>
                                  </TableCell>
                                  <TableCell>
                                    {!isAdmin && !isEditing && (
                                      <Button size="sm" variant="outline" onClick={() => handleEditPlayer(match.id, pi)}>
                                        <Pencil className="w-3 h-3 mr-1" /> Full Stats
                                      </Button>
                                    )}
                                  </TableCell>
                                </TableRow>
                                <TableRow>
                                  <TableCell colSpan={7} className="pt-0 pb-3 border-t-0">
                                    {isEditing ? (
                                      <div className="p-4 space-y-4 border border-border bg-muted/20">
                                        <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
                                          {[{ key: "basic", label: "Basic" }, ...visibleGroups].map((g) => (
                                            <button key={g.key} type="button" onClick={() => setStatsTab(g.key)}
                                              className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                                                statsTab === g.key ? "bg-primary text-primary-foreground" : "bg-background border border-border hover:bg-muted"
                                              }`}>
                                              {g.label}
                                            </button>
                                          ))}
                                        </div>
                                        {statsTab === "basic" && (
                                          <div className="space-y-4">
                                            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                              <div className="space-y-1">
                                                <Label className="text-xs">Minutes</Label>
                                                <Input type="number" className="h-8 text-sm" value={editRow.minutes} onChange={(e) => setEditRow((r) => ({ ...r, minutes: e.target.value }))} />
                                              </div>
                                              <div className="space-y-1">
                                                <Label className="text-xs">Goals</Label>
                                                <Input type="number" className="h-8 text-sm" value={editRow.goals} onChange={(e) => setEditRow((r) => ({ ...r, goals: e.target.value }))} />
                                              </div>
                                              <div className="space-y-1">
                                                <Label className="text-xs">Assists</Label>
                                                <Input type="number" className="h-8 text-sm" value={editRow.assists} onChange={(e) => setEditRow((r) => ({ ...r, assists: e.target.value }))} />
                                              </div>
                                              <div className="space-y-1">
                                                <Label className="text-xs">Rating (auto-calculated)</Label>
                                                <div className="flex items-center h-8 px-2 text-sm border rounded-sm border-input bg-muted/40">
                                                  {player.rating > 0 ? player.rating.toFixed(1) : "—"}
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">Recalculated from the stats below on save.</p>
                                              </div>
                                            </div>
                                            <div className="space-y-1.5">
                                              <Label className="text-xs">Feedback for {player.name}</Label>
                                              <Textarea rows={2} placeholder="How did they perform in this match? What should they work on?"
                                                value={editRow.coachComment ?? ""} onChange={(e) => setEditRow((r) => ({ ...r, coachComment: e.target.value }))} />
                                            </div>
                                          </div>
                                        )}
                                        {visibleGroups.filter((g) => g.key === statsTab).map((g) => (
                                          <div key={g.key} className="grid grid-cols-2 gap-3 md:grid-cols-4">
                                            {g.fields.map((f) => (
                                              <div key={f.key} className="space-y-1">
                                                <Label className="text-xs">{f.label}</Label>
                                                <Input type="number" step={f.decimal ? "0.01" : "1"} className="h-8 text-sm"
                                                  value={editRow[f.key] ?? ""} onChange={(e) => setEditRow((r) => ({ ...r, [f.key]: e.target.value }))} />
                                              </div>
                                            ))}
                                          </div>
                                        ))}
                                        <div className="flex justify-end gap-2 pt-2 border-t border-border">
                                          <Button size="sm" variant="outline" onClick={() => { setEditingPlayer(null); setEditRow(null); }}>Cancel</Button>
                                          <Button size="sm" onClick={handleSaveEditPlayer}>Save All</Button>
                                        </div>
                                      </div>
                                    ) : player.coachComment ? (
                                      <p className="pl-1 text-sm text-muted-foreground">
                                        <span className="font-medium text-foreground">Feedback:</span> {player.coachComment}
                                      </p>
                                    ) : null}
                                  </TableCell>
                                </TableRow>
                              </Fragment>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    <div className="pt-5 border-t border-border">
                      <VideoUploadPanel
                        matchId={match.id}
                        videos={videosByMatch[match.id] || []}
                        isAdmin={isAdmin}
                        onAdd={async (videoData) => {
                          const matchId = Number(videoData.matchId);
                          if (!matchId || isNaN(matchId)) {
                            showError("Invalid match ID. Please refresh and try again.");
                            return;
                          }
                          const optimisticVideo = {
                            id: 'temp-' + Date.now(),
                            title: videoData.title,
                            description: videoData.description,
                            filePath: null,
                            status: 'pending_approval',
                            uploadedAt: new Date().toISOString(),
                            localUrl: URL.createObjectURL(videoData.file),
                            fileName: videoData.file.name,
                            fileSize: `${(videoData.file.size / (1024 * 1024)).toFixed(1)} MB`,
                          };
                          setVideosByMatch(prev => ({ ...prev, [matchId]: [...(prev[matchId] || []), optimisticVideo] }));
                          const formData = new FormData();
                          formData.append("media", videoData.file);
                          formData.append("matchId", matchId);
                          formData.append("title", videoData.title);
                          formData.append("description", videoData.description);
                          try {
                            await uploadMatchVideo(formData);
                            const response = await getMatchVideos(matchId);
                            setVideosByMatch(prev => ({ ...prev, [matchId]: response.data || [] }));
                          } catch (error) {
                            console.error("Upload failed:", error);
                            setVideosByMatch(prev => ({ ...prev, [matchId]: (prev[matchId] || []).filter(v => v.id !== optimisticVideo.id) }));
                          }
                        }}
                        onEdit={(id, data) => console.log("Edit video", id, data)}
                        onDelete={async (id) => {
                          const matchId = match.id;
                          setVideosByMatch(prev => ({ ...prev, [matchId]: (prev[matchId] || []).filter(v => v.id !== id) }));
                          try {
                            await deleteMedia(id);
                            await loadMatchVideos(matchId);
                          } catch (error) {
                            console.error("Delete failed:", error);
                            await loadMatchVideos(matchId);
                            showError("Failed to delete video.");
                          }
                        }}
                        onApprove={(id) => console.log("Approve video", id)}
                        onReject={(id, note) => console.log("Reject video", id, note)}
                      />
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}

          {/* ─── Pagination Controls ─────────────────── */}
          {totalMatches > pageSize && (
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <span className="text-sm text-muted-foreground">
                Showing {page * pageSize + 1} – {Math.min((page + 1) * pageSize, totalMatches)} of {totalMatches}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => Math.max(p - 1, 0))}
                  disabled={page === 0}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPage(p => p + 1)}
                  disabled={(page + 1) * pageSize >= totalMatches}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}