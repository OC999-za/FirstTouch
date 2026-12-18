/**
 * Player API functions.
 * Each function returns a Promise.
 * Pages can swap mock data for these calls when the backend is ready.
 */
import { api } from "./client";

export const playersApi = {
  /** Get all players (optionally filter by query params) */
  getAll: (params) => {
    const qs = params ? "?" + new URLSearchParams(params).toString() : "";
    return api.get(`/players${qs}`);
  },

  /** Get a single player by id */
  getById: (id) => api.get(`/players/${id}`),

  /** Register a new player (coach only) */
  register: (playerData) => api.post("/players/register", playerData),

  /** Update player profile */
  update: (id, updates) => api.patch(`/players/${id}`, updates),

   search: (filters = {}, limit = 20, offset = 0) => {
        const params = new URLSearchParams({
            ...filters,
            limit,
            offset,
        });
        return api.get(`/players/search?${params}`);
    },
    getAllForRanking:() =>  api.get("/players/ranking"),
    getAvailable: (limit = 50) => api.get(`/players/public?limit=${limit}`),

    getProfile: (playerId) => api.get(`/players/${playerId}/profile`),

    getMyPlayer: () => api.get("/players/me"),
      updateProfile: (playerId, data) => api.put(`/players/${playerId}/profile`, data),

      getTeams: () => api.get("/teams/all"),

      getStats: (playerId) => api.get(`/players/${playerId}/stats`),

      getPlayerNotes: (playerId) => api.get(`/players/${playerId}/notes`),

  savePlayerNote: (playerId, note) => api.post(`/players/${playerId}/notes`, { note }),

// ── Get performance metrics (optionally for a specific player) ──
getPerformanceMetrics: (playerId) => 
  api.get(`/players/performance-metrics${playerId ? `?playerId=${playerId}` : ''}`),

};
