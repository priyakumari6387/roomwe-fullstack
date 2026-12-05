import { io } from 'socket.io-client';
import { getToken } from './api';

let socket = null;

/** Returns a (lazily created) authenticated socket, or null when logged out. */
export function getSocket() {
  const token = getToken();
  if (!token) return null;
  if (socket && socket.auth?.token === token) return socket;
  if (socket) socket.disconnect();
  socket = io(import.meta.env.VITE_SOCKET_URL || undefined, {
    auth: { token },
    transports: ['websocket', 'polling'],
    reconnectionAttempts: 5,
  });
  // Never let a socket problem crash the UI – chat falls back to REST.
  socket.on('connect_error', () => {});
  return socket;
}

export function disconnectSocket() {
  if (socket) { socket.disconnect(); socket = null; }
}
