import axios from "axios";
const API = "http://localhost:5000/api/media";

// Helper to get token (avoids typos)
const getToken = () => {
    const token = localStorage.getItem("firsttouch_token");
    console.log("Token being sent:", token);
    return token;
};

// Upload Player specific Highlights
export async function uploadHighlight(playerId, formData) {
    const response = await axios.post(
        `${API}/upload/highlight/${playerId}`,
        formData,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
                // DO NOT set Content-Type here - Axios will do it with the boundary
            }
        }
    );
    return response.data;
}

// Get all media related to player
export async function getPlayerMedia(playerId) {
    const response = await axios.get(
        `${API}/player/${playerId}`,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
            }
        }
    );
    return response.data;
}

// Delete all player media
export async function deleteMedia(mediaId) {
    const response = await axios.delete(
        `${API}/${mediaId}`,
        {
            headers: {
                Authorization: `Bearer ${getToken()}`
            }
        }
    );
    return response.data;
}

//
// Upload a match video (links to all players in the match)
export async function uploadMatchVideo(formData) {
    const response = await axios.post(`${API_URL}/upload/match`, formData, {
        headers: {
            Authorization: `Bearer ${getToken()}`
            // No Content-Type – let Axios set it for FormData
        }
    });
    return response.data;
}

// Get all videos for a specific match
export async function getMatchVideos(matchId) {
    const response = await axios.get(`${API_URL}/match/${matchId}`, {
        headers: { Authorization: `Bearer ${getToken()}` }
    });
    return response.data;
}
