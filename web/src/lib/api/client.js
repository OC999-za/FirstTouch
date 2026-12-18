/**
 * Base API client.
 *
 * Set VITE_API_BASE_URL in your .env to point at your backend, e.g.:
 *   VITE_API_BASE_URL=https://api.firsttouch.co.za/v1
 *
 * All requests automatically:
 *   - Attach Authorization header when a token exists in localStorage
 *   - Parse JSON responses
 *   - Throw a structured ApiError on non-2xx status
 */

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "/api";

export class ApiError extends Error {
  constructor(status, message, body) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

function getToken() {
  return localStorage.getItem("firsttouch_token");
}

async function request(method, path, body) {

  const isFormData = body instanceof FormData;

  const headers = {};

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const token = getToken();

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: isFormData
      ? body
      : body !== undefined
      ? JSON.stringify(body)
      : undefined,
  });

  let data;

  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message ?? res.statusText,
      data
    );
  }

  return data;
}


export const api = {
  get: (path) => request("GET", path),
  post: (path, body) => request("POST", path, body),
  put: (path, body) => request("PUT", path, body),
  patch: (path, body) => request("PATCH", path, body),
  delete: (path) => request("DELETE", path),
};
