import { api } from './client';

const BASE = '/progress';

export const progressApi = {
  // Get all checkpoints created by this coach
  getCoachCheckpoints: () => api.get(`${BASE}/checkpoints`),

  // Get checkpoints for a specific player
   getPlayerCheckpoints: (playerId) =>
    api.get(`${BASE}/player/checkpoints?playerId=${playerId}`),

  // Create a new checkpoint
  createCheckpoint: (data) => api.post(`${BASE}/checkpoints`, data),

  // Update checkpoint status
  updateCheckpointStatus: (id, status) =>
    api.put(`${BASE}/checkpoints/${id}/status`, { status }),

  // Delete a checkpoint
  deleteCheckpoint: (id) => api.delete(`${BASE}/checkpoints/${id}`),
};