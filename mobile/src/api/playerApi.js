// src/api/playerApi.js
import { get } from "./client";

export const playerApi = {
  getDashboardStats: (token) => get("/api/players/dashboard-stats", token),

 getTrainingRecommendations: (token) => get("/api/players/training-recommendations", token),

  getTrainingSessions: (token) => get("/api/players/training-sessions", token),

  updateTrainingStatus: (sessionId, status, token) => 
    get(`/api/players/training-sessions/${sessionId}/status?status=${status}`, token),

  getStrengths: (token, playerId = '') => {
    const endpoint = playerId ? `/api/players/${playerId}/strengths` : `/api/players/strengths`;
    return get(endpoint, token);
  },
  
  getPerformanceMetrics: (token, playerId = '') => {
    const endpoint = playerId ? `/api/players/${playerId}/performance-metrics` : `/api/players/performance-metrics`;
    return get(endpoint, token);
  },


    getPlayerMatches: (token) => get("/api/players/matches", token),

    getProfile: (token) => get("/api/players/me", token)

};