/**
 * ============================================================================
 * COMPOSABLE D'AUTHENTIFICATION RÉACTIF (SoundMap — Steve)
 * ============================================================================
 * Gère l'état de session global (singleton) :
 * - Connexion (POST /api/auth/login) et Inscription (POST /api/users + auto-login)
 * - Chargement du profil courant (GET /api/users/me)
 * - Déconnexion propre et resynchronisation automatique du WebSocket wsmini
 */

import { ref, computed } from 'vue';
import { apiGet, apiPost, getAuthToken, setAuthToken } from '../services/api.js';
import { connectWS } from '../services/ws.js';

const user = ref(null);
const token = ref(getAuthToken());
const authLoading = ref(false);
const authReady = ref(false);

export function useAuth() {
  const isAuthenticated = computed(() => Boolean(user.value && token.value));
  const isAdmin = computed(() => user.value?.role === 'admin');

  /**
   * Initialise la session au démarrage de l'application :
   * vérifie le jeton existant via /users/me puis connecte le WebSocket.
   */
  async function initAuth() {
    authLoading.value = true;
    const savedToken = getAuthToken();

    if (savedToken) {
      token.value = savedToken;
      try {
        await fetchMe();
        connectWS(savedToken).catch(() => {});
      } catch {
        // Jeton expiré ou invalide : on nettoie et on bascule en mode invité
        setAuthToken(null);
        token.value = null;
        user.value = null;
        connectWS(null).catch(() => {});
      }
    } else {
      // Visiteur anonyme : connexion WS en lecture seule
      connectWS(null).catch(() => {});
    }

    authLoading.value = false;
    authReady.value = true;
  }

  /**
   * Récupère le profil de l'utilisateur authentifié (GET /api/users/me).
   */
  async function fetchMe() {
    const profile = await apiGet('/users/me');
    user.value = profile;
    return profile;
  }

  /**
   * Connecte un utilisateur existant et reconnecte le WebSocket avec son JWT.
   *
   * @param {string} username
   * @param {string} password
   */
  async function login(username, password) {
    authLoading.value = true;
    try {
      const data = await apiPost('/auth/login', {
        username: username.trim(),
        password
      });

      setAuthToken(data.token);
      token.value = data.token;
      user.value = data.user;

      // Reconnexion WebSocket en mode authentifié (débloque le chat)
      connectWS(data.token).catch(() => {});

      return data.user;
    } finally {
      authLoading.value = false;
    }
  }

  /**
   * Inscrit un nouvel utilisateur (POST /api/users) puis le connecte automatiquement.
   *
   * @param {string} username
   * @param {string} password
   */
  async function register(username, password) {
    authLoading.value = true;
    try {
      const cleanUsername = username.trim();
      await apiPost('/users', {
        username: cleanUsername,
        password
      });

      // Le backend renvoie le profil sans JWT à l'inscription : on enchaîne le login
      return await login(cleanUsername, password);
    } finally {
      authLoading.value = false;
    }
  }

  /**
   * Déconnecte l'utilisateur et repasse le WebSocket en mode invité (lecture seule).
   */
  function logout() {
    setAuthToken(null);
    token.value = null;
    user.value = null;
    connectWS(null).catch(() => {});
  }

  return {
    user,
    token,
    authLoading,
    authReady,
    isAuthenticated,
    isAdmin,
    initAuth,
    fetchMe,
    login,
    register,
    logout
  };
}
