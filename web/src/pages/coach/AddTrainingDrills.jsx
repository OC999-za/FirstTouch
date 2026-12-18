import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, X, Pencil, Trash2, Sparkles, Target, CheckCircle2, Loader2 } from "lucide-react";
import { getDrills, createDrill, updateDrill, deleteDrill } from "@/services/drillService";
import { trainingApi } from "@/lib/api/trainingApi";
import { useAuth } from "@/context/useAuth";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useToast } from "@/context/ToastContext";

// ── Constants ──
const DRILL_CATEGORIES = ["Technical", "Tactical", "Physical", "Mental", "Goalkeeping"];
const DIFFICULTY_LEVELS = ["Beginner", "Intermediate", "Advanced"];
const TARGET_POSITIONS = ["All", "Forwards", "Midfielders", "Defenders", "Wingers", "Goalkeeper"];
const PRIORITY_LEVELS = ["Low", "Medium", "High", "Critical"];
const MIN_SCORE_FOR_SUGGESTION = 70; 

const INITIAL_DRILL = {
  drillName: "",
  drillCategory: "",
  targetSkill: "",
  description: "",
  difficultyLevel: "",
  targetPosition: "All",
  duration: "",
  equipmentNeeded: "",
  coachingTips: "",
};

function SelectInput({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={onChange}
      className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <option value="">{placeholder}</option>
      {options.map((opt) => {
        if (typeof opt === 'object' && opt !== null && 'value' in opt) {
          return (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          );
        }
        return (
          <option key={opt} value={opt}>
            {opt}
          </option>
        );
      })}
    </select>
  );
}

// ── Recommendation helpers ──
const CATEGORY_FIELD = {
  Technical: "technicalScore",
  Tactical: "tacticalScore",
  Physical: "physicalScore",
  Mental: "mentalScore",
};

function weakestCategory(scoreEntry) {
  if (!scoreEntry) return null;
  return Object.entries(CATEGORY_FIELD)
    .map(([label, field]) => ({ label, value: scoreEntry[field] ?? 100 }))
    .sort((a, b) => a.value - b.value)[0];
}

function getPriorityLevel(score) {
  if (score < 25) return 'Critical';
  if (score < 50) return 'High';
  if (score < 75) return 'Medium';
  return 'Low';
}

export default function AddTrainingDrills() {
  const { currentUser } = useAuth();
  const toast = useToast();

  // ── State ──
  const [drills, setDrills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(INITIAL_DRILL);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [players, setPlayers] = useState([]);
  const [teamId, setTeamId] = useState(null);
  const [developmentScores, setDevelopmentScores] = useState({});

  const [playerSuggestions, setPlayerSuggestions] = useState([]);
  const [teamSuggestion, setTeamSuggestion] = useState(null);
  const [teamRecommendations, setTeamRecommendations] = useState([]);
  const [activePlayerRecommendations, setActivePlayerRecommendations] = useState([]);
  const [generating, setGenerating] = useState(false);
  const [recommendSuccess, setRecommendSuccess] = useState("");

  const [recommendTarget, setRecommendTarget] = useState("player");
  const [recommendPlayerId, setRecommendPlayerId] = useState("");
  const [recommendDrillId, setRecommendDrillId] = useState("");
  const [recommendPriority, setRecommendPriority] = useState("");
  const [recommendFocus, setRecommendFocus] = useState("");
  const [recommendNote, setRecommendNote] = useState("");

  // ── Compute suggestions (with cooldown) ──
  const computeSuggestions = (playersList, drillsList, scores, activeRecs, cooldownMap, latestProgressMap) => {
    const suggestions = [];
    const activeSet = new Set();
    activeRecs.forEach(({ player, recommendations }) => {
      recommendations.forEach(rec => {
        activeSet.add(`${player.id}:${rec.focusArea}`);
      });
    });

    for (const player of playersList) {
      const score = scores[player.id];
      if (!score) continue;
      const weak = weakestCategory(score);
      if (!weak) continue;

      const key = `${player.id}:${weak.label}`;

      // Skip if already has active recommendation
      if (activeSet.has(key)) continue;

      // ── Cooldown check ──
      // If category was completed recently, skip unless a new score was logged after completion
      const playerCooldown = cooldownMap[player.id] || {};
      const completedAt = playerCooldown[weak.label];
      if (completedAt) {
        const latestDate = latestProgressMap[player.id];
        // If no new progress or progress date <= completion date, skip
        if (!latestDate || new Date(latestDate) <= new Date(completedAt)) {
          continue;
        }
        // If latestDate > completedAt, allow – new data has been logged
      }

      // Skip if weakest score is above threshold
      if (weak.value >= MIN_SCORE_FOR_SUGGESTION) continue;

      const candidate = drillsList.find(d => d.drillCategory === weak.label);
      if (!candidate) continue;

      suggestions.push({ player, weak, candidate });
    }
    setPlayerSuggestions(suggestions);

    // ── Team suggestion ──
    const latestByPlayer = Object.values(scores).filter(Boolean);
    if (latestByPlayer.length > 0) {
      const averages = Object.entries(CATEGORY_FIELD)
        .map(([label, field]) => {
          const values = latestByPlayer.map(s => s[field]).filter(v => v != null);
          const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
          return { label, avg };
        })
        .filter(c => c.avg != null);
      if (averages.length > 0) {
        const weakest = averages.sort((a, b) => a.avg - b.avg)[0];
        if (weakest.avg < MIN_SCORE_FOR_SUGGESTION) {
          const candidate = drillsList.find(d => d.drillCategory === weakest.label);
          if (candidate) setTeamSuggestion({ weakest, candidate });
          else setTeamSuggestion(null);
        } else {
          setTeamSuggestion(null);
        }
      } else setTeamSuggestion(null);
    } else setTeamSuggestion(null);
  };

  // ── Fetch coach's team ID ──
  const fetchCoachTeam = async () => {
    try {
      const res = await trainingApi.getCoachTeam();
      if (res?.success && res.data) {
        const { teamId, players } = res.data;
        if (teamId) {
          setTeamId(teamId);
          setPlayers(players || []);
          return teamId;
        }
      }
      setError('Could not fetch team data.');
      setLoading(false);
      return null;
    } catch (error) {
      console.error('Fetch coach team error:', error);
      setError('Network error fetching team data.');
      setLoading(false);
      return null;
    }
  };

  // ── Load all data (including cooldown and latest progress) ──
  const loadData = async () => {
    if (!teamId) {
      console.warn('loadData: teamId is missing');
      setLoading(false);
      setError('No team found for this coach.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [drillsRes, devRes, recsRes] = await Promise.all([
        getDrills(),
        trainingApi.getTeamDevelopment(teamId),
        trainingApi.getTeamPlayerRecommendations(teamId),
      ]);

      // ── Drill extraction ──
      let drillsData = [];
      if (Array.isArray(drillsRes)) drillsData = drillsRes;
      else if (drillsRes?.success && Array.isArray(drillsRes.data)) drillsData = drillsRes.data;
      else if (Array.isArray(drillsRes?.data)) drillsData = drillsRes.data;
      setDrills(drillsData);

      // ── Development scores ──
      let devData = [];
      if (Array.isArray(devRes)) devData = devRes;
      else if (devRes?.success && Array.isArray(devRes.data)) devData = devRes.data;
      const scores = {};
      devData.forEach(item => {
        scores[item.PlayerID] = {
          technicalScore: item.technicalScore,
          tacticalScore: item.tacticalScore,
          physicalScore: item.physicalScore,
          mentalScore: item.mentalScore,
        };
      });
      setDevelopmentScores(scores);

      // ── Active player recommendations + cooldown + latest progress ──
      // ── NEW: extract cooldownMap and latestProgressMap ──
      let recData = [];
      let cooldownMap = {};
      let latestProgressMap = {};
      if (recsRes?.success && recsRes.data) {
        recData = recsRes.data.recommendations || [];
        cooldownMap = recsRes.data.cooldownMap || {};
        latestProgressMap = recsRes.data.latestProgressMap || {};
      } else if (Array.isArray(recsRes)) {
        recData = recsRes;
      } else if (recsRes?.success && Array.isArray(recsRes.data)) {
        recData = recsRes.data;
      }

      const grouped = {};
      recData.forEach(rec => {
        if (!grouped[rec.PlayerID]) {
          grouped[rec.PlayerID] = {
            player: { id: rec.PlayerID, name: rec.playerName },
            recommendations: [],
          };
        }
        grouped[rec.PlayerID].recommendations.push(rec);
      });
      const activeRecs = Object.values(grouped);
      setActivePlayerRecommendations(activeRecs);

      // ── Compute suggestions with cooldown data ──
      computeSuggestions(players, drillsData, scores, activeRecs, cooldownMap, latestProgressMap);
    } catch (error) {
      console.error('❌ loadData error:', error);
      setError('Failed to load data. Please refresh and try again.');
    } finally {
      setLoading(false);
    }
  };

  // ── Fetch team-wide recommendations ──
  const fetchTeamRecommendations = async () => {
    if (!teamId) return;
    try {
      const res = await trainingApi.getTeamRecommendations(teamId);
      if (res?.success) setTeamRecommendations(res.data || []);
    } catch (error) {
      console.error('Fetch team recommendations error:', error);
    }
  };

  // ── Initial load ──
  useEffect(() => {
    const init = async () => {
      const id = await fetchCoachTeam();
      if (id) {
        setTeamId(id);
      } else {
        setLoading(false);
        setError('Could not identify your team. Please contact support.');
      }
    };
    init();
  }, []);

  // ── When teamId becomes available, load everything ──
  useEffect(() => {
    if (teamId) {
      loadData();
      fetchTeamRecommendations();
    }
  }, [teamId]);

  // ── Drill CRUD ──
  function handleChange(e) {
    const { id, value } = e.target;
    setForm((prev) => ({ ...prev, [id]: value }));
    if (errors[id]) setErrors((prev) => ({ ...prev, [id]: undefined }));
  }

  function validate() {
    const e = {};
    if (!form.drillName.trim()) e.drillName = "Drill name is required.";
    if (!form.drillCategory) e.drillCategory = "Category is required.";
    if (!form.targetSkill.trim()) e.targetSkill = "Target skill is required.";
    if (!form.difficultyLevel) e.difficultyLevel = "Difficulty level is required.";
    if (!form.duration) e.duration = "Duration is required.";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    const payload = { ...form, duration: Number(form.duration) };
    try {
      let res;
      if (editingId) {
        res = await updateDrill(editingId, payload);
      } else {
        res = await createDrill(payload);
      }
      if (res?.success) {
        setSuccess(editingId ? "Drill updated!" : "Drill added!");
        setTimeout(() => setSuccess(""), 3000);
        await loadData();
        cancelForm();
      } else {
        toast.error(res?.message || "Failed to save drill.");
      }
    } catch (error) {
      console.error("Save drill error:", error);
      toast.error("An error occurred while saving the drill.");
    }
  }

  function startEdit(drill) {
    setEditingId(drill.id);
    setForm({
      drillName: drill.drillName,
      drillCategory: drill.drillCategory,
      targetSkill: drill.targetSkill,
      description: drill.description || "",
      difficultyLevel: drill.difficultyLevel,
      targetPosition: drill.targetPosition || "All",
      duration: String(drill.duration || ""),
      equipmentNeeded: drill.equipmentNeeded || "",
      coachingTips: drill.coachingTips || "",
    });
    setShowForm(true);
  }

  function cancelForm() {
    setShowForm(false);
    setEditingId(null);
    setForm(INITIAL_DRILL);
    setErrors({});
  }

  async function handleDelete(id) {
    setConfirmDeleteId(null);
    try {
      const res = await deleteDrill(id);
      if (res?.success) {
        setSuccess("Drill deleted.");
        setTimeout(() => setSuccess(""), 3000);
        await loadData();
      } else {
        toast.error(res?.message || "Failed to delete drill.");
      }
    } catch (error) {
      console.error("Delete drill error:", error);
      toast.error("An error occurred while deleting the drill.");
    }
  }

  // ── Accept suggestions ──
  async function acceptPlayerSuggestion(suggestion) {
    setGenerating(true);
    try {
      const res = await trainingApi.generatePlayerRecommendation(
        suggestion.player.id,
        `Focus on ${suggestion.weak.label} development – currently the lowest‑scoring area (${suggestion.weak.value}).`
      );
      if (res?.success) {
        flashSuccess(`Recommendation added for ${suggestion.player.name}.`);
        await loadData();
        await fetchTeamRecommendations();
      } else {
        toast.error(res?.message || "Failed to accept suggestion.");
      }
    } catch (error) {
      console.error("Accept player suggestion error:", error);
      if (error.message?.includes("No drill found for category")) {
        toast.error(`No drill found for the "${suggestion.weak.label}" category. Please create a drill for this category first.`);
      } else {
        toast.error("Error accepting suggestion.");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function acceptTeamSuggestion() {
    if (!teamSuggestion) return;
    setGenerating(true);
    try {
      const res = await trainingApi.generateTeamRecommendation(teamId);
      if (res?.success) {
        flashSuccess("Team recommendation added.");
        await fetchTeamRecommendations();
        await loadData();
      } else {
        toast.error(res?.message || "Failed to accept team suggestion.");
      }
    } catch (error) {
      console.error("Accept team suggestion error:", error);
      if (error.message?.includes("No drill found for category")) {
        toast.error(`No drill found for the "${teamSuggestion.weakest.label}" category. Please create a drill for this category first.`);
      } else {
        toast.error("Error accepting team suggestion.");
      }
    } finally {
      setGenerating(false);
    }
  }

  async function markComplete(id) {
    try {
      await trainingApi.updateRecommendationStatus(id, "Completed");
      flashSuccess("Recommendation marked as complete.");
      await fetchTeamRecommendations();
      await loadData();
    } catch (error) {
      console.error("Update status error:", error);
      toast.error("Failed to update status.");
    }
  }

  function flashSuccess(msg) {
    setRecommendSuccess(msg);
    setTimeout(() => setRecommendSuccess(""), 3000);
  }

  // ── Manual recommendation ──
  async function handleManualRecommend(e) {
    e.preventDefault();
    if (!recommendDrillId) {
      toast.error("Please select a drill.");
      return;
    }
    if (recommendTarget === "player" && !recommendPlayerId) {
      toast.error("Please select a player.");
      return;
    }

    try {
      if (recommendTarget === "player") {
        await trainingApi.generatePlayerRecommendation(
          Number(recommendPlayerId),
          recommendNote
        );
      } else {
        if (!teamId) {
          toast.error("No team found.");
          return;
        }
        await trainingApi.generateTeamRecommendation(teamId);
      }
      flashSuccess("Recommendation added.");
      await fetchTeamRecommendations();
      await loadData();
      setRecommendPlayerId("");
      setRecommendDrillId("");
      setRecommendPriority("");
      setRecommendFocus("");
      setRecommendNote("");
    } catch (error) {
      console.error("Manual recommendation error:", error);
      toast.error("Failed to add recommendation.");
    }
  }

  // ── Render ──
  return (
    <AppLayout role="coach" title="Training Drills">
      <div className="space-y-6">
        <section className="flex items-center justify-between">
          {!showForm && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Drill
            </Button>
          )}
        </section>

        {success && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {success}
          </div>
        )}
        {recommendSuccess && (
          <div className="flex items-center gap-2 px-4 py-3 text-sm border border-primary/30 bg-primary/5 text-primary">
            <CheckCircle2 className="w-4 h-4 shrink-0" /> {recommendSuccess}
          </div>
        )}

        {error && (
          <div className="px-4 py-3 text-sm border border-red-300 bg-red-50 text-red-700 rounded-md">
            {error}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <span className="ml-3 text-muted-foreground">Loading data...</span>
          </div>
        )}

        {!loading && !error && (
          <>
            {/* ── Drill form ── */}
            {showForm && (
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{editingId ? "Edit Drill" : "New Drill"}</CardTitle>
                    <button type="button" onClick={cancelForm}>
                      <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                    </button>
                  </div>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label>Drill Name<span className="text-destructive ml-0.5">*</span></Label>
                        <Input
                          id="drillName"
                          placeholder="e.g. Rondo Possession Circle"
                          value={form.drillName}
                          onChange={handleChange}
                        />
                        {errors.drillName && <p className="text-sm text-destructive">{errors.drillName}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <Label>Drill Category<span className="text-destructive ml-0.5">*</span></Label>
                        <SelectInput
                          value={form.drillCategory}
                          onChange={(e) => setForm((p) => ({ ...p, drillCategory: e.target.value }))}
                          options={DRILL_CATEGORIES}
                          placeholder="Select category"
                        />
                        {errors.drillCategory && <p className="text-sm text-destructive">{errors.drillCategory}</p>}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Target Skill<span className="text-destructive ml-0.5">*</span></Label>
                      <Input
                        id="targetSkill"
                        placeholder="e.g. Ball retention and quick passing"
                        value={form.targetSkill}
                        onChange={handleChange}
                      />
                      {errors.targetSkill && <p className="text-sm text-destructive">{errors.targetSkill}</p>}
                    </div>
                    <div className="space-y-1.5">
                      <Label>Description</Label>
                      <Textarea
                        id="description"
                        rows={2}
                        placeholder="What happens during this drill..."
                        value={form.description}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="grid gap-4 md:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label>Difficulty Level<span className="text-destructive ml-0.5">*</span></Label>
                        <SelectInput
                          value={form.difficultyLevel}
                          onChange={(e) => setForm((p) => ({ ...p, difficultyLevel: e.target.value }))}
                          options={DIFFICULTY_LEVELS}
                          placeholder="Select level"
                        />
                        {errors.difficultyLevel && <p className="text-sm text-destructive">{errors.difficultyLevel}</p>}
                      </div>
                      <div className="space-y-1.5">
                        <Label>Target Position</Label>
                        <SelectInput
                          value={form.targetPosition}
                          onChange={(e) => setForm((p) => ({ ...p, targetPosition: e.target.value }))}
                          options={TARGET_POSITIONS}
                          placeholder="All"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label>Duration (min)<span className="text-destructive ml-0.5">*</span></Label>
                        <Input
                          id="duration"
                          type="number"
                          min="1"
                          placeholder="e.g. 25"
                          value={form.duration}
                          onChange={handleChange}
                        />
                        {errors.duration && <p className="text-sm text-destructive">{errors.duration}</p>}
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <Label>Equipment Needed</Label>
                      <Input
                        id="equipmentNeeded"
                        placeholder="e.g. Cones, bibs, 1 ball per pair"
                        value={form.equipmentNeeded}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Coaching Tips</Label>
                      <Textarea
                        id="coachingTips"
                        rows={3}
                        placeholder="What should the player focus on? How should this be executed correctly?"
                        value={form.coachingTips}
                        onChange={handleChange}
                      />
                      <p className="text-xs text-muted-foreground">
                        Shown to players alongside this drill when it's recommended to them.
                      </p>
                    </div>
                    <div className="flex justify-end gap-3">
                      <Button variant="outline" type="button" onClick={cancelForm}>
                        Cancel
                      </Button>
                      <Button type="submit">{editingId ? "Save Changes" : "Add Drill"}</Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            )}

            {/* ── Drill library ── */}
            <div className="space-y-3">
              <h3 className="text-lg font-semibold">Drill Library</h3>
              {drills.length === 0 && (
                <p className="text-sm text-muted-foreground">No drills yet – add your first one above.</p>
              )}
              {drills.map((drill) => (
                <Card key={drill.id}>
                  <CardContent className="flex items-start justify-between gap-4 pt-5">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold">{drill.drillName}</p>
                        <Badge variant="secondary">{drill.drillCategory}</Badge>
                        <Badge variant="outline">{drill.difficultyLevel}</Badge>
                        <span className="text-xs text-muted-foreground">
                          {drill.duration} min · {drill.targetPosition}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{drill.targetSkill}</p>
                      {drill.description && <p className="text-sm">{drill.description}</p>}
                      {drill.coachingTips && (
                        <p className="px-3 py-2 text-xs border border-primary/20 bg-primary/5 text-primary">
                          Coaching tip: {drill.coachingTips}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <Button size="sm" variant="outline" onClick={() => startEdit(drill)}>
                        <Pencil className="w-3.5 h-3.5 mr-1" /> Edit
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(drill.id)}>
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* ── System Suggestions ── */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary" />
                <h3 className="text-lg font-semibold">System Suggestions</h3>
              </div>
              <p className="-mt-2 text-sm text-muted-foreground">
                Based on development scores. Players with active recommendations are hidden.
              </p>

              {teamSuggestion && (
                <Card className="border-dashed">
                  <CardContent className="flex items-center justify-between gap-4 pt-5">
                    <div className="space-y-1">
                      <Badge>Whole Team</Badge>
                      <p className="text-sm font-medium">
                        Weakest: {teamSuggestion.weakest.label} (avg {teamSuggestion.weakest.avg.toFixed(1)})
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Drill: <span className="font-medium">{teamSuggestion.candidate.drillName}</span>
                      </p>
                    </div>
                    <Button size="sm" onClick={acceptTeamSuggestion} disabled={generating}>
                      <Target className="w-3.5 h-3.5 mr-1.5" /> Accept
                    </Button>
                  </CardContent>
                </Card>
              )}

              {playerSuggestions.map((s) => (
                <Card key={s.player.id} className="border-dashed">
                  <CardContent className="flex items-center justify-between gap-4 pt-5">
                    <div className="space-y-1">
                      <Badge variant="secondary">{s.player.name}</Badge>
                      <p className="text-sm font-medium">
                        Weakest: {s.weak.label} ({s.weak.value})
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Drill: <span className="font-medium">{s.candidate.drillName}</span>
                      </p>
                    </div>
                    <Button size="sm" onClick={() => acceptPlayerSuggestion(s)} disabled={generating}>
                      <Target className="w-3.5 h-3.5 mr-1.5" /> Accept
                    </Button>
                  </CardContent>
                </Card>
              ))}

              {!teamSuggestion && playerSuggestions.length === 0 && (
                <p className="text-sm text-muted-foreground">
                  No suggestions available. All players are performing well above the threshold.
                </p>
              )}
            </div>

            {/* ── Active Player Recommendations ── */}
            <div className="space-y-3 mt-6">
              <h3 className="text-lg font-semibold">Active Player Recommendations</h3>
              {activePlayerRecommendations.length === 0 && (
                <p className="text-sm text-muted-foreground">No active recommendations for individual players.</p>
              )}
              {activePlayerRecommendations.map(({ player, recommendations }) => (
                <div key={player.id} className="space-y-2">
                  <h4 className="text-sm font-medium">{player.name}</h4>
                  {recommendations.map((rec) => (
                    <Card key={rec.id} className="border-dashed">
                      <CardContent className="flex items-center justify-between gap-4 pt-5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="secondary">{rec.focusArea}</Badge>
                            <Badge variant="outline">{rec.priorityLevel}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{rec.recommendation}</p>
                          <p className="text-xs text-muted-foreground">
                            Drill: <span className="font-medium">{rec.drillName}</span>
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => markComplete(rec.id)}>
                          Mark Complete
                        </Button>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ))}
            </div>

            {/* ── Manual Coach Recommend ── */}
            {/*<Card>
              <CardHeader>
                <CardTitle>Manual Coach Recommend</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleManualRecommend} className="space-y-4">
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={recommendTarget === "player" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setRecommendTarget("player")}
                    >
                      Player
                    </Button>
                    <Button
                      type="button"
                      variant={recommendTarget === "team" ? "default" : "outline"}
                      size="sm"
                      onClick={() => setRecommendTarget("team")}
                    >
                      Team
                    </Button>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    {recommendTarget === "player" && (
                      <div className="space-y-1.5">
                        <Label>Player</Label>
                        <SelectInput
                          value={recommendPlayerId}
                          onChange={(e) => setRecommendPlayerId(e.target.value)}
                          options={players.map((p) => ({ value: String(p.id), label: p.name }))}
                          placeholder="Select player"
                        />
                      </div>
                    )}
                    <div className="space-y-1.5">
                      <Label>Drill</Label>
                      <select
                        value={recommendDrillId}
                        onChange={(e) => setRecommendDrillId(e.target.value)}
                        className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                      >
                        <option value="">Select drill</option>
                        {drills.map((d) => (
                          <option key={d.id} value={d.id}>
                            {d.drillName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label>Priority</Label>
                      <SelectInput
                        value={recommendPriority}
                        onChange={(e) => setRecommendPriority(e.target.value)}
                        options={PRIORITY_LEVELS}
                        placeholder="Medium"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label>Focus Area</Label>
                      <Input
                        placeholder="e.g. Crossing accuracy"
                        value={recommendFocus}
                        onChange={(e) => setRecommendFocus(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>Note</Label>
                    <Textarea
                      rows={2}
                      placeholder="Why this drill, for this player/team..."
                      value={recommendNote}
                      onChange={(e) => setRecommendNote(e.target.value)}
                    />
                  </div>

                  <div className="flex justify-end">
                    <Button type="submit">Add Recommendation</Button>
                  </div>
                </form>
              </CardContent>
            </Card> */}
          </>
        )}
      </div>

      <ConfirmDialog
        open={confirmDeleteId != null}
        onOpenChange={(open) => !open && setConfirmDeleteId(null)}
        title="Delete drill?"
        description="Are you sure you want to delete this drill?"
        confirmLabel="Delete"
        onConfirm={() => handleDelete(confirmDeleteId)}
      />
    </AppLayout>
  );
}