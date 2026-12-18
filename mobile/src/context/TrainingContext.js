import { createContext, useContext, useState } from "react";

/**
 * TrainingContext
 * ──────────────────────────────────────────────────────────────────────────
 * Frontend-only, in-memory mock data for TrainingScreen.js and
 * ProgressScreen.js. No backend call, no AsyncStorage persistence (mirrors
 * how AuthContext.js is written here — plain useState).
 *
 * All coach-side actions (scheduling sessions, marking complete, adding
 * checkpoints/recommendations) happen on the web app in this feature pass —
 * this mobile context is read-mostly for the player. Data shape mirrors
 * web's TrainingDataContext.jsx so the same mock players/sessions line up
 * across both apps during a demo.
 */

const TrainingContext = createContext(null);

const DRILLS = [
  {
    id: 1,
    drillName: "Rondo Possession Circle",
    drillCategory: "Technical",
    duration: 25,
    coachingTips:
      "Encourage one-touch passing once the group is comfortable. Rotate defenders every 3 minutes so fatigue doesn't skew intensity.",
  },
  {
    id: 2,
    drillName: "Defensive Transition Drill",
    drillCategory: "Tactical",
    duration: 30,
    coachingTips:
      "Watch the first pass out of defence — that's usually where transitions break down. Freeze the drill to correct shape when needed.",
  },
  {
    id: 3,
    drillName: "Crossing and Finishing",
    drillCategory: "Technical",
    duration: 35,
    coachingTips:
      "Vary delivery height and pace so finishers aren't just grooving one type of contact. Praise good movement even without a goal.",
  },
  {
    id: 4,
    drillName: "Sprint and Recovery Intervals",
    drillCategory: "Physical",
    duration: 45,
    coachingTips:
      "Full recovery between reps matters more than volume — quality sprints only. Stop the drill if form breaks down.",
  },
  {
    id: 5,
    drillName: "Dribbling Through Gates",
    drillCategory: "Technical",
    duration: 20,
    coachingTips:
      "Insist on close control at speed, not just completing the course. Weak-foot reps count double.",
  },
  {
    id: 6,
    drillName: "Goalkeeper Distribution Drill",
    drillCategory: "Goalkeeping",
    duration: 20,
    coachingTips:
      "Simulate real match pressure by adding a passive presser after the first few reps.",
  },
];

const SESSIONS = [
  {
    id: 1,
    date: "2026-08-04",
    title: "Finishing and attacking movement",
    drillIds: [1, 3],
    notes: "Focus on movement into the box before the cross arrives.",
  },
  {
    id: 2,
    date: "2026-08-06",
    title: "Sprint endurance and agility",
    drillIds: [4],
    notes: "",
  },
  {
    id: 3,
    date: "2026-08-11",
    title: "First touch and possession",
    drillIds: [1, 5],
    notes: "",
  },
];

// playerId 1 = Sipho Dlamini (matches web's mockPlayers / MatchDataContext seed)
const PLAYER_SESSIONS = [
  {
    id: 1,
    sessionId: 1,
    playerId: 1,
    status: "Completed",
    completedAt: "2026-08-04T17:15:00.000Z",
    coachNotes:
      "Sharp finishing today, two clean strikes from the edge of the box.",
  },
  {
    id: 4,
    sessionId: 2,
    playerId: 1,
    status: "Completed",
    completedAt: "2026-08-06T16:00:00.000Z",
    coachNotes: "",
  },
  {
    id: 7,
    sessionId: 3,
    playerId: 1,
    status: "Scheduled",
    completedAt: null,
    coachNotes: "",
  },
];

const CHECKPOINTS = [
  {
    id: 1,
    playerId: 1,
    title: "Master weak-foot finishing inside the box",
    category: "Technical",
    description:
      "Score with the weak foot from inside the box in at least 3 separate training sessions.",
    targetDate: "2026-09-15",
    status: "In Progress",
    achievedAt: null,
  },
  {
    id: 2,
    playerId: 1,
    title: "Complete pre-season fitness benchmark",
    category: "Physical",
    description:
      "Hit the squad's minimum sprint/endurance benchmark set at pre-season testing.",
    targetDate: "2026-08-20",
    status: "Achieved",
    achievedAt: "2026-08-06T00:00:00.000Z",
  },
];

const PLAYER_RECOMMENDATIONS = [
  {
    id: 1,
    playerId: 1,
    drillId: 3,
    recommendation:
      "Two sessions per week on crossing and finishing to develop the attacking threat.",
    priorityLevel: "Medium",
    focusArea: "Crossing accuracy and box movement",
    status: "Pending",
  },
];

// Mirrors the `developmentprogress` table — same shape/data as web's
// TrainingDataContext.jsx seed, for the same player (id 1).
const DEVELOPMENT_SCORES = [
  {
    id: 1,
    playerId: 1,
    progressDate: "2026-07-01T00:00:00.000Z",
    technicalScore: 82,
    tacticalScore: 70,
    physicalScore: 78,
    mentalScore: 75,
    progressNote: "Strong finishing, needs tactical positioning work.",
  },
  {
    id: 2,
    playerId: 1,
    progressDate: "2026-08-01T00:00:00.000Z",
    technicalScore: 85,
    tacticalScore: 74,
    physicalScore: 80,
    mentalScore: 77,
    progressNote: "Good progress on movement off the ball.",
  },
];

export function TrainingProvider({ children }) {
  const [drills] = useState(DRILLS);
  const [sessions] = useState(SESSIONS);
  const [playerSessions] = useState(PLAYER_SESSIONS);
  const [checkpoints] = useState(CHECKPOINTS);
  const [playerRecommendations] = useState(PLAYER_RECOMMENDATIONS);
  const [developmentScores] = useState(DEVELOPMENT_SCORES);

  function getSessionsForPlayer(playerId) {
    return playerSessions
      .filter((ps) => ps.playerId === playerId)
      .map((ps) => {
        const session = sessions.find((s) => s.id === ps.sessionId);
        const sessionDrills = (session?.drillIds || [])
          .map((id) => drills.find((d) => d.id === id))
          .filter(Boolean);
        return { ...ps, session, drills: sessionDrills };
      });
  }

  function getCheckpointsForPlayer(playerId) {
    return checkpoints.filter((c) => c.playerId === playerId);
  }

  function getRecommendationsForPlayer(playerId) {
    return playerRecommendations
      .filter((r) => r.playerId === playerId)
      .map((r) => ({ ...r, drill: drills.find((d) => d.id === r.drillId) }));
  }

  function getProgressForPlayer(playerId) {
    const mySessions = playerSessions.filter((ps) => ps.playerId === playerId);
    const myCheckpoints = checkpoints.filter((c) => c.playerId === playerId);
    const myRecs = playerRecommendations.filter((r) => r.playerId === playerId);

    const attendance = mySessions.length
      ? Math.round(
          (mySessions.filter((s) => s.status === "Completed").length /
            mySessions.length) *
            100,
        )
      : 0;
    const checkpointRate = myCheckpoints.length
      ? Math.round(
          (myCheckpoints.filter((c) => c.status === "Achieved").length /
            myCheckpoints.length) *
            100,
        )
      : 0;
    const drillRate = myRecs.length
      ? Math.round(
          (myRecs.filter((r) => r.status === "Completed").length /
            myRecs.length) *
            100,
        )
      : 0;

    return { attendance, checkpointRate, drillRate };
  }

  function getDevelopmentScoresForPlayer(playerId) {
    return developmentScores
      .filter((s) => s.playerId === playerId)
      .sort((a, b) => new Date(a.progressDate) - new Date(b.progressDate));
  }

  const value = {
    drills,
    sessions,
    checkpoints,
    playerRecommendations,
    developmentScores,
    getSessionsForPlayer,
    getCheckpointsForPlayer,
    getRecommendationsForPlayer,
    getProgressForPlayer,
    getDevelopmentScoresForPlayer,
  };

  return (
    <TrainingContext.Provider value={value}>
      {children}
    </TrainingContext.Provider>
  );
}

export function useTraining() {
  const ctx = useContext(TrainingContext);
  if (!ctx) throw new Error("useTraining must be used inside TrainingProvider");
  return ctx;
}
