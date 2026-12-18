import axios from "axios";
const API_URL = "http://localhost:5000/api";
const getToken = () => localStorage.getItem("firsttouch_token");

export async function getHealthStatus() {
    try {
        const response = await axios.get(`${API_URL}/health`, {
            headers: { Authorization: `Bearer ${getToken()}` }
        });

        const components = response.data.components || {};

        return {
            userAccounts: components.userAccounts?.status || 'Critical',
            registrations: components.registrations?.status || 'Critical',
            media: components.media?.status || 'Critical',
            messaging: components.messaging?.status || 'Critical',
        };
    } catch (error) {
        console.error("Failed to fetch health status:", error);
        return {
            userAccounts: 'Critical',
            registrations: 'Critical',
            media: 'Critical',
            messaging: 'Critical',
        };
    }
}