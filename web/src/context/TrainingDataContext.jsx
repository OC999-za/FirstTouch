import { createContext, useContext, useEffect, useState } from "react";

/**
 * TrainingDataContext
 * ──────────────────────────────────────────────────────────────────────────
 * Frontend-only data layer for the training/development feature set — no
 * backend involved yet. Same pattern as MatchDataContext: centralised state
 * + localStorage persistence, so a coach marking a session complete or
 * adding a checkpoint is immediately reflected on the player's read-only
 * pages, and survives a page refresh.
 *
 * Entities (mirrors the intended DB shape discussed, ahead of any real
 * backend): trainingDrills, trainingSessions (a session can include several
 * drills), playerTrainingSessions (per-player attendance/completion +
 * coach notes for a session), playerCheckpoints (coach-defined milestones),
 * playerTrainingRecommendations, teamTrainingRecommendations.
 *
 * Session status is deliberately simple: Scheduled -> Completed -> Missed.
 * No "In Progress" — a coach marks it after the fact, not live.
 */

const TrainingDataContext = createContext(null);

const STORAGE_KEY = "firsttouch_trainingdata_v1";

// ── Seed data ────────────────────────────────────────────────────────────

const SEED_DRILLS = [
  {
    id: 1,
    drillName: "Rondo Possession Circle",
    drillCategory: "Technical",
    targetSkill: "Ball retention and quick passing",
    description: "Players form a circle to maintain possession against two defenders. Focus: quick passes under pressure.",
    difficultyLevel: "Intermediate",
    targetPosition: "All",
    duration: 25,
    equipmentNeeded: "Cones, bibs, 1 ball per pair",
    coachingTips: "Encourage one-touch passing once the group is comfortable. Rotate defenders every 3 minutes so fatigue doesn't skew intensity.",
  },
  {
    id: 2,
    drillName: "Defensive Transition Drill",
    drillCategory: "Tactical",
    targetSkill: "Pressing and defensive shape",
    description: "Team defends deep and transitions quickly to counter-attack on goalkeeper's release.",
    difficultyLevel: "Advanced",
    targetPosition: "Defenders",
    duration: 30,
    equipmentNeeded: "Bibs, cones, 2 full-size goals",
    coachingTips: "Watch the first pass out of defence — that's usually where transitions break down. Freeze the drill to correct shape when needed.",
  },
  {
    id: 3,
    drillName: "Crossing and Finishing",
    drillCategory: "Technical",
    targetSkill: "Crossing accuracy and finishing",
    description: "Wingers deliver crosses from wide areas while strikers and midfielders attack the box.",
    difficultyLevel: "Intermediate",
    targetPosition: "Forwards",
    duration: 35,
    equipmentNeeded: "Cones, crossing flags, 3 balls, 1 goal",
    coachingTips: "Vary delivery height and pace so finishers aren't just grooving one type of contact. Praise good movement even without a goal.",
  },
  {
    id: 4,
    drillName: "Sprint and Recovery Intervals",
    drillCategory: "Physical",
    targetSkill: "Speed endurance and stamina",
    description: "High-intensity sprint intervals alternating between 80% and 100% effort across 30m.",
    difficultyLevel: "Intermediate",
    targetPosition: "All",
    duration: 45,
    equipmentNeeded: "Cones, stopwatch, agility poles",
    coachingTips: "Full recovery between reps matters more than volume — quality sprints only. Stop the drill if form breaks down.",
  },
  {
    id: 5,
    drillName: "Dribbling Through Gates",
    drillCategory: "Technical",
    targetSkill: "Dribbling at pace through tight spaces",
    description: "Players dribble at pace through a series of cone gates with both feet.",
    difficultyLevel: "Beginner",
    targetPosition: "Wingers",
    duration: 20,
    equipmentNeeded: "20 cones in gate pairs, 2 balls",
    coachingTips: "Insist on close control at speed, not just completing the course. Weak-foot reps count double.",
  },
  {
    id: 6,
    drillName: "Goalkeeper Distribution Drill",
    drillCategory: "Goalkeeping",
    targetSkill: "Distribution and ball-playing from back",
    description: "Goalkeeper distributes with feet and hands to outfield players in varied game scenarios.",
    difficultyLevel: "Beginner",
    targetPosition: "Goalkeeper",
    duration: 20,
    equipmentNeeded: "Goalkeeper gloves, balls, cones",
    coachingTips: "Simulate real match pressure by adding a passive presser after the first few reps.",
  },
];

const SEED_SESSIONS = [
  {
    id: 1,
    date: "2026-08-04",
    title: "Finishing and attacking movement",
    teamId: 1,
    drillIds: [1, 3],
    notes: "Focus on movement into the box before the cross arrives.",
  },
  {
    id: 2,
    date: "2026-08-06",
    title: "Sprint endurance and agility",
    teamId: 1,
    drillIds: [4],
    notes: "",
  },
  {
    id: 3,
    date: "2026-08-11",
    title: "First touch and possession",
    teamId: 1,
    drillIds: [1, 5],
    notes: "",
  },
];

// PlayerIDs match src/data/mockPlayers.js
const SEED_PLAYER_SESSIONS = [
  { id: 1, sessionId: 1, playerId: 1, status: "Completed", completedAt: "2026-08-04T17:15:00.000Z", coachNotes: "Sharp finishing today, two clean strikes from the edge of the box." },
  { id: 2, sessionId: 1, playerId: 2, status: "Completed", completedAt: "2026-08-04T17:15:00.000Z", coachNotes: "" },
  { id: 3, sessionId: 1, playerId: 3, status: "Missed", completedAt: null, coachNotes: "Unwell, sent home before the session started." },
  { id: 4, sessionId: 2, playerId: 1, status: "Completed", completedAt: "2026-08-06T16:00:00.000Z", coachNotes: "" },
  { id: 5, sessionId: 2, playerId: 2, status: "Scheduled", completedAt: null, coachNotes: "" },
  { id: 6, sessionId: 2, playerId: 3, status: "Scheduled", completedAt: null, coachNotes: "" },
  { id: 7, sessionId: 3, playerId: 1, status: "Scheduled", completedAt: null, coachNotes: "" },
  { id: 8, sessionId: 3, playerId: 2, status: "Scheduled", completedAt: null, coachNotes: "" },
  { id: 9, sessionId: 3, playerId: 3, status: "Scheduled", completedAt: null, coachNotes: "" },
];

const SEED_CHECKPOINTS = [
  {
    id: 1,
    playerId: 1,
    coachId: 1,
    title: "Master weak-foot finishing inside the box",
    category: "Technical",
    description: "Score with the weak foot from inside the box in at least 3 separate training sessions.",
    targetDate: "2026-09-15",
    status: "In Progress",
    achievedAt: null,
    linkedDrillId: 3,
  },
  {
    id: 2,
    playerId: 1,
    coachId: 1,
    title: "Complete pre-season fitness benchmark",
    category: "Physical",
    description: "Hit the squad's minimum sprint/endurance benchmark set at pre-season testing.",
    targetDate: "2026-08-20",
    status: "Achieved",
    achievedAt: "2026-08-06T00:00:00.000Z",
    linkedDrillId: 4,
  },
  {
    id: 3,
    playerId: 2,
    coachId: 1,
    title: "Read pressing triggers consistently",
    category: "Tactical",
    description: "Demonstrate correct pressing triggers in match situations without needing a reminder from the bench.",
    targetDate: "2026-09-30",
    status: "Not Started",
    achievedAt: null,
    linkedDrillId: 2,
  },
];

const SEED_PLAYER_RECOMMENDATIONS = [
  {
    id: 1,
    playerId: 1,
    drillId: 3,
    recommendation: "Two sessions per week on crossing and finishing to develop the attacking threat.",
    priorityLevel: "Medium",
    focusArea: "Crossing accuracy and box movement",
    status: "Pending",
    createdAt: "2026-08-01T00:00:00.000Z",
  },
  {
    id: 2,
    playerId: 2,
    drillId: 2,
    recommendation: "Full squad shape work every Monday to maintain defensive organisation.",
    priorityLevel: "High",
    focusArea: "Organisation and communication",
    status: "Pending",
    createdAt: "2026-08-01T00:00:00.000Z",
  },
];

const SEED_TEAM_RECOMMENDATIONS = [
  {
    id: 1,
    teamId: 1,
    drillId: 1,
    recommendation: "Team should run rondo possession work as a group warm-up every session.",
    priorityLevel: "Critical",
    focusArea: "Pressing triggers and compactness",
    createdAt: "2026-08-01T00:00:00.000Z",
  },
];

// Mirrors the `developmentprogress` table: periodic coach-entered scores
// per player. Multiple entries per player over time = the trend used on
// Progress.jsx; the most recent entry per player is "current" and is what
// the recommendation engine reads to find each player's weakest category.
const SEED_DEVELOPMENT_SCORES = [
  { id: 1, playerId: 1, recordedByCoach: 1, progressDate: "2026-07-01T00:00:00.000Z", technicalScore: 82, tacticalScore: 70, physicalScore: 78, mentalScore: 75, progressNote: "Strong finishing, needs tactical positioning work." },
  { id: 2, playerId: 1, recordedByCoach: 1, progressDate: "2026-08-01T00:00:00.000Z", technicalScore: 85, tacticalScore: 74, physicalScore: 80, mentalScore: 77, progressNote: "Good progress on movement off the ball." },
  { id: 3, playerId: 2, recordedByCoach: 1, progressDate: "2026-07-01T00:00:00.000Z", technicalScore: 80, tacticalScore: 65, physicalScore: 72, mentalScore: 74, progressNote: "Passing range strong, defensive shape needs work." },
  { id: 4, playerId: 2, recordedByCoach: 1, progressDate: "2026-08-01T00:00:00.000Z", technicalScore: 81, tacticalScore: 69, physicalScore: 73, mentalScore: 76, progressNote: "Improving pressing triggers." },
  { id: 5, playerId: 3, recordedByCoach: 1, progressDate: "2026-08-01T00:00:00.000Z", technicalScore: 68, tacticalScore: 74, physicalScore: 83, mentalScore: 71, progressNote: "Physically dominant, technical work still developing." },
];

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.drills && parsed.sessions && parsed.playerSessions && parsed.developmentScores) {
        return parsed;
      }
    }
  } catch {
    // fall through to seed data
  }
  return {
    drills: SEED_DRILLS,
    sessions: SEED_SESSIONS,
    playerSessions: SEED_PLAYER_SESSIONS,
    checkpoints: SEED_CHECKPOINTS,
    playerRecommendations: SEED_PLAYER_RECOMMENDATIONS,
    teamRecommendations: SEED_TEAM_RECOMMENDATIONS,
    developmentScores: SEED_DEVELOPMENT_SCORES,
  };
}

export function TrainingDataProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full/unavailable — state still works for this session
    }
  }, [state]);

  // ── Drills ───────────────────────────────────────────────────────────
  function addDrill(drill) {
    const id = Date.now();
    setState((prev) => ({ ...prev, drills: [...prev.drills, { id, ...drill }] }));
    return id;
  }

  function editDrill(id, updates) {
    setState((prev) => ({
      ...prev,
      drills: prev.drills.map((d) => (d.id === id ? { ...d, ...updates } : d)),
    }));
  }

  function deleteDrill(id) {
    setState((prev) => ({ ...prev, drills: prev.drills.filter((d) => d.id !== id) }));
  }

  // ── Sessions ─────────────────────────────────────────────────────────
  function addSession(session, playerIds) {
    const sessionId = Date.now();
    const newPlayerSessions = playerIds.map((playerId, i) => ({
      id: sessionId + i + 1,
      sessionId,
      playerId,
      status: "Scheduled",
      completedAt: null,
      coachNotes: "",
    }));
    setState((prev) => ({
      ...prev,
      sessions: [...prev.sessions, { id: sessionId, ...session }],
      playerSessions: [...prev.playerSessions, ...newPlayerSessions],
    }));
    return sessionId;
  }

  function editSession(id, updates) {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s)),
    }));
  }

  function deleteSession(id) {
    setState((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== id),
      playerSessions: prev.playerSessions.filter((ps) => ps.sessionId !== id),
    }));
  }

  // ── Player <-> session status (attendance/completion) ───────────────
  function setPlayerSessionStatus(playerSessionId, status, coachNotes) {
    setState((prev) => ({
      ...prev,
      playerSessions: prev.playerSessions.map((ps) =>
        ps.id === playerSessionId
          ? {
              ...ps,
              status,
              completedAt: status === "Completed" ? new Date().toISOString() : ps.completedAt,
              coachNotes: coachNotes !== undefined ? coachNotes : ps.coachNotes,
            }
          : ps
      ),
    }));
  }

  // ── Checkpoints ──────────────────────────────────────────────────────
  function addCheckpoint(checkpoint) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      checkpoints: [...prev.checkpoints, { id, status: "Not Started", achievedAt: null, ...checkpoint }],
    }));
    return id;
  }

  function setCheckpointStatus(id, status) {
    setState((prev) => ({
      ...prev,
      checkpoints: prev.checkpoints.map((c) =>
        c.id === id
          ? { ...c, status, achievedAt: status === "Achieved" ? new Date().toISOString() : c.achievedAt }
          : c
      ),
    }));
  }

  function deleteCheckpoint(id) {
    setState((prev) => ({ ...prev, checkpoints: prev.checkpoints.filter((c) => c.id !== id) }));
  }

  // ── Recommendations ──────────────────────────────────────────────────
  function addPlayerRecommendation(rec) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      playerRecommendations: [
        ...prev.playerRecommendations,
        { id, status: "Pending", createdAt: new Date().toISOString(), ...rec },
      ],
    }));
    return id;
  }

  function addTeamRecommendation(rec) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      teamRecommendations: [
        ...prev.teamRecommendations,
        { id, createdAt: new Date().toISOString(), ...rec },
      ],
    }));
    return id;
  }

  function setPlayerRecommendationStatus(id, status) {
    setState((prev) => ({
      ...prev,
      playerRecommendations: prev.playerRecommendations.map((r) =>
        r.id === id ? { ...r, status } : r
      ),
    }));
  }

  // ── Development scores ───────────────────────────────────────────────
  function addDevelopmentScore(entry) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      developmentScores: [
        ...prev.developmentScores,
        { id, recordedByCoach: 1, progressDate: new Date().toISOString(), ...entry },
      ],
    }));
    return id;
  }

  const value = {
    drills: state.drills,
    sessions: state.sessions,
    playerSessions: state.playerSessions,
    checkpoints: state.checkpoints,
    playerRecommendations: state.playerRecommendations,
    teamRecommendations: state.teamRecommendations,
    developmentScores: state.developmentScores,
    addDrill, editDrill, deleteDrill,
    addSession, editSession, deleteSession,
    setPlayerSessionStatus,
    addCheckpoint, setCheckpointStatus, deleteCheckpoint,
    addPlayerRecommendation, addTeamRecommendation, setPlayerRecommendationStatus,
    addDevelopmentScore,
  };

  return <TrainingDataContext.Provider value={value}>{children}</TrainingDataContext.Provider>;
}

export function useTrainingData() {
  const ctx = useContext(TrainingDataContext);
  if (!ctx) throw new Error("useTrainingData must be used inside TrainingDataProvider");
  return ctx;
}