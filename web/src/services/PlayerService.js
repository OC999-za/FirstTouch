import axios from "axios";

// Base URLs - adjust if your backend is different
const API_URL = "http://localhost:5000/api/media";
const PLAYER_API_URL = "http://localhost:5000/api/players";

// Helper to get the token (using the correct key)
const getToken = () => localStorage.getItem("firsttouch_token");

// ---------- MEDIA / HIGHLIGHT FUNCTIONS ----------

// Upload a highlight for a specific player
export async function uploadHighlight(playerId, formData) {
    const response = await axios.post(
        `${API_URL}/upload/highlight/${playerId}`,
        formData,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
                // DO NOT set Content-Type - let Axios handle it for FormData
            }
        }
    );
    return response.data;
}

// Get all media for a specific player
export async function getPlayerMedia(playerId) {
    const response = await axios.get(
        `${API_URL}/player/${playerId}`,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
            }
        }
    );
    return response.data;
}

// Delete a specific media item
export async function deleteMedia(mediaId) {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.delete(
        `${API_URL}/${mediaId}`,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
            }
        }
    );
    return response.data;
}

// Update media title/description
export async function updateMedia(mediaId, data) {
    const response = await axios.put(
        `${API_URL}/${mediaId}`,
        data,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "Content-Type": "application/json"
            }
        }
    );
    return response.data;
}

// Approve or Reject highlight (Admin only)
export async function updateHighlightStatus(mediaId, data) {
    // data = { status: "Approved" } or { status: "Rejected", RejectionReason: "..." }
    const response = await axios.put(
        `${API_URL}/approve/${mediaId}`, // or /reject/${mediaId} depending on data
        data,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`,
                "Content-Type": "application/json"
            }
        }
    );
    return response.data;
}