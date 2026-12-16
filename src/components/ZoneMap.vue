<script setup>
/**
 * ============================================================================
 * CARTE INTERACTIVE LEAFLET DES ZONES (Ryad — feature/map-zones)
 * ============================================================================
 * - Affiche chaque zone sous forme de cercle vert (#1DB954) selon son rayon (m)
 * - Convertit les coordonnées GeoJSON [longitude, latitude] en [latitude, longitude]
 * - Affiche la position GPS active (réelle ou simulée) et permet d'ouvrir une zone
 */

import { ref, watch, onMounted, onUnmounted } from 'vue';
import L from 'leaflet';
import { useGeolocation } from '../composables/useGeolocation.js';

const props = defineProps({
  zones: {
    type: Array,
    default: () => []
  },
  selectedZoneId: {
    type: String,
    default: null
  }
});

const emit = defineEmits(['select-zone']);

const {
  activePosition,
  isSimulated,
  geoError,
  isLocating,
  locate,
  clearSimulation
} = useGeolocation();

const mapContainer = ref(null);
let map = null;
let zonesLayer = null;
let userLayer = null;
let hasFittedZones = false;

/**
 * Redessine tous les cercles de zones sur la carte Leaflet.
 */
function renderZones() {
  if (!map || !zonesLayer) return;
  zonesLayer.clearLayers();

  const bounds = [];

  for (const zone of props.zones) {
    const coords = zone?.location?.coordinates;
    if (!Array.isArray(coords) || coords.length < 2) continue;

    // Inversion obligatoire : GeoJSON [lon, lat] -> Leaflet [lat, lon]
    const [lon, lat] = coords;
    const latLng = [lat, lon];
    const isSelected = zone._id === props.selectedZoneId;
    const radius = Number(zone.radius) || 500;

    // Cercle représentant le rayon de dépôt de la zone
    const circle = L.circle(latLng, {
      radius,
      color: '#1DB954',
      weight: isSelected ? 3 : 2,
      fillColor: '#1DB954',
      fillOpacity: isSelected ? 0.32 : 0.18
    });

    circle.bindTooltip(`${zone.name} (${radius} m)`, {
      direction: 'top',
      sticky: true
    });
    circle.on('click', () => emit('select-zone', zone));
    circle.addTo(zonesLayer);

    // Point central cliquable même lorsque la carte est dézoomée
    const centerDot = L.circleMarker(latLng, {
      radius: isSelected ? 7 : 5,
      color: '#15803D',
      weight: 2,
      fillColor: '#1DB954',
      fillOpacity: 1
    });
    centerDot.bindTooltip(`${zone.name} — Cliquer pour ouvrir`, { direction: 'top' });
    centerDot.on('click', () => emit('select-zone', zone));
    centerDot.addTo(zonesLayer);

    bounds.push(latLng);
  }

  // Ajuste la vue automatiquement au premier chargement des zones
  if (bounds.length > 0 && !hasFittedZones) {
    hasFittedZones = true;
    if (bounds.length === 1) {
      map.setView(bounds[0], 14);
    } else {
      map.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
    }
  }
}

/**
 * Affiche le marqueur de position active (GPS réel ou simulé).
 */
function renderUserPosition(shouldPan = false) {
  if (!map || !userLayer) return;
  userLayer.clearLayers();

  const pos = activePosition.value;
  if (!pos) return;

  // Conversion [lon, lat] -> [lat, lon] pour Leaflet
  const latLng = [pos.lat, pos.lon];
  const marker = L.circleMarker(latLng, {
    radius: 8,
    color: '#ffffff',
    weight: 3,
    fillColor: isSimulated.value ? '#d97706' : '#0f172a',
    fillOpacity: 1
  });

  const label = isSimulated.value
    ? `Position simulée : ${pos.label || 'Zone'}`
    : 'Ma position GPS';
  marker.bindTooltip(label, { direction: 'top' });
  marker.addTo(userLayer);

  if (shouldPan) {
    map.panTo(latLng, { animate: true });
  }
}

onMounted(() => {
  if (!mapContainer.value) return;

  // Centrage par défaut sur Yverdon-les-Bains / HEIG-VD
  map = L.map(mapContainer.value, {
    zoomControl: true
  }).setView([46.7785, 6.6412], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  zonesLayer = L.layerGroup().addTo(map);
  userLayer = L.layerGroup().addTo(map);

  renderZones();
  renderUserPosition(false);
});

watch(
  () => [props.zones, props.selectedZoneId],
  () => renderZones(),
  { deep: true }
);

watch(
  () => [activePosition.value, isSimulated.value],
  () => renderUserPosition(true)
);

onUnmounted(() => {
  if (map) {
    map.remove();
    map = null;
    zonesLayer = null;
    userLayer = null;
  }
});
</script>

<template>
  <section class="card stack">
    <div class="row-between">
      <div class="row">
        <h2 class="map-title">Carte des zones</h2>
        <span class="badge">{{ zones.length }} zone{{ zones.length > 1 ? 's' : '' }}</span>
      </div>

      <div class="row">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="isLocating"
          @click="locate"
        >
          {{ isLocating ? 'Localisation…' : 'Me localiser' }}
        </button>

        <button
          v-if="isSimulated"
          type="button"
          class="btn btn-sm"
          @click="clearSimulation"
        >
          Quitter la simulation
        </button>
      </div>
    </div>

    <div v-if="activePosition" class="position-bar">
      <span class="badge" :class="isSimulated ? 'badge-warning' : 'badge-success'">
        {{ isSimulated ? `Simulée : ${activePosition.label}` : 'GPS actif' }}
      </span>
      <span class="muted position-coords">
        {{ activePosition.lat.toFixed(4) }}, {{ activePosition.lon.toFixed(4) }}
      </span>
    </div>

    <div v-if="geoError" class="alert alert-error" role="alert">
      {{ geoError }}
    </div>

    <div
      ref="mapContainer"
      class="zone-map-canvas"
      role="region"
      aria-label="Carte interactive des zones SoundMap"
    ></div>

    <p class="muted map-hint">
      Touchez un cercle vert sur la carte pour ouvrir la zone et découvrir ses musiques.
    </p>
  </section>
</template>

<style scoped>
.map-title {
  margin: 0;
  font-size: 1.15rem;
}

.position-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  flex-wrap: wrap;
  padding: 0.5rem 0.75rem;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

.position-coords {
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.zone-map-canvas {
  width: 100%;
  height: 320px;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border);
  overflow: hidden;
  z-index: 1;
}

.map-hint {
  margin: 0;
  font-size: 0.8125rem;
}

@media (min-width: 768px) {
  .zone-map-canvas {
    height: 400px;
  }
}
</style>
