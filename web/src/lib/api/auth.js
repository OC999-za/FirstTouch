/**
 * Authentication API functions.
 */
import { api } from "./client";

export const authApi = {
  /** Sign in — returns { token, user } */
  login: (email, password) => api.post("/auth/login", { email, password }),

  /** Register a new account */
  register: (data) => api.post("/auth/register", data),

  /** Sign out (invalidates server session if applicable) */
  logout: () => api.post("/auth/logout"),
};
