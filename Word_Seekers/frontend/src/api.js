const API_BASE = import.meta.env.VITE_API_BASE || '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error || data.message || data.detail || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.data = data;
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  getLevels: () => request('/levels/'),
  getRooms: () => request('/rooms/'),
  createRoom: (payload) =>
    request('/rooms/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getRoomDetail: (code, mode = 'seeker') =>
    request(`/rooms/${encodeURIComponent(code)}/?mode=${encodeURIComponent(mode)}`),
  validateWord: (word, level_number) =>
    request('/validate-word/', {
      method: 'POST',
      body: JSON.stringify({ word, level_number }),
    }),
  addHiddenWord: (code, payload) =>
    request(`/rooms/${encodeURIComponent(code)}/hidden-words/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteHiddenWord: (code, hwId) =>
    request(`/rooms/${encodeURIComponent(code)}/hidden-words/${hwId}/`, {
      method: 'DELETE',
    }),
  addHintSpot: (code, payload) =>
    request(`/rooms/${encodeURIComponent(code)}/hints/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  deleteHintSpot: (code, hintId) =>
    request(`/rooms/${encodeURIComponent(code)}/hints/${hintId}/`, {
      method: 'DELETE',
    }),
  startAttempt: (payload) =>
    request('/attempts/start/', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  checkSpot: (attemptId, payload) =>
    request(`/attempts/${attemptId}/check-spot/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  requestHint: (attemptId, payload) =>
    request(`/attempts/${attemptId}/request-hint/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  submitShoutout: (attemptId, payload) =>
    request(`/attempts/${attemptId}/shoutout/`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getLeaderboard: (params = {}) => {
    const q = new URLSearchParams();
    if (params.room_code) q.set('room_code', params.room_code);
    if (params.role) q.set('role', params.role);
    const qs = q.toString();
    return request(`/leaderboard/${qs ? `?${qs}` : ''}`);
  },
};
