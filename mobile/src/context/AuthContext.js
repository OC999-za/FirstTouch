import { createContext, useContext, useState } from "react";
import { loginUser, registerUser } from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [token, setToken] = useState(null);

  async function login(email, password) {
    const data = await loginUser(email, password);
    const normalizedUser = { ...data.user, role: data.user.role.toLowerCase() };

   
    if (normalizedUser.role !== 'player') {
      setCurrentUser(null);
      setToken(null);
      throw new Error('This app is for players only. Please use the web platform.');
    }

    setCurrentUser(normalizedUser);
    setToken(data.token);
    return normalizedUser;
  }

  async function register(userData) {
    const data = await registerUser(userData);
    const normalizedUser = { ...data.user, role: data.user.role.toLowerCase() };
    setCurrentUser(normalizedUser);
    setToken(data.token);
    return normalizedUser;
  }

  function logout() {
    setCurrentUser(null);
    setToken(null);
  }

  return (
    <AuthContext.Provider value={{ currentUser, token, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}