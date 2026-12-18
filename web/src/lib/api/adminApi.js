import { api } from "./client";

export const adminApi = {
  clearPlayerTransferHistory: (playerId) =>
    api.delete(`/admin/players/${playerId}/transfer-history`),
};
