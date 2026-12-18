import { useState, useEffect } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Plus, X, Trash2, Flag, CheckCircle2, Clock, Circle } from "lucide-react";
import { useAuth } from "@/context/useAuth";
import { trainingApi } from "@/lib/api/trainingApi";
import { progressApi } from "@/lib/api/progressApi";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { useToast } from "@/context/ToastContext";

const CATEGORIES = ["Technical", "Tactical", "Physical", "Mental", "Goalkeeping"];

const STATUS_ORDER = ["Not Started", "In Progress", "Achieved"];
const STATUS_ICON = { "Not Started": Circle, "In Progress": Clock, Achieved: CheckCircle2 };
const STATUS_VARIANT = { "Not Started": "secondary", "In Progress": "outline", Achieved: "default" };

const INITIAL_FORM = {
  playerId: "",
  title: "",
  category: "",
  description: "",
  targetDate: "",
  linkedDrillId: "",
};

function SelectInput({ value, onChange, options, placeholder, getLabel = (o) => o, getValue = (o) => o }) {
  return (
    <select
      value={value}
      onChange={onChange}
      className="flex h-9 w-full border border-input bg-background px-3 py-1 text-sm outline-none transition-colors focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={getValue(o)} value={getValue(o)}>
          {getLabel(o)}
        </option>
      ))}
    </select>
  );
}

export default function AddProgressCheckpoints() {
  const { currentUser } = useAuth();
  const toast = useToast();
  const isAdmin = currentUser?.role?.toLowerCase() === "admin";

  // State
  const [checkpoints, setCheckpoints] = useState([]);
  const [roster, setRoster] = useState([]);
  const [drills, setDrills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingCheckpoints, setLoadingCheckpoints] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [filterPlayerId, setFilterPlayerId] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  // 1. Fetch roster and drills on mount
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [rosterRes, drillsRes] = await Promise.all([
          trainingApi.getRoster(),
          trainingApi.getDrills(),
        ]);

        if (rosterRes?.success) setRoster(rosterRes.data || []);
        if (drillsRes?.success) setDrills(drillsRes.data || []);
      } catch (error) {
        console.error("Failed to fetch initial data:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchInitialData();
  }, []);

  // 2. Fetch checkpoints whenever roster is loaded (or filter changes)
  useEffect(() => {
    if (loading) return; // wait for roster to load first

    const fetchCheckpoints = async () => {
      setLoadingCheckpoints(true);
      try {
        let res;
        if (filterPlayerId) {
          // Fetch checkpoints for a specific player
          res = await progressApi.getPlayerCheckpoints(filterPlayerId);
        } else {
          // Fetch all checkpoints for this coach
          res = await progressApi.getCoachCheckpoints();
        }

        if (res?.success) {
          setCheckpoints(res.data || []);
        } else {
          console.error("Failed to fetch checkpoints:", res?.message);
        }
      } catch (error) {
        console.error("Error fetching checkpoints:", error);
      } finally {
        setLoadingCheckpoints(false);
      }
    };

    fetchCheckpoints();
  }, [filterPlayerId, loading]); // re-fetch when filter changes or roster loads

  // Helpers
  function validate() {
    const e = {};
    if (!form.playerId) e.playerId = "Select a player.";
    if (!form.title.trim()) e.title = "Title is required.";
    if (!form.category) e.category = "Category is required.";
    return e;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    try {
      await progressApi.createCheckpoint({
        playerId: Number(form.playerId),
        title: form.title,
        category: form.category,
        description: form.description,
        targetDate: form.targetDate || null,
        linkedDrillId: form.linkedDrillId ? Number(form.linkedDrillId) : null,
      });

      // Refresh checkpoints after creation
      const refreshed = filterPlayerId
        ? await progressApi.getPlayerCheckpoints(filterPlayerId)
        : await progressApi.getCoachCheckpoints();
      if (refreshed?.success) setCheckpoints(refreshed.data || []);

      setForm(INITIAL_FORM);
      setErrors({});
      setShowForm(false);
    } catch (error) {
      console.error("Failed to create checkpoint:", error);
      toast.error("Could not create checkpoint. Please try again.");
    }
  }

  async function handleStatusUpdate(id, currentStatus) {
    const i = STATUS_ORDER.indexOf(currentStatus);
    const next = STATUS_ORDER[(i + 1) % STATUS_ORDER.length];
    try {
      await progressApi.updateCheckpointStatus(id, next);
      // Refresh list
      const refreshed = filterPlayerId
        ? await progressApi.getPlayerCheckpoints(filterPlayerId)
        : await progressApi.getCoachCheckpoints();
      if (refreshed?.success) setCheckpoints(refreshed.data || []);
    } catch (error) {
      console.error("Failed to update status:", error);
      toast.error("Could not update status.");
    }
  }

  async function handleDelete(id) {
    setConfirmDeleteId(null);
    try {
      await progressApi.deleteCheckpoint(id);
      // Refresh list
      const refreshed = filterPlayerId
        ? await progressApi.getPlayerCheckpoints(filterPlayerId)
        : await progressApi.getCoachCheckpoints();
      if (refreshed?.success) setCheckpoints(refreshed.data || []);
    } catch (error) {
      console.error("Failed to delete checkpoint:", error);
      toast.error("Could not delete checkpoint.");
    }
  }

  const visibleCheckpoints = checkpoints;

  // Loading state
  if (loading) {
    return (
      <AppLayout role={isAdmin ? "admin" : "coach"} title="Progress Checkpoints">
        <div className="flex items-center justify-center py-20">
          <p className="text-muted-foreground">Loading players and drills...</p>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout role="coach" title="Progress Checkpoints">
      <div className="space-y-6">
        <section className="flex items-center justify-between">
          {!showForm && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> Add Checkpoint
            </Button>
          )}
        </section>

        {showForm && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>New Checkpoint</CardTitle>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setForm(INITIAL_FORM);
                    setErrors({});
                  }}
                >
                  <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Player<span className="text-destructive ml-0.5">*</span></Label>
                    <SelectInput
                      value={form.playerId}
                      onChange={(e) => setForm((p) => ({ ...p, playerId: e.target.value }))}
                      options={roster}
                      placeholder="Select player"
                      getLabel={(p) => p.name}
                      getValue={(p) => p.id}
                    />
                    {errors.playerId && <p className="text-sm text-destructive">{errors.playerId}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Category<span className="text-destructive ml-0.5">*</span></Label>
                    <SelectInput
                      value={form.category}
                      onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                      options={CATEGORIES}
                      placeholder="Select category"
                    />
                    {errors.category && <p className="text-sm text-destructive">{errors.category}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Title<span className="text-destructive ml-0.5">*</span></Label>
                  <Input
                    placeholder="e.g. Master weak-foot finishing inside the box"
                    value={form.title}
                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                  />
                  {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>Description / success criteria</Label>
                  <Textarea
                    rows={3}
                    placeholder="What does achieving this actually look like?"
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Target Date</Label>
                    <Input
                      type="date"
                      value={form.targetDate}
                      onChange={(e) => setForm((p) => ({ ...p, targetDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Linked Drill (optional)</Label>
                    <SelectInput
                      value={form.linkedDrillId}
                      onChange={(e) => setForm((p) => ({ ...p, linkedDrillId: e.target.value }))}
                      options={drills}
                      placeholder="None"
                      getLabel={(d) => d.drillName}
                      getValue={(d) => d.id}
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3">
                  <Button
                    variant="outline"
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setForm(INITIAL_FORM);
                      setErrors({});
                    }}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Add Checkpoint</Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        <div className="flex items-center gap-3">
          <Label className="shrink-0">Filter by player</Label>
          <div className="w-64">
            <SelectInput
              value={filterPlayerId}
              onChange={(e) => setFilterPlayerId(e.target.value)}
              options={roster}
              placeholder="All players"
              getLabel={(p) => p.name}
              getValue={(p) => p.id}
            />
          </div>
          {loadingCheckpoints && (
            <span className="text-sm text-muted-foreground">Loading...</span>
          )}
        </div>

        <div className="space-y-3">
          {visibleCheckpoints.length === 0 && !loadingCheckpoints && (
            <p className="text-sm text-muted-foreground">No checkpoints yet.</p>
          )}
          {visibleCheckpoints.map((c) => {
            const player = roster.find((p) => p.id === c.playerId);
            const drill = drills.find((d) => d.id === c.linkedDrillId);
            const StatusIcon = STATUS_ICON[c.status];
            return (
              <Card key={c.id}>
                <CardContent className="flex items-start justify-between gap-4 pt-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{player?.name || "Player"}</Badge>
                      <Badge variant="outline">{c.category}</Badge>
                      <p className="font-semibold">{c.title}</p>
                    </div>
                    {c.description && <p className="text-sm text-muted-foreground">{c.description}</p>}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                      {c.targetDate && (
                        <span className="flex items-center gap-1">
                          <Flag className="w-3 h-3" /> Target:{" "}
                          {new Date(c.targetDate).toLocaleDateString("en-ZA")}
                        </span>
                      )}
                      {drill && <span>Linked drill: {drill.drillName}</span>}
                      {c.achievedAt && (
                        <span>
                          Achieved {new Date(c.achievedAt).toLocaleDateString("en-ZA")}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant={STATUS_VARIANT[c.status]}
                      onClick={() => handleStatusUpdate(c.id, c.status)}
                    >
                      <StatusIcon className="w-3.5 h-3.5 mr-1.5" /> {c.status}
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setConfirmDeleteId(c.id)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <ConfirmDialog
        open={confirmDeleteId != null}
        onOpenChange={(open) => !open && setConfirmDeleteId(null)}
        title="Delete checkpoint?"
        description="Are you sure you want to delete this checkpoint?"
        confirmLabel="Delete"
        onConfirm={() => handleDelete(confirmDeleteId)}
      />
    </AppLayout>
  );
}