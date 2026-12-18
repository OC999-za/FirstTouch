import { api } from './client';

const BASE = '/development';

export const developmentApi = {
  getScores: (playerId) =>
    api.get(`${BASE}/scores?playerId=${playerId}`),

  // Add a new score
  addScore: (data) => api.post(`${BASE}/scores`, data),

  // Get checkpoints for a player
  getCheckpoints: (playerId) =>
    api.get(`${BASE}/checkpoints`, { params: { playerId } }),

  // Get recommendations (drills) for a player
  getRecommendations: (playerId) =>
    api.get(`${BASE}/recommendations`, { params: { playerId } }),

  // Get session attendance with session details for a player
  getPlayerSessions: (playerId) =>
    api.get(`${BASE}/player-sessions`, { params: { playerId } }),
};