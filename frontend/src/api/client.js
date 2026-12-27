import { normalizeUsers } from "../lib/profile.js";

const apiBaseUrl = "/backend";

async function request(path, options = {}) {
  const response = await fetch(`${apiBaseUrl}${path}`, options);
  const text = await response.text();
  let data = null;

  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const detail = typeof data?.detail === "string"
      ? data.detail
      : typeof data === "string"
        ? data
        : `${path} failed with ${response.status}`;
    const error = new Error(detail);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  return data;
}

function post(path, payload) {
  return request(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export const api = {
  health() {
    return request("/health");
  },
  async searchUsers(query, limit = 20) {
    const data = await request(`/api/users/search?q=${encodeURIComponent(query)}&limit=${limit}`);
    return normalizeUsers(data.users ?? []);
  },
  createUser(payload) {
    return post("/api/users", payload);
  },
  getUser(userId) {
    return request(`/api/users/${encodeURIComponent(userId)}`);
  },
  async relatedUsers(userId, limit = 30) {
    const data = await request(`/api/users/${encodeURIComponent(userId)}/related?limit=${limit}`);
    return normalizeUsers(data.users ?? []);
  },
  createEvent(payload) {
    return post("/api/events", payload);
  },
  async listEvents(limit = 100) {
    const data = await request(`/api/events?limit=${limit}`);
    return data.events ?? [];
  },
  verifyEmail(email, eventId) {
    return post("/api/checkin/verify-email", { email, event_id: eventId });
  },
  async confirmCheckin(email, eventId) {
    const data = await post("/api/checkin/confirm", { email, event_id: eventId });
    return data.user ?? data;
  },
  compareUsers(emailA, emailB) {
    return post("/api/users/compare", { user_a_email: emailA, user_b_email: emailB });
  },
};
