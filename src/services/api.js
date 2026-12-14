// Service API REST centralisé — à implémenter sur feature/setup-auth-ws (Steve)
export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'https://soundmap-dpiq.onrender.com/api';

export function setAuthToken() {}
export function getAuthToken() {
  return null;
}

export async function apiRequest() {
  throw new Error('apiRequest non encore implémenté');
}
