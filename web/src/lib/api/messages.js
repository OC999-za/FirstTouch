import { api } from "./client";

export const messageApi = {
  /** Get inbox for the logged‑in user */
  getInbox: (limit = 20, offset = 0) =>
    api.get(`/messages?limit=${limit}&offset=${offset}`),

  /** Send a new message */
  sendMessage: (data) => api.post("/messages", data), // data: { receiverId, subject, message, playerId? }

  markRead: (id) => api.put(`/messages/${id}/read`),

   getMessage: (id) => api.get(`/messages/${id}`),
   
    getConversation: (otherUserId, limit = 50) =>
        api.get(`/messages/conversation/${otherUserId}?limit=${limit}`),
    
     getAll: (limit = 50, offset = 0) =>
        api.get(`/messages/all?limit=${limit}&offset=${offset}`),
};