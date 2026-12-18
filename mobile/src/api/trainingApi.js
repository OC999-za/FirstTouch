import { get, post, put } from "./client";

export const trainingApi = {

  getMySessions: (token) => get("/api/training/my-sessions", token),


  getMyRecommendations: (token) => get("/api/training/my-recommendations", token),

  updatePlayerSession: (playerSessionId, status, coachNotes, token) =>
    put(`/api/training/player-sessions/${playerSessionId}`, { status, coachNotes }, token),

  getDrills: (token) => get("/api/training/drills", token),

  getRoster: (token) => get("/api/training/roster", token),

  getSessions: (token) => get("/api/training/sessions", token),

  createSession: (data, token) => post("/api/training/sessions", data, token),

 
  updatePlayerSessionStatus: (playerSessionId, status, coachNotes, token) =>
    put(`/api/training/player-sessions/${playerSessionId}`, { status, coachNotes }, token),
};