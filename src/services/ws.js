/**
 * ============================================================================
 * SERVICE WEBSOCKET WSMINI CENTRALISÉ (SoundMap — Steve)
 * ============================================================================
 * Gère une connexion singleton WSClient vers le backend SoundMap (`/ws`) :
 * - Mode anonyme (lecture seule) ou authentifié par JWT (lecture + chat)
 * - Réabonnement automatique aux canaux `soundmap` et `chat` après reconnexion
 * - Reconnexion automatique avec backoff progressif en cas de coupure réseau
 * - RPC `ping` pour tester la latence et l'état du serveur temps réel
 */

import { ref } from 'vue';
import { WSClient } from 'wsmini';

export const WS_URL =
  import.meta.env.VITE_WS_URL || 'wss://soundmap-dpiq.onrender.com/ws';

// États réactifs partagés avec l'interface (header, profil, chat...)
export const wsStatus = ref('disconnected'); // 'disconnected' | 'connecting' | 'connected' | 'error'
export const wsAuthenticated = ref(false);
export const wsClientId = ref(null);
export const wsError = ref(null);

let client = null;
let activeToken = null;
let intentionalClose = false;
let reconnectTimer = null;
let reconnectDelayMs = 2000;

// Registres locaux de callbacks : persistent même en cas de reconnexion WS
const soundmapListeners = new Set();
const chatListeners = new Set();

function clearReconnectTimer() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

function scheduleReconnect() {
  if (intentionalClose) return;
  clearReconnectTimer();

  reconnectTimer = setTimeout(() => {
    connectWS(activeToken).catch(() => {
      // L'erreur est déjà consignée dans wsError et une nouvelle tentative sera planifiée
    });
  }, reconnectDelayMs);

  // Backoff progressif plafonné à 10 secondes
  reconnectDelayMs = Math.min(reconnectDelayMs * 2, 10000);
}

/**
 * Ouvre (ou réouvre) la connexion WebSocket wsmini avec ou sans jeton JWT.
 *
 * @param {string | null} [token=null] - Jeton JWT optionnel
 */
export async function connectWS(token = null) {
  clearReconnectTimer();
  activeToken = token || null;

  // Ferme proprement l'ancienne instance avant de reconnecter (ex: changement d'utilisateur)
  if (client) {
    intentionalClose = true;
    try {
      client.close();
    } catch {
      // Ignore si déjà fermé
    }
    client = null;
  }

  intentionalClose = false;
  wsStatus.value = 'connecting';
  wsError.value = null;

  // Timeout de 10s pour tolérer le réveil à froid (cold start) de Render
  const nextClient = new WSClient(WS_URL, 10000);
  client = nextClient;

  nextClient.on('close', () => {
    // Ignore les événements d'une ancienne instance déjà remplacée
    if (client !== nextClient) return;

    wsStatus.value = 'disconnected';
    wsAuthenticated.value = false;
    wsClientId.value = null;

    if (!intentionalClose) {
      scheduleReconnect();
    }
  });

  try {
    await nextClient.connect(activeToken);

    // Vérifie qu'une autre connexion n'a pas pris le relais entre-temps
    if (client !== nextClient) return;

    wsStatus.value = 'connected';
    wsAuthenticated.value = Boolean(activeToken);
    wsClientId.value = nextClient.clientId;
    reconnectDelayMs = 2000;

    // Abonnement au canal PubSub des événements SoundMap (musiques, votes, zones)
    await nextClient.sub('soundmap', (event) => {
      soundmapListeners.forEach((cb) => {
        try {
          cb(event);
        } catch (err) {
          console.error('[WS soundmap] Erreur dans un écouteur :', err);
        }
      });
    });

    // Abonnement au canal PubSub du chat temps réel par zone
    await nextClient.sub('chat', (message) => {
      chatListeners.forEach((cb) => {
        try {
          cb(message);
        } catch (err) {
          console.error('[WS chat] Erreur dans un écouteur :', err);
        }
      });
    });
  } catch (err) {
    if (client !== nextClient) return;

    wsStatus.value = 'error';
    wsAuthenticated.value = false;
    wsClientId.value = null;
    wsError.value = err?.message || 'Échec de connexion WebSocket.';

    // Si le jeton JWT a été refusé, on retente automatiquement en mode invité (lecture seule)
    if (activeToken && String(err?.message).includes('auth')) {
      activeToken = null;
      return connectWS(null);
    }

    scheduleReconnect();
    throw err;
  }
}

/**
 * Ferme proprement la connexion WebSocket sans reconnexion automatique.
 */
export function disconnectWS() {
  intentionalClose = true;
  clearReconnectTimer();
  if (client) {
    try {
      client.close();
    } catch {
      // Ignore
    }
    client = null;
  }
  wsStatus.value = 'disconnected';
  wsAuthenticated.value = false;
  wsClientId.value = null;
}

/**
 * S'abonne aux événements temps réel du canal `soundmap`.
 * Retourne une fonction de désabonnement à appeler dans `onUnmounted`.
 *
 * @param {(event: object) => void} callback
 * @returns {() => void}
 */
export function subscribeSoundMap(callback) {
  soundmapListeners.add(callback);
  return () => {
    soundmapListeners.delete(callback);
  };
}

/**
 * S'abonne aux messages temps réel du canal `chat`.
 * Retourne une fonction de désabonnement à appeler dans `onUnmounted`.
 *
 * @param {(message: object) => void} callback
 * @returns {() => void}
 */
export function subscribeChat(callback) {
  chatListeners.add(callback);
  return () => {
    chatListeners.delete(callback);
  };
}

/**
 * Publie un message dans le chat temps réel d'une zone (authentification requise).
 *
 * @param {string} zoneId - Identifiant MongoDB de la zone
 * @param {string} text - Message (1 à 300 caractères)
 */
export async function publishChatMessage(zoneId, text) {
  if (!client || wsStatus.value !== 'connected') {
    throw new Error('Connexion temps réel indisponible.');
  }
  if (!wsAuthenticated.value) {
    throw new Error('Vous devez être connecté pour envoyer un message dans le chat.');
  }
  return client.pub('chat', { zoneId, text });
}

/**
 * Appelle la procédure RPC `ping` du serveur pour mesurer la latence WebSocket.
 *
 * @returns {Promise<{ status: string, time: number, latencyMs: number }>}
 */
export async function pingWS() {
  if (!client || wsStatus.value !== 'connected') {
    throw new Error('WebSocket non connecté.');
  }
  const start = performance.now();
  const result = await client.rpc('ping');
  const latencyMs = Math.round(performance.now() - start);
  return { ...result, latencyMs };
}
