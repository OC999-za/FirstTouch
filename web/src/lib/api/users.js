import { api } from "./client";

export const usersApi = {
  /** Get all coaches */
  getCoaches: () => api.get("/users/coaches"),
  
  /** Get all recruiters */
  getRecruiters: () => api.get("/users/recruiters"),
};