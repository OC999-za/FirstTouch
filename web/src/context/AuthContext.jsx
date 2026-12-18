import { useState } from "react";
import { loginUser, registerUser } from "@/lib/authApi";
import { AuthContext } from "@/context/auth-context";

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    // Restore user from localStorage on page refresh
    const stored = localStorage.getItem("firsttouch_user");
    return stored ? JSON.parse(stored) : null;
  });

  const [token, setToken] = useState(() => {
    return localStorage.getItem("firsttouch_token") || null;
  });

  async function login(email, password) {
    const data = await loginUser(email, password);
    const normalizedUser = { ...data.user, role: data.user.role.toLowerCase() };
    setCurrentUser(normalizedUser);
    setToken(data.token);
    localStorage.setItem("firsttouch_token", data.token);
    localStorage.setItem("firsttouch_user", JSON.stringify(normalizedUser));
    return normalizedUser;
  }

  async function register(userData) {
    const data = await registerUser(userData);
    const normalizedUser = { ...data.user, role: data.user.role.toLowerCase() };
    setCurrentUser(normalizedUser);
    setToken(data.token);
    localStorage.setItem("firsttouch_token", data.token);
    localStorage.setItem("firsttouch_user", JSON.stringify(normalizedUser));
    return normalizedUser;
  }

  function logout() {
    setCurrentUser(null);
    setToken(null);
    localStorage.removeItem("firsttouch_token");
    localStorage.removeItem("firsttouch_user");
  }

  return (
    <AuthContext.Provider
      value={{ currentUser, token, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}
