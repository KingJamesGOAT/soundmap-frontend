<script setup>
/**
 * ============================================================================
 * FORMULAIRE DE DÉPÔT ET ÉDITION D'UNE MUSIQUE (Nabil — feature/musics-votes)
 * ============================================================================
 * - Création (POST /api/musics) avec vérification GPS : userCoordinates [lon, lat]
 * - Édition (PATCH /api/musics/:id) des métadonnées par l'auteur ou un admin
 * - Propose un bouton de simulation GPS dans la zone pour faciliter les tests
 */

import { ref, computed, watch } from 'vue';
import { apiPost, apiPatch } from '../services/api.js';
import {
  useGeolocation,
  distanceMeters,
  formatDistance
} from '../composables/useGeolocation.js';

const props = defineProps({
  zone: {
    type: Object,
    required: true
  },
  editingMusic: {
    type: Object,
    default: null
  }
});

const emit = defineEmits(['saved', 'cancel']);

const { activePosition, isSimulated, simulatePosition } = useGeolocation();

const GENRE_SUGGESTIONS = [
  'Electro',
  'Synthpop',
  'Rock',
  'Pop',
  'Hip-Hop',
  'Rap',
  'House',
  'Techno',
  'Jazz',
  'Indie',
  'R&B',
  'Classique'
];

const title = ref('');
const artist = ref('');
const genre = ref('');
const url = ref('');
const submitting = ref(false);
const errorMessage = ref('');

const isEditing = computed(() => Boolean(props.editingMusic?._id));

const zoneCoords = computed(() => {
  const coords = props.zone?.location?.coordinates;
  return Array.isArray(coords) && coords.length >= 2 ? coords : null;
});

const distanceToZone = computed(() => {
  if (!activePosition.value || !zoneCoords.value) return null;
  return distanceMeters(
    activePosition.value.lon,
    activePosition.value.lat,
    zoneCoords.value[0],
    zoneCoords.value[1]
  );
});

const isInsideZone = computed(() => {
  if (distanceToZone.value === null) return false;
  const radius = Number(props.zone?.radius) || 500;
  return distanceToZone.value <= radius;
});

function resetForm() {
  title.value = '';
  artist.value = '';
  genre.value = '';
  url.value = '';
  errorMessage.value = '';
}

watch(
  () => props.editingMusic,
  (music) => {
    errorMessage.value = '';
    if (music) {
      title.value = music.title || '';
      artist.value = music.artist || '';
      genre.value = music.genre || '';
      url.value = music.url || '';
    } else {
      resetForm();
    }
  },
  { immediate: true }
);

function handleSimulateInZone() {
  if (!zoneCoords.value) return;
  simulatePosition(zoneCoords.value[0], zoneCoords.value[1], props.zone.name);
  errorMessage.value = '';
}

async function handleSubmit() {
  errorMessage.value = '';

  const cleanTitle = title.value.trim();
  const cleanArtist = artist.value.trim();
  const cleanGenre = genre.value.trim();
  const cleanUrl = url.value.trim();

  if (!cleanTitle || !cleanArtist || !cleanUrl) {
    errorMessage.value = 'Le titre, l’artiste et le lien d’écoute sont obligatoires.';
    return;
  }

  if (!isEditing.value && !activePosition.value) {
    errorMessage.value =
      'Position GPS requise pour déposer une musique. Cliquez sur « Simuler ma position dans cette zone ».';
    return;
  }

  submitting.value = true;
  try {
    let savedMusic;

    if (isEditing.value) {
      savedMusic = await apiPatch(`/musics/${props.editingMusic._id}`, {
        title: cleanTitle,
        artist: cleanArtist,
        genre: cleanGenre,
        url: cleanUrl
      });
    } else {
      // Le backend attend userCoordinates au format GeoJSON [longitude, latitude]
      savedMusic = await apiPost('/musics', {
        title: cleanTitle,
        artist: cleanArtist,
        genre: cleanGenre,
        url: cleanUrl,
        zoneId: props.zone._id,
        userCoordinates: [activePosition.value.lon, activePosition.value.lat]
      });
      resetForm();
    }

    emit('saved', savedMusic);
  } catch (err) {
    errorMessage.value = err?.message || "Erreur lors de l'enregistrement du morceau.";
  } finally {
    submitting.value = false;
  }
}

function handleCancel() {
  resetForm();
  emit('cancel');
}
</script>

<template>
  <section class="card">
    <div class="row-between form-header">
      <h3 id="music-form-heading" class="form-title">
        {{ isEditing ? `Modifier : ${editingMusic.title}` : `Déposer une musique dans ${zone.name}` }}
      </h3>
      <button type="button" class="btn btn-sm" @click="handleCancel">Fermer</button>
    </div>

    <!-- Statut GPS requis uniquement à la création -->
    <div v-if="!isEditing" class="gps-status-box">
      <div v-if="activePosition" class="row-between">
        <span class="badge" :class="isInsideZone ? 'badge-success' : 'badge-warning'">
          {{
            isInsideZone
              ? `Dans la zone (${formatDistance(distanceToZone)})`
              : `Hors rayon (${formatDistance(distanceToZone)} / ${zone.radius || 500} m)`
          }}
        </span>
        <span class="muted gps-mode">
          {{ isSimulated ? 'Position simulée' : 'GPS réel' }}
        </span>
      </div>

      <p v-else class="muted gps-missing">
        Aucune position GPS active. La vérification géographique est requise pour déposer un morceau.
      </p>

      <button
        v-if="(!activePosition || !isInsideZone) && zoneCoords"
        type="button"
        class="btn btn-sm"
        @click="handleSimulateInZone"
      >
        Simuler ma position dans cette zone
      </button>
    </div>

    <div v-if="errorMessage" class="alert alert-error form-alert" role="alert" aria-live="assertive">
      {{ errorMessage }}
    </div>

    <form aria-labelledby="music-form-heading" @submit.prevent="handleSubmit">
      <div class="form-group">
        <label class="form-label" for="music-title">
          Titre <span aria-hidden="true">*</span>
        </label>
        <input
          id="music-title"
          v-model="title"
          name="title"
          type="text"
          class="form-input"
          required
          placeholder="Ex : Get Lucky"
          @input="errorMessage = ''"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="music-artist">
          Artiste <span aria-hidden="true">*</span>
        </label>
        <input
          id="music-artist"
          v-model="artist"
          name="artist"
          type="text"
          class="form-input"
          required
          placeholder="Ex : Daft Punk"
          @input="errorMessage = ''"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="music-genre-input">Genre musical</label>
        <input
          id="music-genre-input"
          v-model="genre"
          name="genre"
          type="text"
          list="soundmap-genre-list"
          class="form-input"
          placeholder="Ex : Electro, Rock, Jazz…"
        />
        <datalist id="soundmap-genre-list">
          <option v-for="g in GENRE_SUGGESTIONS" :key="g" :value="g" />
        </datalist>
      </div>

      <div class="form-group">
        <label class="form-label" for="music-url">
          Lien d'écoute (Spotify, YouTube, Apple Music) <span aria-hidden="true">*</span>
        </label>
        <input
          id="music-url"
          v-model="url"
          name="url"
          type="url"
          class="form-input"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          required
          placeholder="https://open.spotify.com/track/..."
          @input="errorMessage = ''"
        />
      </div>

      <div class="row">
        <button type="submit" class="btn btn-primary" :disabled="submitting">
          {{
            submitting
              ? 'Enregistrement…'
              : isEditing
                ? 'Enregistrer les modifications'
                : 'Publier le morceau'
          }}
        </button>
        <button type="button" class="btn" @click="handleCancel">Annuler</button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.form-header {
  margin-block-end: 0.75rem;
}

.form-title {
  margin: 0;
  font-size: 1.05rem;
}

.gps-status-box {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  padding: 0.75rem;
  margin-block-end: 1rem;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
}

.gps-mode,
.gps-missing {
  margin: 0;
  font-size: 0.8125rem;
}

.form-alert {
  margin-block-end: 1rem;
}
</style>
