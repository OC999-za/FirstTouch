import { useState, useEffect, useMemo } from "react";
import AppLayout from "@/components/layout/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  X,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { api } from "@/lib/api/client";

const STATUS_VARIANT = { Scheduled: "secondary", Completed: "default", Missed: "destructive" };
const INITIAL_FORM = { date: "", title: "", notes: "" };
const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MAX_SESSIONS_PER_CELL = 3;

function toDateKey(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getMonthGrid(monthDate) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const startWeekday = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const daysInPrevMonth = new Date(year, month, 0).getDate();

  const cells = [];
  for (let i = startWeekday - 1; i >= 0; i--) {
    cells.push({ date: new Date(year, month - 1, daysInPrevMonth - i), inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  while (cells.length % 7 !== 0) {
    const last = cells[cells.length - 1].date;
    cells.push({ date: new Date(last.getFullYear(), last.getMonth(), last.getDate() + 1), inMonth: false });
  }

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export default function TrainingSchedule() {
  // ── State ──
  const [sessions, setSessions] = useState([]);
  const [drills, setDrills] = useState([]);
  const [roster, setRoster] = useState([]);
  const [playerSessions, setPlayerSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [selectedDrillIds, setSelectedDrillIds] = useState([]);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([]);
  const [errors, setErrors] = useState({});
  const [noteDrafts, setNoteDrafts] = useState({});

  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedSessionId, setSelectedSessionId] = useState(null);

  // ── Fetch Helpers ──
  const fetchDrills = async () => {
    try {
      const res = await api.get("/training/drills");
      if (res?.success) setDrills(res.data);
    } catch (err) {
      console.error("Failed to fetch drills:", err);
    }
  };

  const fetchRoster = async () => {
    try {
      const res = await api.get("/training/roster");
      if (res?.success) setRoster(res.data);
    } catch (err) {
      console.error("Failed to fetch roster:", err);
    }
  };

  const fetchSessions = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/training/sessions");
      if (res?.success) {
        const data = res.data;
        const sess = data.map(item => ({
          id: item.id,
          title: item.title,
          date: item.date,
          notes: item.notes || "",
          drillIds: (item.drills || []).map(d => d.id),
        }));
        const ps = [];
        data.forEach(item => {
          (item.players || []).forEach(p => {
            ps.push({
              id: p.playerSessionId,
              sessionId: item.id,
              playerId: p.playerId,
              playerName: p.name || "Player",
              status: p.status || "Scheduled",
              coachNotes: p.coachNotes || "",
            });
          });
        });
        setSessions(sess);
        setPlayerSessions(ps);
      }
    } catch (err) {
      setError(err.message || "Failed to load sessions");
      console.error("Fetch sessions error:", err);
    } finally {
      setLoading(false);
    }
  };

  // ── Initial load ──
  useEffect(() => {
    fetchDrills();
    fetchRoster();
    fetchSessions();
  }, []);

  // ── Toggle functions ──
  function toggleDrill(id) {
    setSelectedDrillIds(prev =>
      prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]
    );
  }

  function togglePlayer(id) {
    setSelectedPlayerIds(prev =>
      prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]
    );
  }

  // ── Validation ──
  function validate() {
    const e = {};
    if (!form.date) e.date = "Date is required.";
    if (!form.title.trim()) e.title = "Title is required.";
    if (selectedDrillIds.length === 0) e.drills = "Select at least one drill.";
    if (selectedPlayerIds.length === 0) e.players = "Select at least one player.";
    return e;
  }

  // ── Create session ──
  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setLoading(true);
    try {
      const payload = {
        date: form.date,
        title: form.title,
        notes: form.notes || "",
        drillIds: selectedDrillIds,
        playerIds: selectedPlayerIds,
      };
      const res = await api.post("/training/sessions", payload);
      if (res?.success) {
        const [y, m, d] = form.date.split("-").map(Number);
        setCurrentMonth(new Date(y, m - 1, 1));
        setSelectedSessionId(res.data?.sessionId ?? null);
        setForm(INITIAL_FORM);
        setSelectedDrillIds([]);
        setSelectedPlayerIds(roster.map(p => p.id));
        setErrors({});
        setShowForm(false);
        await fetchSessions();
      } else {
        setErrors({ general: res?.message || "Failed to create session" });
      }
    } catch (err) {
      console.error("Create session error:", err);
      setErrors({ general: err.message || "Network error" });
    } finally {
      setLoading(false);
    }
  }

  // ── Update player session status ──
  async function saveNote(playerSessionId, status) {
    setLoading(true);
    try {
      const payload = {
        status,
        coachNotes: noteDrafts[playerSessionId] || "",
      };
      const res = await api.put(`/training/player-sessions/${playerSessionId}`, payload);
      if (res?.success) {
        setNoteDrafts(prev => ({ ...prev, [playerSessionId]: "" }));
        await fetchSessions();
      } else {
        console.error("Update failed:", res?.message);
      }
    } catch (err) {
      console.error("Update error:", err);
    } finally {
      setLoading(false);
    }
  }

  function handleNoteChange(playerSessionId, value) {
    setNoteDrafts(prev => ({ ...prev, [playerSessionId]: value }));
  }

  // ── Calendar data ──
  const weeks = useMemo(() => getMonthGrid(currentMonth), [currentMonth]);
  const sessionsByDate = useMemo(() => {
    const map = {};
    sessions.forEach(s => {
      const key = String(s.date).slice(0, 10);
      (map[key] ||= []).push(s);
    });
    return map;
  }, [sessions]);
  const todayKey = toDateKey(new Date());
  const monthLabel = currentMonth.toLocaleDateString("en-ZA", { month: "long", year: "numeric" });

  function goToMonth(delta) {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  }

  function sessionCompletion(sessionId) {
    const ps = playerSessions.filter(p => p.sessionId === sessionId);
    const completed = ps.filter(p => p.status === "Completed").length;
    return { completed, total: ps.length };
  }

  const selectedSession = sessions.find(s => s.id === selectedSessionId) || null;
  const selectedSessionDrills = selectedSession
    ? selectedSession.drillIds.map(id => drills.find(d => d.id === id)).filter(Boolean)
    : [];
  const selectedRoster = selectedSession
    ? playerSessions.filter(ps => ps.sessionId === selectedSession.id)
    : [];

  return (
    <AppLayout role="coach" title="Training Schedule">
      <div className="flex flex-col gap-6">
        {/* Header */}
        <section className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" onClick={() => goToMonth(-1)}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-lg font-semibold min-w-[180px] text-center">{monthLabel}</h2>
            <Button variant="outline" size="icon" onClick={() => goToMonth(1)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1))}
            >
              Today
            </Button>
          </div>
          {!showForm && (
            <Button onClick={() => setShowForm(true)}>
              <Plus className="w-4 h-4 mr-2" /> Schedule Session
            </Button>
          )}
        </section>

        {/* New Session Form */}
        {showForm && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>New Session</CardTitle>
                <button type="button" onClick={() => setShowForm(false)}>
                  <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                </button>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {errors.general && (
                  <p className="text-sm text-destructive">{errors.general}</p>
                )}
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Date<span className="text-destructive ml-0.5">*</span></Label>
                    <Input
                      type="date"
                      value={form.date}
                      onChange={(e) => setForm(p => ({ ...p, date: e.target.value }))}
                    />
                    {errors.date && <p className="text-sm text-destructive">{errors.date}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Title<span className="text-destructive ml-0.5">*</span></Label>
                    <Input
                      placeholder="e.g. Finishing and attacking movement"
                      value={form.title}
                      onChange={(e) => setForm(p => ({ ...p, title: e.target.value }))}
                    />
                    {errors.title && <p className="text-sm text-destructive">{errors.title}</p>}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Drills<span className="text-destructive ml-0.5">*</span></Label>
                  <div className="flex flex-wrap gap-2">
                    {drills.map(d => (
                      <button
                        type="button"
                        key={d.id}
                        onClick={() => toggleDrill(d.id)}
                        className={`px-3 py-1.5 text-sm border transition-colors ${
                          selectedDrillIds.includes(d.id)
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        {d.drillName}
                      </button>
                    ))}
                  </div>
                  {errors.drills && <p className="text-sm text-destructive">{errors.drills}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>Roster<span className="text-destructive ml-0.5">*</span></Label>
                  <div className="flex flex-wrap gap-2">
                    {roster.map(p => (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => togglePlayer(p.id)}
                        className={`px-3 py-1.5 text-sm border transition-colors ${
                          selectedPlayerIds.includes(p.id)
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-muted/40"
                        }`}
                      >
                        {p.name}
                      </button>
                    ))}
                  </div>
                  {errors.players && <p className="text-sm text-destructive">{errors.players}</p>}
                </div>

                <div className="space-y-1.5">
                  <Label>Notes</Label>
                  <Textarea
                    rows={2}
                    placeholder="Anything the squad should know ahead of this session..."
                    value={form.notes}
                    onChange={(e) => setForm(p => ({ ...p, notes: e.target.value }))}
                  />
                </div>

                <div className="flex justify-end gap-3">
                  <Button variant="outline" type="button" onClick={() => setShowForm(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={loading}>
                    {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    Schedule Session
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {error && <p className="text-sm text-destructive">{error}</p>}

        {/* Calendar */}
        <Card className="flex flex-col flex-1 min-h-[620px]">
          <CardContent className="flex flex-col flex-1 p-0">
            <div className="grid grid-cols-7 border-b border-border">
              {WEEKDAY_LABELS.map(label => (
                <div
                  key={label}
                  className="py-2 text-xs font-semibold tracking-wide text-center uppercase text-muted-foreground"
                >
                  {label}
                </div>
              ))}
            </div>

            <div className="flex flex-col flex-1">
              {weeks.map((week, wi) => (
                <div key={wi} className="grid flex-1 grid-cols-7 min-h-[100px]">
                  {week.map(({ date, inMonth }) => {
                    const key = toDateKey(date);
                    const daySessions = sessionsByDate[key] || [];
                    const isToday = key === todayKey;

                    return (
                      <div
                        key={key}
                        className={`border-b border-r border-border p-1.5 flex flex-col gap-1 overflow-hidden ${
                          inMonth ? "" : "bg-muted/20"
                        }`}
                      >
                        <span
                          className={`text-xs font-medium w-5 h-5 flex items-center justify-center rounded-full ${
                            isToday
                              ? "bg-primary text-primary-foreground"
                              : inMonth
                              ? "text-foreground"
                              : "text-muted-foreground"
                          }`}
                        >
                          {date.getDate()}
                        </span>

                        <div className="flex flex-col flex-1 gap-1 overflow-hidden">
                          {daySessions.slice(0, MAX_SESSIONS_PER_CELL).map(s => {
                            const { completed, total } = sessionCompletion(s.id);
                            const allDone = total > 0 && completed === total;
                            const isSelected = selectedSessionId === s.id;
                            return (
                              <button
                                key={s.id}
                                type="button"
                                onClick={() => setSelectedSessionId(s.id)}
                                title={s.title}
                                className={`text-left text-[11px] leading-tight px-1.5 py-1 border truncate transition-colors ${
                                  isSelected
                                    ? "border-primary bg-primary/10 text-primary"
                                    : allDone
                                    ? "border-border bg-primary/5 hover:bg-primary/10"
                                    : "border-border hover:bg-muted/40"
                                }`}
                              >
                                {s.title}
                              </button>
                            );
                          })}
                          {daySessions.length > MAX_SESSIONS_PER_CELL && (
                            <span className="text-[10px] text-muted-foreground px-1.5">
                              +{daySessions.length - MAX_SESSIONS_PER_CELL} more
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Session Detail */}
        {!selectedSession ? (
          <p className="text-sm text-center text-muted-foreground">
            Select a session on the calendar to view details, add notes, or mark it complete.
          </p>
        ) : (
          <Card>
            <CardHeader>
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <CardTitle>{selectedSession.title}</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {new Date(selectedSession.date).toLocaleDateString("en-ZA", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {selectedSessionDrills.map(d => (
                      <Badge key={d.id} variant="outline">{d.drillName}</Badge>
                    ))}
                  </div>
                </div>
                <button type="button" onClick={() => setSelectedSessionId(null)}>
                  <X className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedSession.notes && (
                <p className="text-sm text-muted-foreground">{selectedSession.notes}</p>
              )}
              <div className="space-y-3">
                {selectedRoster.map(ps => {
                  const player = roster.find(p => p.id === ps.playerId);
                  return (
                    <div key={ps.id} className="p-3 space-y-2 border border-border">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium">{ps.playerName || player?.name || "Player"}</p>
                        <Badge variant={STATUS_VARIANT[ps.status] || "outline"}>
                          {ps.status}
                        </Badge>
                      </div>
                      {ps.coachNotes && !noteDrafts[ps.id] && (
                        <p className="text-xs text-muted-foreground">
                          Note: {ps.coachNotes}
                        </p>
                      )}
                      <Textarea
                        rows={1}
                        placeholder="Add a note for this player..."
                        value={noteDrafts[ps.id] ?? ps.coachNotes ?? ""}
                        onChange={e => handleNoteChange(ps.id, e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => saveNote(ps.id, "Completed")}
                          disabled={loading}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Mark Completed
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => saveNote(ps.id, "Missed")}
                          disabled={loading}
                        >
                          <XCircle className="w-3.5 h-3.5 mr-1.5" /> Mark Missed
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => saveNote(ps.id, "Scheduled")}
                          disabled={loading}
                        >
                          <Clock className="w-3.5 h-3.5 mr-1.5" /> Reset
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </AppLayout>
  );
}
