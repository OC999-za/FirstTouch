import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";

import "./index.css";
import App from "./App.jsx";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { AuthProvider } from "@/context/AuthContext";
import { MatchDataProvider } from "@/context/MatchDataContext";
import { TrainingDataProvider } from "@/context/TrainingDataContext";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ToastProvider } from "@/context/ToastContext";

//import { TrainingProvider } from '@/context/TrainingDataContext';

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <MatchDataProvider>
            <TrainingDataProvider>
              <TooltipProvider>
                <ToastProvider>
                  <App />
                </ToastProvider>
              </TooltipProvider>
            </TrainingDataProvider>
          </MatchDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>,
);
