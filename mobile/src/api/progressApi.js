import { get } from "./client";

export const progressApi = {
    getPlayerCheckpoints: (token) => get("/api/progress/player/checkpoints", token),
};