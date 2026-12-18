// services/drillService.js
import { api } from "@/lib/api/client";

export async function getDrills() {
    const response = await api.get(`/training/drillsbycoach?_=${Date.now()}`);
    return response; // { success, data: [...] }
}

export async function createDrill(drillData) {
    const response = await api.post("/training/drills", drillData);
    return response; // { success, drillId }
}

export async function updateDrill(id, drillData) {
    const response = await api.put(`/training/drills/${id}`, drillData);
    return response; // { success }
}

export async function deleteDrill(id) {
    const response = await api.delete(`/training/drills/${id}`);
    return response; // { success }
}