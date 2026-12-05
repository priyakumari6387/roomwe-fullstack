import axios from 'axios';

// In dev the Vite proxy forwards /api -> http://localhost:5000/api.
// Override with VITE_API_URL when the frontend is hosted separately from the backend.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
});

export const TOKEN_KEY = 'roomwe_token';
export const getToken = () => {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
};
export const setToken = (t) => {
  try {
    if (t) localStorage.setItem(TOKEN_KEY, t);
    else localStorage.removeItem(TOKEN_KEY);
  } catch { /* storage unavailable */ }
};

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const url = error.config?.url || '';
    const isAuthCall = url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthCall && getToken()) {
      setToken(null);
      if (!['/login', '/register', '/'].includes(window.location.pathname)) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

/** Human readable error message from an axios error. */
export const errMsg = (err, fallback = 'Something went wrong. Please try again.') => {
  if (err?.response?.data?.message) return err.response.data.message;
  if (err?.code === 'ERR_NETWORK' || err?.message === 'Network Error') {
    return 'Cannot reach the server. Make sure the backend is running on port 5000.';
  }
  if (err?.code === 'ECONNABORTED') return 'The server took too long to respond.';
  return err?.message || fallback;
};

const unwrap = (p) => p.then((r) => r.data);

// ── Auth ─────────────────────────────────────────────────────────────────────
export const authService = {
  login:          (data) => unwrap(api.post('/auth/login', data)),
  register:       (data) => unwrap(api.post('/auth/register', data)),
  logout:         ()     => unwrap(api.post('/auth/logout')),
  me:             ()     => unwrap(api.get('/auth/me')),
  changePassword: (data) => unwrap(api.post('/auth/change-password', data)),
};

// ── Student profile & preferences ────────────────────────────────────────────
export const studentService = {
  getProfile:        ()     => unwrap(api.get('/students/me')),
  updateProfile:     (data) => unwrap(api.put('/students/me', data)),
  getPreferences:    ()     => unwrap(api.get('/students/me/preferences')),
  updatePreferences: (data) => unwrap(api.put('/students/me/preferences', data)),
  uploadPhoto: (file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return unwrap(api.post('/students/me/photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
};

// ── Matching ─────────────────────────────────────────────────────────────────
export const matchService = {
  recommendations: (params) => unwrap(api.get('/matches/recommendations', { params })),
  sendRequest: (receiverId) => unwrap(api.post('/matches/request', { receiverId })),
  all:       () => unwrap(api.get('/matches/requests')),
  incoming:  () => unwrap(api.get('/matches/requests/incoming')),
  outgoing:  () => unwrap(api.get('/matches/requests/outgoing')),
  accept:    (id) => unwrap(api.post(`/matches/requests/${id}/accept`)),
  reject:    (id) => unwrap(api.post(`/matches/requests/${id}/reject`)),
  mutual:    () => unwrap(api.get('/matches/mutual')),
};

// ── Hostels ──────────────────────────────────────────────────────────────────
export const hostelService = {
  list:         (params)   => unwrap(api.get('/hostels', { params })),
  mine:         ()         => unwrap(api.get('/hostels/mine')),
  get:          (id)       => unwrap(api.get(`/hostels/${id}`)),
  create:       (data)     => unwrap(api.post('/hostels', data)),
  update:       (id, data) => unwrap(api.put(`/hostels/${id}`, data)),
  remove:       (id)       => unwrap(api.delete(`/hostels/${id}`)),
  addRoom:      (hostelId, data) => unwrap(api.post(`/hostels/${hostelId}/rooms`, data)),
  updateRoom:   (hostelId, roomId, data) => unwrap(api.put(`/hostels/${hostelId}/rooms/${roomId}`, data)),
  deleteRoom:   (hostelId, roomId) => unwrap(api.delete(`/hostels/${hostelId}/rooms/${roomId}`)),
  uploadPhoto:  (file) => {
    const fd = new FormData();
    fd.append('photo', file);
    return unwrap(api.post('/hostels/upload-photo', fd, { headers: { 'Content-Type': 'multipart/form-data' } }));
  },
  requestVisit: (id, data) => unwrap(api.post(`/hostels/${id}/visit`, data)),
  addReview:    (id, data) => unwrap(api.post(`/hostels/${id}/reviews`, data)),
};

// ── Chat ─────────────────────────────────────────────────────────────────────
export const chatService = {
  conversations: () => unwrap(api.get('/chat/conversations')),
  open:          (matchId) => unwrap(api.post('/chat/conversations', { matchId })),
  messages:      (id, params) => unwrap(api.get(`/chat/conversations/${id}/messages`, { params })),
  send:          (id, content) => unwrap(api.post(`/chat/conversations/${id}/messages`, { content })),
  markRead:      (id) => unwrap(api.post(`/chat/conversations/${id}/read`)),
};

// ── Notifications ────────────────────────────────────────────────────────────
export const notificationService = {
  list:    () => unwrap(api.get('/notifications')),
  readOne: (id) => unwrap(api.post(`/notifications/${id}/read`)),
  readAll: () => unwrap(api.post('/notifications/read-all')),
};

export default api;
