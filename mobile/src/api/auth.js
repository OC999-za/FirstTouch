import { post } from "./client";

export async function loginUser(email, password) {
  const result = await post("/api/auth/login", { email, password });
  return result.data; // { user, token }
}

export async function registerUser(userData) {
  const result = await post("/api/auth/register", userData);
  return result.data; // { user, token }
}