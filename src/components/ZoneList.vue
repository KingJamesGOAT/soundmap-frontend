<script setup>
/**
 * ============================================================================
 * LISTE DES ZONES PAR PROXIMITÉ & SIMULATION GPS (Ryad — feature/map-zones)
 * ============================================================================
 * - Trie les zones par distance croissante depuis la position active
 * - Permet de simuler sa position dans n'importe quelle zone en un clic
 * - Affiche les actions Modifier / Supprimer si l'utilisateur est admin
 */

import { ref, computed } from 'vue';
import {
  useGeolocation,
  distanceMeters,
  formatDistance
} from '../composables/useGeolocation.js';

const props = defineProps({
  zones: {
    type: Array,
    default: () => []
  },
  selectedZoneId: {
    type: String,
    default: null
  },
  isAdmin: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['select-zone', 'edit-zone', 'delete-zone']);

const { activePosition, simulatedPosition, simulatePosition } = useGeolocation();

// Confirmation inline pour la suppression d'une zone (évite window.confirm)
const confirmingDeleteId = ref(null);

const enrichedZones = computed(() => {
  const pos = activePosition.value;

  const list = props.zones.map((zone) => {
    const coords = zone?.location?.coordinates;
    const hasCoords = Array.isArray(coords) && coords.length >= 2;
    const distance =
      pos && hasCoords ? distanceMeters(pos.lon, pos.lat, coords[0], coords[1]) : null;
    const radius = Number(zone.radius) || 500;

    return {
      zone,
      lon: hasCoords ? coords[0] : null,
      lat: hasCoords ? coords[1] : null,
      distance,
      isInside: distance !== null && distance <= radius
    };
  });

  if (pos) {
    list.sort((a, b) => {
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    });
  }

  return list;
});

function isSimulatedHere(zone) {
  return simulatedPosition.value?.label === zone.name;
}

function handleSimulate(item) {
  if (item.lon === null || item.lat === null) return;
  simulatePosition(item.lon, item.lat, item.zone.name);
}

function handleConfirmDelete(zone) {
  confirmingDeleteId.value = null;
  emit('delete-zone', zone);
}
</script>

<template>
  <section class="stack">
    <div class="row-between">
      <h2 class="list-title">Zones musicales</h2>
      <span v-if="activePosition" class="muted list-hint">Triées par proximité</span>
    </div>

    <div v-if="!enrichedZones.length" class="card">
      <p class="muted empty-text">Aucune zone disponible pour le moment.</p>
    </div>

    <div v-else class="zone-grid">
      <article
        v-for="item in enrichedZones"
        :key="item.zone._id"
        class="card zone-card"
        :class="{ 'zone-card-active': item.zone._id === selectedZoneId }"
      >
        <div class="row-between">
          <h3 class="zone-name">{{ item.zone.name }}</h3>
          <div class="row">
            <span v-if="item.isInside" class="badge badge-success">Dans la zone</span>
            <span v-else-if="item.distance !== null" class="badge">
              {{ formatDistance(item.distance) }}
            </span>
            <span class="badge">{{ item.zone.radius || 500 }} m</span>
          </div>
        </div>

        <p v-if="item.zone.description" class="muted zone-desc">
          {{ item.zone.description }}
        </p>

        <div class="row zone-actions">
          <button
            type="button"
            class="btn btn-primary btn-sm"
            @click="$emit('select-zone', item.zone)"
          >
            Ouvrir la zone
          </button>

          <button
            type="button"
            class="btn btn-sm"
            :class="{ 'btn-simulated': isSimulatedHere(item.zone) }"
            :disabled="item.lon === null || item.lat === null"
            @click="handleSimulate(item)"
          >
            {{
              isSimulatedHere(item.zone)
                ? 'Position simulée ici'
                : 'Simuler ma position ici'
            }}
          </button>
        </div>

        <!-- Actions d'administration (visibles uniquement pour les admins) -->
        <div v-if="isAdmin" class="row admin-actions">
          <button
            type="button"
            class="btn btn-sm"
            @click="$emit('edit-zone', item.zone)"
          >
            Modifier
          </button>

          <template v-if="confirmingDeleteId === item.zone._id">
            <button
              type="button"
              class="btn btn-danger btn-sm"
              @click="handleConfirmDelete(item.zone)"
            >
              Confirmer la suppression
            </button>
            <button
              type="button"
              class="btn btn-sm"
              @click="confirmingDeleteId = null"
            >
              Annuler
            </button>
          </template>

          <button
            v-else
            type="button"
            class="btn btn-danger btn-sm"
            @click="confirmingDeleteId = item.zone._id"
          >
            Supprimer
          </button>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.list-title {
  margin: 0;
  font-size: 1.15rem;
}

.list-hint {
  font-size: 0.8125rem;
}

.empty-text {
  margin: 0;
}

.zone-grid {
  display: grid;
  gap: 0.75rem;
}

.zone-card {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.zone-card-active {
  border-color: var(--accent);
}

.zone-name {
  margin: 0;
  font-size: 1.05rem;
}

.zone-desc {
  margin: 0;
  font-size: 0.875rem;
}

.zone-actions {
  margin-block-start: 0.25rem;
}

.btn-simulated {
  border-color: var(--warning);
  background: var(--warning-soft);
  color: var(--warning);
}

.admin-actions {
  padding-block-start: 0.65rem;
  border-block-start: 1px solid var(--border);
}
</style>
