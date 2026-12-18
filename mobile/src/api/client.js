export const BASE_URL = process.env.EXPO_PUBLIC_API_URL || "http://localhost:5000";

export async function get(path, token) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
    return await res.json();
  } catch (error) {
    console.error(`GET ${path} failed:`, error);
    return null;
  }
}

export async function post(path, body, token) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Request failed");
    return result;
  } catch (error) {
    console.error(`POST ${path} failed:`, error);
    throw error;
  }
}

export async function put(path, body, token) {
  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(body),
    });
    const result = await res.json();
    if (!res.ok) throw new Error(result.message || "Request failed");
    return result;
  } catch (error) {
    console.error(`PUT ${path} failed:`, error);
    throw error;
  }
}
