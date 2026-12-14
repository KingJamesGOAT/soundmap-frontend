// Service WebSocket wsmini centralisé — à implémenter sur feature/setup-auth-ws (Steve)
import { ref } from 'vue';

export const WS_URL =
  import.meta.env.VITE_WS_URL || 'wss://soundmap-dpiq.onrender.com/ws';

export const wsStatus = ref('disconnected');

export async function connectWS() {}
export function disconnectWS() {}
export function subscribeSoundMap() {
  return () => {};
}
export function subscribeChat() {
  return () => {};
}
export async function publishChatMessage() {}
export async function pingWS() {
  return null;
}
