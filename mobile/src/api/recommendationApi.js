import { get, post } from "./client";

export const recommendationApi = {
  getTeamRecommendations: (token) =>
    get("/api/players/team-recommendations", token),

  expressInterest: (token, teamId, message) =>
    post("/api/players/express-interest", { teamId, message }, token),
};