import { createContext, useContext, useEffect, useState } from "react";
import { mockMatchVideos, mockPlayerHighlights } from "@/data/mockVideos";

/**
 * MatchDataContext
 * ──────────────────────────────────────────────────────────────────────────
 * Single source of truth for match results, full-match videos, and player
 * highlights, shared between the Coach (MatchResults), Admin (approvals),
 * and the shared PlayerProfile / MatchPerformance pages.
 *
 * Why this exists: MatchResults.jsx previously kept matches/videos in its
 * own `useState`, seeded from mock data. Because that state lived only
 * inside that one component, nothing recorded there ever showed up on
 * PlayerProfile.jsx, MatchPerformance.jsx, or the admin approval views —
 * it looked like "nothing was saving". Lifting the state up here and
 * persisting it to localStorage fixes that: any match/video/highlight
 * created anywhere is immediately visible everywhere else, and survives
 * a page refresh (until a real backend endpoint exists to replace this).
 *
 * Status model:
 *  - Every match RECORD has its own status: pending_approval | approved | rejected.
 *    Approving/rejecting a video or highlight tied to a match does NOT
 *    approve the match record itself — the two are independent.
 *  - Every video (match footage) and every highlight (player clip) has its
 *    own INDIVIDUAL status too, and is approved/rejected separately.
 *  - Editing a video/highlight that was already approved or rejected resets
 *    it to pending_approval and raises a fresh admin notification, since
 *    the content changed and needs re-review.
 */

const MatchDataContext = createContext(null);

const STORAGE_KEY = "firsttouch_matchdata_v1";

const SEED_MATCHES = [
  {
    id: 1,
    date: "2026-05-12",
    opponent: "City Academy",
    ourGoals: 3,
    theirGoals: 1,
    competition: "Gauteng Development League",
    venue: "Home",
    notes: "Strong first half performance. Sipho scored twice.",
    status: "approved",
    adminNote: null,
    players: [
      { name: "Sipho Dlamini", position: "FWD", minutes: 90, goals: 2, assists: 1, rating: 9.1 },
      { name: "Liam Jacobs", position: "MID", minutes: 90, goals: 1, assists: 2, rating: 8.9 },
      { name: "Thabo Molefe", position: "DEF", minutes: 90, goals: 0, assists: 0, rating: 7.8 },
      { name: "Aiden Naidoo", position: "GK", minutes: 90, goals: 0, assists: 0, rating: 8.2 },
    ],
  },
  {
    id: 2,
    date: "2026-05-05",
    opponent: "Northern Stars",
    ourGoals: 2,
    theirGoals: 2,
    competition: "Gauteng Development League",
    venue: "Away",
    notes: "Conceded late equaliser. Defensive organisation needs work.",
    status: "approved",
    adminNote: null,
    players: [
      { name: "Sipho Dlamini", position: "FWD", minutes: 85, goals: 1, assists: 0, rating: 7.4 },
      { name: "Liam Jacobs", position: "MID", minutes: 90, goals: 1, assists: 1, rating: 8.1 },
      { name: "Thabo Molefe", position: "DEF", minutes: 90, goals: 0, assists: 0, rating: 6.9 },
      { name: "Aiden Naidoo", position: "GK", minutes: 90, goals: 0, assists: 0, rating: 7.1 },
    ],
  },
  {
    id: 3,
    date: "2026-04-28",
    opponent: "Cape United",
    ourGoals: 1,
    theirGoals: 2,
    competition: "Friendly",
    venue: "Away",
    notes: "Poor second half. Focus on pressing high next session.",
    status: "pending_approval",
    adminNote: null,
    players: [
      { name: "Sipho Dlamini", position: "FWD", minutes: 76, goals: 1, assists: 0, rating: 7.2 },
      { name: "Liam Jacobs", position: "MID", minutes: 90, goals: 0, assists: 1, rating: 7.0 },
      { name: "Thabo Molefe", position: "DEF", minutes: 90, goals: 0, assists: 0, rating: 6.5 },
      { name: "Aiden Naidoo", position: "GK", minutes: 90, goals: 0, assists: 0, rating: 6.8 },
    ],
  },
];

const SEED_NOTIFICATIONS = [
  {
    id: 101,
    type: "video_upload",
    message: "Coach Mokoena uploaded a match video for vs City Academy",
    time: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    read: false,
    refId: 1,
    refType: "match_video",
  },
  {
    id: 102,
    type: "highlight_upload",
    message: "Coach Mokoena uploaded a highlight reel for Sipho Dlamini",
    time: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
    read: false,
    refId: 1,
    refType: "highlight",
  },
];

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.matches && parsed.matchVideos && parsed.playerHighlights) {
        return parsed;
      }
    }
  } catch {
    // fall through to seed data
  }
  return {
    matches: SEED_MATCHES,
    matchVideos: mockMatchVideos,
    playerHighlights: mockPlayerHighlights,
    notifications: SEED_NOTIFICATIONS,
  };
}

export function MatchDataProvider({ children }) {
  const [state, setState] = useState(loadInitialState);

  useEffect(() => {
    try {
      // localUrl values are blob: URLs tied to this session's memory and
      // become invalid after a reload, so we don't rely on them surviving —
      // everything else (status, titles, approvals) does persist.
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full/unavailable — state still works for this session
    }
  }, [state]);

  function pushNotification(notification) {
    setState((prev) => ({
      ...prev,
      notifications: [
        { id: Date.now() + Math.random(), read: false, time: new Date().toISOString(), ...notification },
        ...prev.notifications,
      ],
    }));
  }

  // ── Matches ────────────────────────────────────────────────────────────
  function addMatch(matchData) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      matches: [{ id, status: "pending_approval", adminNote: null, ...matchData }, ...prev.matches],
    }));
    pushNotification({
      type: "match_submitted",
      message: `Coach Mokoena submitted a match result vs ${matchData.opponent}`,
      refId: id,
      refType: "match",
    });
    return id;
  }

  function updateMatchPlayerStat(matchId, playerIndex, updates) {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) =>
        m.id === matchId
          ? { ...m, players: m.players.map((p, i) => (i === playerIndex ? { ...p, ...updates } : p)) }
          : m
      ),
    }));
  }

  function setMatchStatus(matchId, status, adminNote = null) {
    setState((prev) => ({
      ...prev,
      matches: prev.matches.map((m) => (m.id === matchId ? { ...m, status, adminNote } : m)),
    }));
  }

  // ── Match videos ───────────────────────────────────────────────────────
  function addMatchVideo(video) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      matchVideos: [...prev.matchVideos, { id, status: "pending_approval", adminNote: null, ...video }],
    }));
    pushNotification({
      type: "video_upload",
      message: `Coach Mokoena uploaded a match video (${video.title})`,
      refId: id,
      refType: "match_video",
    });
    return id;
  }

  function editMatchVideo(id, updates) {
    setState((prev) => ({
      ...prev,
      matchVideos: prev.matchVideos.map((v) =>
        v.id === id ? { ...v, ...updates, status: "pending_approval", adminNote: null } : v
      ),
    }));
    pushNotification({
      type: "video_update",
      message: `Coach Mokoena edited a match video (${updates.title ?? ""})`,
      refId: id,
      refType: "match_video",
    });
  }

  function deleteMatchVideo(id) {
    setState((prev) => ({ ...prev, matchVideos: prev.matchVideos.filter((v) => v.id !== id) }));
  }

  function setMatchVideoStatus(id, status, adminNote = null) {
    setState((prev) => ({
      ...prev,
      matchVideos: prev.matchVideos.map((v) => (v.id === id ? { ...v, status, adminNote } : v)),
    }));
  }

  // ── Player highlights ─────────────────────────────────────────────────
  function addPlayerHighlight(highlight) {
    const id = Date.now();
    setState((prev) => ({
      ...prev,
      playerHighlights: [...prev.playerHighlights, { id, status: "pending_approval", adminNote: null, ...highlight }],
    }));
    pushNotification({
      type: "highlight_upload",
      message: `Coach Mokoena uploaded a highlight (${highlight.title})`,
      refId: id,
      refType: "highlight",
    });
    return id;
  }

  function editPlayerHighlight(id, updates) {
    setState((prev) => ({
      ...prev,
      playerHighlights: prev.playerHighlights.map((v) =>
        v.id === id ? { ...v, ...updates, status: "pending_approval", adminNote: null } : v
      ),
    }));
    pushNotification({
      type: "highlight_update",
      message: `Coach Mokoena edited a highlight (${updates.title ?? ""})`,
      refId: id,
      refType: "highlight",
    });
  }

  function deletePlayerHighlight(id) {
    setState((prev) => ({ ...prev, playerHighlights: prev.playerHighlights.filter((v) => v.id !== id) }));
  }

  function setHighlightStatus(id, status, adminNote = null) {
    setState((prev) => ({
      ...prev,
      playerHighlights: prev.playerHighlights.map((v) => (v.id === id ? { ...v, status, adminNote } : v)),
    }));
  }

  // ── Notifications ─────────────────────────────────────────────────────
  function markNotificationRead(id) {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }

  const value = {
    matches: state.matches,
    matchVideos: state.matchVideos,
    playerHighlights: state.playerHighlights,
    notifications: state.notifications,
    addMatch,
    updateMatchPlayerStat,
    setMatchStatus,
    addMatchVideo,
    editMatchVideo,
    deleteMatchVideo,
    setMatchVideoStatus,
    addPlayerHighlight,
    editPlayerHighlight,
    deletePlayerHighlight,
    setHighlightStatus,
    markNotificationRead,
  };

  return <MatchDataContext.Provider value={value}>{children}</MatchDataContext.Provider>;
}

export function useMatchData() {
  const ctx = useContext(MatchDataContext);
  if (!ctx) throw new Error("useMatchData must be used inside MatchDataProvider");
  return ctx;
}