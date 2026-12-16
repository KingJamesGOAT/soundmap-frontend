<script setup>
/**
 * ============================================================================
 * FORMULAIRE ADMIN CRUD DES ZONES (Ryad — feature/map-zones)
 * ============================================================================
 * Visible uniquement lorsque user.role === 'admin' (géré par App.vue).
 * Permet de créer une zone (POST /api/zones) ou d'en modifier une (PATCH /api/zones/:id).
 */

import { ref, computed, watch } from 'vue';
import { apiPost, apiPatch } from '../services/api.js';
import { useGeolocation } from '../composables/useGeolocation.js';

const props = defineProps({
  editingZone: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['saved', 'cancel']);

const { activePosition } = useGeolocation();

const name = ref('');
const description = ref('');
const radius = ref(500);
const longitude = ref('6.6412');
const latitude = ref('46.7785');
const submitting = ref(false);
const errorMessage = ref('');
const successMessage = ref('');

const isEditing = computed(() => Boolean(props.editingZone?._id));

function resetForm() {
  name.value = '';
  description.value = '';
  radius.value = 500;
  longitude.value = '6.6412';
  latitude.value = '46.7785';
  errorMessage.value = '';
}

watch(
  () => props.editingZone,
  (zone) => {
    errorMessage.value = '';
    successMessage.value = '';
    if (zone) {
      name.value = zone.name || '';
      description.value = zone.description || '';
      radius.value = Number(zone.radius) || 500;
      const coords = zone.location?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        longitude.value = String(coords[0]);
        latitude.value = String(coords[1]);
      }
    } else {
      resetForm();
    }
  },
  { immediate: true }
);

function fillFromActivePosition() {
  if (!activePosition.value) return;
  longitude.value = String(Number(activePosition.value.lon.toFixed(6)));
  latitude.value = String(Number(activePosition.value.lat.toFixed(6)));
  errorMessage.value = '';
}

async function handleSubmit() {
  errorMessage.value = '';
  successMessage.value = '';

  const cleanName = name.value.trim();
  const numRadius = Number(radius.value);
  const numLon = Number(longitude.value);
  const numLat = Number(latitude.value);

  if (!cleanName) {
    errorMessage.value = 'Le nom de la zone est obligatoire.';
    return;
  }
  if (!Number.isFinite(numRadius) || numRadius < 10) {
    errorMessage.value = 'Le rayon doit être un nombre supérieur ou égal à 10 mètres.';
    return;
  }
  if (!Number.isFinite(numLon) || numLon < -180 || numLon > 180) {
    errorMessage.value = 'La longitude doit être comprise entre -180 et 180.';
    return;
  }
  if (!Number.isFinite(numLat) || numLat < -90 || numLat > 90) {
    errorMessage.value = 'La latitude doit être comprise entre -90 et 90.';
    return;
  }

  // Format GeoJSON strict attendu par le backend : [longitude, latitude]
  const payload = {
    name: cleanName,
    description: description.value.trim(),
    radius: numRadius,
    location: {
      type: 'Point',
      coordinates: [numLon, numLat]
    }
  };

  submitting.value = true;
  try {
    const savedZone = isEditing.value
      ? await apiPatch(`/zones/${props.editingZone._id}`, payload)
      : await apiPost('/zones', payload);

    successMessage.value = isEditing.value
      ? `Zone « ${savedZone.name} » mise à jour.`
      : `Zone « ${savedZone.name} » créée.`;

    if (!isEditing.value) {
      resetForm();
    }

    emit('saved', savedZone);
  } catch (err) {
    errorMessage.value = err?.message || "Erreur lors de l'enregistrement de la zone.";
  } finally {
    submitting.value = false;
  }
}

function handleCancel() {
  resetForm();
  successMessage.value = '';
  emit('cancel');
}
</script>

<template>
  <section class="card">
    <div class="row-between admin-header">
      <h2 id="admin-zone-heading" class="admin-title">
        {{ isEditing ? `Modifier la zone : ${editingZone.name}` : 'Créer une zone (Admin)' }}
      </h2>
      <span class="badge badge-success">Admin</span>
    </div>

    <div v-if="errorMessage" class="alert alert-error admin-alert" role="alert" aria-live="assertive">
      {{ errorMessage }}
    </div>
    <div v-if="successMessage" class="alert alert-success admin-alert" role="status" aria-live="polite">
      {{ successMessage }}
    </div>

    <form aria-labelledby="admin-zone-heading" @submit.prevent="handleSubmit">
      <div class="form-group">
        <label class="form-label" for="zone-name">
          Nom de la zone <span aria-hidden="true">*</span>
        </label>
        <input
          id="zone-name"
          v-model="name"
          name="name"
          type="text"
          class="form-input"
          required
          placeholder="Ex : Campus HEIG-VD Cheseaux"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="zone-desc">Description</label>
        <input
          id="zone-desc"
          v-model="description"
          name="description"
          type="text"
          class="form-input"
          placeholder="Ex : Zone musicale principale du campus"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="zone-radius">
          Rayon en mètres <span aria-hidden="true">*</span>
        </label>
        <input
          id="zone-radius"
          v-model.number="radius"
          name="radius"
          type="number"
          min="10"
          step="10"
          class="form-input"
          required
        />
        <span class="form-hint">Minimum 10 m (défaut : 500 m).</span>
      </div>

      <div class="coords-grid">
        <div class="form-group">
          <label class="form-label" for="zone-lon">
            Longitude (GeoJSON) <span aria-hidden="true">*</span>
          </label>
          <input
            id="zone-lon"
            v-model="longitude"
            name="longitude"
            type="number"
            step="any"
            min="-180"
            max="180"
            class="form-input"
            required
          />
        </div>

        <div class="form-group">
          <label class="form-label" for="zone-lat">
            Latitude (GeoJSON) <span aria-hidden="true">*</span>
          </label>
          <input
            id="zone-lat"
            v-model="latitude"
            name="latitude"
            type="number"
            step="any"
            min="-90"
            max="90"
            class="form-input"
            required
          />
        </div>
      </div>

      <div v-if="activePosition" class="geo-fill-row">
        <button type="button" class="btn btn-sm" @click="fillFromActivePosition">
          Utiliser ma position actuelle ({{ activePosition.lat.toFixed(4) }}, {{ activePosition.lon.toFixed(4) }})
        </button>
      </div>

      <div class="row">
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          {{
            submitting
              ? 'Enregistrement…'
              : isEditing
                ? 'Enregistrer les modifications'
                : 'Créer la zone'
          }}
        </button>

        <button v-if="isEditing" type="button" class="btn" @click="handleCancel">
          Annuler
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.admin-header {
  margin-block-end: 1rem;
}

.admin-title {
  margin: 0;
  font-size: 1.15rem;
}

.admin-alert {
  margin-block-end: 1rem;
}

.coords-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}

.geo-fill-row {
  margin-block-end: 1rem;
}

@media (min-width: 560px) {
  .coords-grid {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
