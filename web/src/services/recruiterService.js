import axios from "axios";

const API_URL = "http://localhost:5000/api/recruiter";

function getAuthHeaders() {
    const token = localStorage.getItem("firsttouch_token");

    return {
        headers: {
            Authorization: `Bearer ${token}`
        }
    };
}

export async function getReportMetrics() {

    const response = await axios.get(
        `${API_URL}/reports`,
        getAuthHeaders()
    );

    return response.data;
}

// ── New recruiter report endpoints ──

export async function getShortlistedByPosition() {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.get(`${API_URL}/reports/shortlisted-by-position`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
}

export async function getTalentDiscovery() {
    const token = localStorage.getItem("firsttouch_token");
    const response = await axios.get(`${API_URL}/reports/talent-discovery`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    return response.data;
}

// ── Export functions ──

export async function exportShortlistedByPosition() {
    const response = await axios.get(`${API_URL}/export/shortlisted-by-position`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}

export async function exportTalentDiscovery() {
    const response = await axios.get(`${API_URL}/export/talent-discovery`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}

export async function exportRecruiterFullReport() {
    const response = await axios.get(`${API_URL}/export/full-report`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}
