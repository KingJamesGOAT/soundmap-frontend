/**
 * ============================================================================
 * COMPOSABLE DE GÉOLOCALISATION (GPS RÉEL + SIMULATION — Ryad / feature/map-zones)
 * ============================================================================
 * État singleton partagé entre la carte (ZoneMap), la liste (ZoneList),
 * l'admin (AdminZoneForm) et le dépôt de musique (MusicForm).
 * Convention de coordonnées : { lon, lat } (GeoJSON = [lon, lat], Leaflet = [lat, lon]).
 */

import { ref, computed } from 'vue';

// Position GPS réelle fournie par le navigateur : { lon, lat } ou null
const realPosition = ref(null);
// Position simulée (pratique pour tester le dépôt en classe) : { lon, lat, label } ou null
const simulatedPosition = ref(null);
const geoError = ref('');
const isLocating = ref(false);

/**
 * Calcule la distance en mètres entre deux points GPS (formule de Haversine).
 *
 * @param {number} lon1
 * @param {number} lat1
 * @param {number} lon2
 * @param {number} lat2
 * @returns {number} Distance arrondie en mètres
 */
export function distanceMeters(lon1, lat1, lon2, lat2) {
  const R = 6371000; // Rayon moyen de la Terre en mètres
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Formate une distance en mètres de manière lisible (ex: "240 m" ou "1.8 km").
 *
 * @param {number | null} meters
 * @returns {string}
 */
export function formatDistance(meters) {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return '';
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function useGeolocation() {
  // La position simulée prend priorité sur le GPS réel tant qu'elle est active
  const activePosition = computed(() => simulatedPosition.value || realPosition.value);
  const isSimulated = computed(() => Boolean(simulatedPosition.value));

  /**
   * Demande la position GPS réelle via l'API Geolocation du navigateur.
   */
  function locate() {
    geoError.value = '';

    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      geoError.value = "La géolocalisation n'est pas prise en charge par ce navigateur.";
      return;
    }

    isLocating.value = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        realPosition.value = {
          lon: pos.coords.longitude,
          lat: pos.coords.latitude
        };
        isLocating.value = false;
      },
      (err) => {
        isLocating.value = false;
        if (err.code === err.PERMISSION_DENIED) {
          geoError.value =
            'Accès GPS refusé. Vous pouvez utiliser « Simuler ma position ici » sur une zone.';
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          geoError.value = 'Position GPS indisponible pour le moment.';
        } else if (err.code === err.TIMEOUT) {
          geoError.value = 'Délai de localisation dépassé. Réessayez ou simulez une position.';
        } else {
          geoError.value = 'Impossible de récupérer votre position GPS.';
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000
      }
    );
  }

  /**
   * Définit une position simulée (utile en démonstration ou sur ordinateur).
   *
   * @param {number} lon - Longitude GeoJSON
   * @param {number} lat - Latitude GeoJSON
   * @param {string} [label='Position simulée']
   */
  function simulatePosition(lon, lat, label = 'Position simulée') {
    const numLon = Number(lon);
    const numLat = Number(lat);
    if (!Number.isFinite(numLon) || !Number.isFinite(numLat)) return;

    geoError.value = '';
    simulatedPosition.value = {
      lon: numLon,
      lat: numLat,
      label
    };
  }

  /**
   * Désactive la position simulée et revient au GPS réel s'il est disponible.
   */
  function clearSimulation() {
    simulatedPosition.value = null;
  }

  return {
    realPosition,
    simulatedPosition,
    activePosition,
    isSimulated,
    geoError,
    isLocating,
    locate,
    simulatePosition,
    clearSimulation,
    distanceMeters,
    formatDistance
  };
}
