import { api } from './client';

const BASE = '/training';

export const trainingApi = {
  getDrills: () => api.get(`${BASE}/drills`),
  getRoster: () => api.get(`${BASE}/roster`),
  getSessions: () => api.get(`${BASE}/sessions`),
  createSession: (data) => api.post(`${BASE}/sessions`, data),
  updatePlayerSession: (playerSessionId, data) =>
    api.put(`${BASE}/player-sessions/${playerSessionId}`, data),

getPlayerSessions: (playerId) =>
  api.get(`${BASE}/player-sessions?playerId=${playerId}`),

 generatePlayerRecommendation: (playerId, note = '') =>
    api.post(`${BASE}/recommendations/generate/player`, { playerId, note }),

  /** Generate a recommendation for the whole team */
  generateTeamRecommendation: (teamId) =>
    api.post(`${BASE}/recommendations/generate/team`, { teamId }),

  /** Get all active recommendations for a player (coach view) */
  getPlayerRecommendations: (playerId) =>
    api.get(`${BASE}/recommendations/player/${playerId}`),

  /** Get all active team recommendations (coach view) */
  getTeamRecommendations: (teamId) =>
    api.get(`${BASE}/recommendations/team/${teamId}`),

  /** Update recommendation status (Active → Completed) */
  updateRecommendationStatus: (id, status) =>
    api.put(`${BASE}/recommendations/${id}/status`, { status }),

   getPlayerDevelopment: (playerId) => api.get(`${BASE}/players/${playerId}/development`),

  // ── Batch endpoints ──
getTeamDevelopment: (teamId) => api.get(`${BASE}/teams/${teamId}/development`),
getTeamPlayerRecommendations: (teamId) => api.get(`${BASE}/teams/${teamId}/recommendations/players`),
 getRosterr: () => api.get('/team/roster'),

 getCoachTeam: () => api.get('/training/coach/team'), 
};