import { api } from "./client";

export const taskApi = {
  getPendingTasks: (limit = 10, offset = 0) =>
    api.get(`/tasks?status=pending&limit=${limit}&offset=${offset}`),
  getPendingCount: () => api.get("/tasks/count"),
};
