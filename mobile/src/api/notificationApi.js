import { get, put } from "./client";

export const notificationApi = {
  getNotifications: (token, limit = 20, offset = 0) =>
    get(`/api/notifications?limit=${limit}&offset=${offset}`, token),

  getUnreadCount: (token) => get("/api/notifications/unread/count", token),

  markAsRead: (id, token) => put(`/api/notifications/${id}/read`, {}, token),

  markAllAsRead: (token) => put("/api/notifications/read-all", {}, token),
};
