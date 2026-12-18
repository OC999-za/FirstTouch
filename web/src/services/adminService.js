import axios from "axios";

const API_URL = "http://localhost:5000/api/admin";

// Helper function to attach the JWT token
function getAuthHeaders() {
    const token = localStorage.getItem("firsttouch_token");

    return {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };
}

//get all pending accounts
export async function getPendingRegistrations() {

    const response = await axios.get(
        `${API_URL}/registrations`,
        getAuthHeaders()
    );

    return response.data;

}

// Get report metrics
export async function getReportMetrics() {

    const response = await axios.get(
        `${API_URL}/reports`,
        getAuthHeaders()
    );

    return response.data;
}

export async function getPlatformActivity() {
    const response = await axios.get(
        `${API_URL}/reports/platformActivity`,
        getAuthHeaders()
    );
    return response.data;
}

export async function getTransferActivity() {
    const response = await axios.get(
        `${API_URL}/reports/transferActivity`,
        getAuthHeaders()
    );
    return response.data;
}

export async function exportPlatformActivity() {
    const response = await axios.get(`${API_URL}/export/platform-activity`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}

export async function exportTransferActivity() {
    const response = await axios.get(`${API_URL}/export/transfer-activity`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}

export async function exportFullReport() {
    const response = await axios.get(`${API_URL}/export/full-report`, {
        ...getAuthHeaders(),
        responseType: 'blob',
    });
    return response.data;
}

export async function getAllUsers() {
    const response = await axios.get(`${API_URL}/users`, getAuthHeaders());
    return response.data; // { success, users: [...] }
}

export async function toggleUserStatus(userId, isActive) {
    const response = await axios.patch(`${API_URL}/users/${userId}/status`, { isActive }, getAuthHeaders());
    return response.data;
}

export async function updateUserRole(userId, role) {
    const response = await axios.patch(`${API_URL}/users/${userId}/role`, { role }, getAuthHeaders());
    return response.data;
}

// ── Activity Log ──
export async function getActivityLog({ search = '', type = '', limit = 20, offset = 0 }) {
    const response = await axios.get(`${API_URL}/activity-log`, {
        params: { search, type, limit, offset },
        ...getAuthHeaders(),
    });
    return response.data;
}
/*
export async function deleteUser(userId) {
    const response = await axios.delete(`${API_URL}/users/${userId}`, getAuthHeaders());
    return response.data;
}*/