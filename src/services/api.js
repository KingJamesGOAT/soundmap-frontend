/**
 * ============================================================================
 * SERVICE API REST CENTRALISÉ (SoundMap — Steve)
 * ============================================================================
 * Encapsule les appels fetch vers le backend SoundMap :
 * - Injection automatique du jeton JWT (Bearer) si présent
 * - Sérialisation JSON et gestion des réponses 204 (No Content)
 * - Normalisation des erreurs HTTP renvoyées par l'API ({ error: '...' })
 */

const TOKEN_STORAGE_KEY = 'soundmap_token';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'https://soundmap-dpiq.onrender.com/api'
).replace(/\/+$/, '');

/**
 * Récupère le jeton JWT stocké localement.
 * @returns {string | null}
 */
export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Enregistre ou supprime le jeton JWT dans localStorage.
 * @param {string | null} token
 */
export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore les erreurs de stockage en navigation privée restreinte
  }
}

/**
 * Exécute une requête HTTP vers l'API REST SoundMap.
 *
 * @param {string} path - Chemin relatif (ex: '/zones', '/auth/login')
 * @param {object} [options] - Options fetch personnalisées
 * @param {string} [options.method='GET'] - Méthode HTTP
 * @param {object} [options.body] - Corps JSON à envoyer
 * @param {object} [options.headers] - En-têtes supplémentaires
 * @returns {Promise<any>} Données JSON ou null si 204 No Content
 */
export async function apiRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}`;

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  };

  // Ajout automatique du jeton Bearer si l'utilisateur est connecté
  const token = getAuthToken();
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }

  const fetchOptions = {
    method,
    headers: requestHeaders
  };

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json';
    fetchOptions.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, fetchOptions);
  } catch {
    const networkError = new Error(
      'Impossible de joindre le serveur SoundMap. Vérifiez votre connexion.'
    );
    networkError.status = 0;
    throw networkError;
  }

  // Réponse sans contenu (ex: DELETE /api/musics/:id ou DELETE /api/zones/:id)
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && (data.error || data.message)) ||
      `Erreur serveur (${response.status})`;
    const apiError = new Error(message);
    apiError.status = response.status;
    apiError.data = data;
    throw apiError;
  }

  return data;
}

// Raccourcis pratiques utilisés par tous les composants de l'équipe
export const apiGet = (path) => apiRequest(path, { method: 'GET' });
export const apiPost = (path, body) => apiRequest(path, { method: 'POST', body });
export const apiPatch = (path, body) => apiRequest(path, { method: 'PATCH', body });
export const apiDelete = (path) => apiRequest(path, { method: 'DELETE' });
