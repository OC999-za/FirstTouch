import axios from "axios";
import { getToken } from "./auth";

const API_URL = "http://localhost:5000/api/coach";

export const progressApi = {
  // GET all checkpoints for the coach's team
  getCheckpoints: async () => {
    const res = await axios.get(`${API_URL}/checkpoints`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  },

  // CREATE a new checkpoint
  createCheckpoint: async (data) => {
    const res = await axios.post(`${API_URL}/checkpoints`, data, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  },

  // UPDATE checkpoint status (e.g., "completed", "in_progress")
  updateCheckpointStatus: async (id, status) => {
    const res = await axios.put(
      `${API_URL}/checkpoints/${id}/status`,
      { status },
      { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    return res.data;
  },

  // DELETE a checkpoint
  deleteCheckpoint: async (id) => {
    const res = await axios.delete(`${API_URL}/checkpoints/${id}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  },

  // GET checkpoints for a specific player (optional, if you need per-player view)
  getPlayerCheckpoints: async (playerId) => {
    const res = await axios.get(`${API_URL}/player/checkpoints?playerId=${playerId}`, {
      headers: { Authorization: `Bearer ${getToken()}` },
    });
    return res.data;
  },
};