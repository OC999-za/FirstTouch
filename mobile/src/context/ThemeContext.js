import { createContext, useContext, useState, useEffect } from "react";
import { useColorScheme } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

const ThemeContext = createContext(null);

export const lightColors = {
  background: "#e6ece8",
  foreground: "#101512",
  card: "#f4f7f5",
  border: "#8ca39a",
  input: "#d8e2dd",
  muted: "#d8e2dd",
  mutedForeground: "#53615b",
  primary: "#00a63e",
  primaryForeground: "#f2fff8",
  destructive: "#7a2a2a",
  destructiveForeground: "#fdf1f0",
  secondary: "#c9d8d0",
  secondaryForeground: "#101512",
  accent: "#ffb900",
  success: "#00a63e",
  shadowColor: "#2a6b56",
};

export const darkColors = {
  background: "#161d1a",
  foreground: "#ecefe8",
  card: "#171c19",
  border: "#2f352a",
  input: "#091a09",
  muted: "#1a1c17",
  mutedForeground: "#a4ad9e",
  primary: "#356b00",
  primaryForeground: "#ecefe8",
  destructive: "#7a2a7a",
  destructiveForeground: "#fbeff9",
  secondary: "#1a1c17",
  secondaryForeground: "#ecefe8",
  accent: "#ffb900",
  success: "#356b00",
  shadowColor: "#3f6b2a",
};

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [theme, setThemeState] = useState("system");

  useEffect(() => {
    AsyncStorage.getItem("first-touch-theme").then((saved) => {
      if (saved) setThemeState(saved);
    });
  }, []);

  function setTheme(newTheme) {
    setThemeState(newTheme);
    AsyncStorage.setItem("first-touch-theme", newTheme);
  }

  const resolved =
    theme === "system" ? systemScheme ?? "light" : theme;

  const colors = resolved === "dark" ? darkColors : lightColors;
  const isDark = resolved === "dark";

  return (
    <ThemeContext.Provider value={{ theme, setTheme, colors, isDark }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}