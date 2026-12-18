import { api } from "./client";

export const recruiterApi = {
  getShortlist: (limit = 50, offset = 0) =>
    api.get(`/recruiter/shortlist?limit=${limit}&offset=${offset}`),

  removeFromShortlist: (playerId) =>
    api.delete(`/recruiter/shortlist/${playerId}`),

  addToShortlist: (playerId, notes = "") =>
    api.post("/recruiter/shortlist", { playerId, notes }),

  //getRecommendations: (limit = 10) =>
  //api.get(`/recommendations/recommendations?limit=${limit}`),

  getProfile: () => api.get("/recruiter/profile"),

  updateProfile: (data) => api.put("/recruiter/profile", data),

  getRecommendations: (limit = 10, offset = 0) =>
    api.get(`/recommendations/recommendations?limit=${limit}&offset=${offset}`),

  getRecommendationsWithFilters: (params) => {
    return api.get(`/recommendations/recommendations?${params}`);
  },

  getTransferWindowStatus: () => {
    return api.get("/transfer-window/status");
  },

  getTransferStatus: (playerId) => api.get(`/recruiter/transfer/${playerId}`),

  /** Initiate a transfer request */
  initiateTransfer: (data) => {
    console.log("Sending transfer request:", data);  
    return api.post("/recruiter/transfer", data);
  },

  /** Approve transfer (admin only) */
  approveTransfer: (transferId) => api.put(`/recruiter/transfer/${transferId}/approve`),

  /** Reject transfer (admin only) */
  rejectTransfer: (transferId, reason) =>
    api.put(`/recruiter/transfer/${transferId}/reject`, { reason }),

  uploadClearance: (transferId, file) => {
  const formData = new FormData();
  formData.append("clearance", file);
  
  return api.post(`/recruiter/transfer/${transferId}/clearance`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
},


};
