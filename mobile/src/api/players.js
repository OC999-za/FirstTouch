import { get } from "./client";

export const playersApi = {

  getPublicPlayers: (limit = 50, offset = 0) => 
    get(`/api/players/public?limit=${limit}&offset=${offset}`),

  getPlayerProfile: (playerId) => 
    get(`/api/players/${playerId}/profile`),
};