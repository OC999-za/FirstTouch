import axios from "axios";
import { api } from '../lib/api/client';

const API_URL = "http://localhost:5000/api/matches";
const MEDIA_API_URL = "http://localhost:5000/api/media";

const getToken = () => localStorage.getItem("firsttouch_token");

// ── Matches ──
export async function getCoachMatches(limit = 5, offset = 0) {
    const response = await axios.get(`${API_URL}/coach?limit=${limit}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
    });
    return response.data; // { success, total, matches: [...] }
}

export async function getMatchesForPlayer(playerId) {
    const response = await axios.get(`${API_URL}/player/${playerId}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
    });

    return response.data;
}

export async function createMatch(matchData, performances) {
    const response = await axios.post(
        API_URL,
        { match: matchData, performances },
        { headers: { Authorization: `Bearer ${getToken()}` } }
    );
    return response.data; // { success, matchId }
}

// ── Match Videos ──
export async function uploadMatchVideo(formData) {
    const response = await axios.post(
        `${MEDIA_API_URL}/upload/match`,
        formData,
        { headers: { Authorization: `Bearer ${getToken()}` } }
        // No Content-Type – Axios sets it for FormData
    );
    return response.data;
}

export async function getMatchVideos(matchId) {
    const response = await axios.get(`${MEDIA_API_URL}/match/${matchId}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
    });
    return response.data; // { success, data: [...] }
}

export async function updatePlayerPerformance(matchId, playerId, stats) {
    const response = await api.put(`/performance/${matchId}/${playerId}`, stats);
    return response.data;
}

// ── Private match notes (scoped to the logged-in user by the API) ──
export async function getMyMatchNote(matchId, playerId) {
    return api.get(`/matches/${matchId}/players/${playerId}/notes`); // { success, note, updatedAt }
}

export async function saveMyMatchNote(matchId, playerId, note) {
    return api.put(`/matches/${matchId}/players/${playerId}/notes`, { note });
}

// ── Coach Reports ──
export async function getTeamPerformance() {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.get(`${API_URL}/reports/teamPerformance`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
}

export async function exportTeamPerformance() {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.get(`${API_URL}/export/teamPerformance`, {
        headers: { Authorization: `Bearer ${token}` },
        responseType: 'blob',
    });
    return response.data;
}

export async function getMatchTrend() {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.get(`${API_URL}/trend`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
}