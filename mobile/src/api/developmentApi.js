import { get } from "./client";

export const developmentApi = {
    getDevelopmentScores: (token) => get("/api/development/scores", token),
};