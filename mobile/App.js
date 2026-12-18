import "./global.css";
import { useEffect } from "react";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { AuthProvider } from "./src/context/AuthContext";
import { ThemeProvider } from "./src/context/ThemeContext";
import { ToastProvider } from "./src/context/ToastContext";
import AppNavigator from "./src/navigation/AppNavigator";
import { TrainingProvider } from "./src/context/TrainingContext";
import { MatchProvider } from "./src/context/MatchContext";

//LogBox.ignoreAllLogs();

SplashScreen.preventAutoHideAsync();

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    "PublicSans-Regular": require("./assets/fonts/PublicSans/PublicSans-Regular.ttf"),
    "PublicSans-Medium": require("./assets/fonts/PublicSans/PublicSans-Medium.ttf"),
    "PublicSans-SemiBold": require("./assets/fonts/PublicSans/PublicSans-SemiBold.ttf"),
    "PublicSans-Bold": require("./assets/fonts/PublicSans/PublicSans-Bold.ttf"),
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <TrainingProvider>
            <MatchProvider>
              <AppNavigator />
            </MatchProvider>
          </TrainingProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
