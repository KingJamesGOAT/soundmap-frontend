// Composable de géolocalisation (GPS réel + simulation) — à implémenter sur feature/map-zones (Luka)
import { ref, computed } from 'vue';

// Position GPS réelle : { lon, lat } ou null
const realPosition = ref(null);
// Position simulée (utile pour tester le dépôt de musique en classe) : { lon, lat, label } ou null
const simulatedPosition = ref(null);
const geoError = ref(null);
const isLocating = ref(false);

export function useGeolocation() {
  // Position active utilisée par la carte et le formulaire de dépôt de musique
  const activePosition = computed(() => simulatedPosition.value || realPosition.value);
  const isSimulated = computed(() => Boolean(simulatedPosition.value));

  function locate() {
    // Implémenté par Luka (navigator.geolocation.getCurrentPosition)
  }

  function simulatePosition(lon, lat, label = 'Position simulée') {
    simulatedPosition.value = { lon, lat, label };
  }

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
    clearSimulation
  };
}
