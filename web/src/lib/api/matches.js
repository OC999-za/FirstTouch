/**
 * Match data API functions.
 */
import { api } from "./client";

export const matchesApi = {
  /** Get all matches for the current team */
  getAll: () => api.get("/matches"),

  /** Get a single match */
  getById: (id) => api.get(`/matches/${id}`),
};
