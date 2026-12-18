import { createContext, useContext, useState } from "react";

/**
 * MatchContext
 * ──────────────────────────────────────────────────────────────────────────
 * Frontend-only mock match + per-match player feedback, for FeedbackScreen.js.
 * Feedback is one entry per (match, player) — a coach edits it in place on
 * MatchResults.jsx (web), it doesn't accumulate as a log. Mirrors the same
 * demo matches used on web for the same player (id 1, Sipho Dlamini) so the
 * story is consistent across both apps.
 */

const MatchContext = createContext(null);

const MATCHES = [
  { id: 1, date: "2026-05-12", opponent: "City Academy", ourGoals: 3, theirGoals: 1, competition: "Gauteng Development League" },
  { id: 2, date: "2026-05-05", opponent: "Northern Stars", ourGoals: 2, theirGoals: 2, competition: "Gauteng Development League" },
  { id: 3, date: "2026-04-28", opponent: "Cape United", ourGoals: 1, theirGoals: 2, competition: "Friendly" },
];

// One feedback entry per (matchId, playerId) — matches web's model of a
// single editable `feedback` field on each match's player row.
const MATCH_FEEDBACK = [
  {
    id: 1, matchId: 1, playerId: 1,
    feedbackText: "Excellent movement in the box, two clean finishes today. Work on linking play with the midfield when we're building from the back.",
    createdAt: "2026-05-12T18:00:00.000Z",
  },
  {
    id: 2, matchId: 2, playerId: 1,
    feedbackText: "Good energy but positioning dropped off after the equaliser. Let's review the video before Thursday's session.",
    createdAt: "2026-05-05T18:00:00.000Z",
  },
];

export function MatchProvider({ children }) {
  const [matches] = useState(MATCHES);
  const [feedback] = useState(MATCH_FEEDBACK);

  function getFeedbackForPlayer(playerId) {
    return matches
      .map((match) => ({
        match,
        feedback: feedback.find((f) => f.matchId === match.id && f.playerId === playerId) || null,
      }))
      .sort((a, b) => new Date(b.match.date) - new Date(a.match.date));
  }

  const value = { matches, feedback, getFeedbackForPlayer };

  return <MatchContext.Provider value={value}>{children}</MatchContext.Provider>;
}

export function useMatches() {
  const ctx = useContext(MatchContext);
  if (!ctx) throw new Error("useMatches must be used inside MatchProvider");
  return ctx;
}