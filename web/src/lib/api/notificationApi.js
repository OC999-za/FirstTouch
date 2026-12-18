import { api } from "./client";

export const notificationApi = {
  getNotifications: (limit = 20, offset = 0) =>
    api.get(`/notifications?limit=${limit}&offset=${offset}`),
  getUnreadCount: () => api.get("/notifications/unread"),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: () => api.put("/notifications/read-all"),
};