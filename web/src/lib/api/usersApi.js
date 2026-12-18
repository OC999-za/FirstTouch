import { api } from "./client";

export const usersApi = {
  /** Get a single user by ID */
  getUser: (userId) => api.get(`/users/${userId}`),
  
  /** Get all users with optional params (admin only) */
  getAll: (params) => api.get(`/users?${new URLSearchParams(params).toString()}`),
  
  /** Get all coaches */
  getCoaches: () => api.get("/users/coaches"),
  
  /** Get all recruiters */
  getRecruiters: () => api.get("/users/recruiters"),
};