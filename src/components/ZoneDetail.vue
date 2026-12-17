<script setup>
/**
 * ============================================================================
 * VUE DÉTAIL D'UNE ZONE : MUSIQUES, VOTES TEMPS RÉEL, FILTRES & CHAT
 * (Nabil — feature/musics-votes)
 * ============================================================================
 * - Charge GET /api/musics avec pagination, filtres et tri
 * - Synchronise en direct les créations, éditions, suppressions et votes via wsmini
 * - Intègre MusicFilters et ZoneChat (Luka) + MusicCard et MusicForm (Nabil)
 */

import { ref, watch, onMounted, onUnmounted } from 'vue';
import { apiGet, apiPost, apiDelete } from '../services/api.js';
import { subscribeSoundMap } from '../services/ws.js';
import { useAuth } from '../composables/useAuth.js';

import MusicFilters from './MusicFilters.vue';
import MusicCard from './MusicCard.vue';
import MusicForm from './MusicForm.vue';
import ZoneChat from './ZoneChat.vue';

const props = defineProps({
  zone: {
    type: Object,
    required: true
  }
});

defineEmits(['back']);

const { user, isAuthenticated } = useAuth();

const musics = ref([]);
const loading = ref(false);
const errorMessage = ref('');

const filters = ref({
  search: '',
  genre: '',
  sort: 'recent'
});
const page = ref(1);
const totalPages = ref(1);
const totalItems = ref(0);

const showForm = ref(false);
const editingMusic = ref(null);
const votingId = ref(null);

let unsubscribeSoundMap = null;

/**
 * Charge la liste paginée et filtrée des musiques de la zone courante.
 */
async function loadMusics({ silent = false } = {}) {
  if (!props.zone?._id) return;

  if (!silent) {
    loading.value = true;
    errorMessage.value = '';
  }

  try {
    const params = new URLSearchParams({
      zone: props.zone._id,
      page: String(page.value),
      limit: '10',
      sort: filters.value.sort || 'recent'
    });

    if (filters.value.genre) {
      params.set('genre', filters.value.genre);
    }
    if (filters.value.search) {
      params.set('search', filters.value.search);
    }

    const res = await apiGet(`/musics?${params.toString()}`);
    musics.value = Array.isArray(res?.data) ? res.data : [];
    page.value = res?.page ?? page.value;
    totalPages.value = res?.totalPages ?? 1;
    totalItems.value = res?.totalItems ?? musics.value.length;
  } catch (err) {
    if (!silent) {
      errorMessage.value = err?.message || 'Impossible de charger les musiques de cette zone.';
    }
  } finally {
    if (!silent) {
      loading.value = false;
    }
  }
}

/**
 * Enregistre un vote Up/Down et met à jour l'état local immédiatement.
 */
async function handleVote({ musicId, type }) {
  if (!isAuthenticated.value || !musicId) return;
  votingId.value = musicId;
  errorMessage.value = '';

  try {
    const res = await apiPost(`/musics/${musicId}/vote`, { type });
    const myId = user.value?._id ? String(user.value._id) : null;

    musics.value = musics.value.map((m) => {
      if (m._id !== musicId) return m;

      let upvotes = Array.isArray(m.upvotes) ? [...m.upvotes] : [];
      let downvotes = Array.isArray(m.downvotes) ? [...m.downvotes] : [];

      if (myId) {
        const hadUp = upvotes.some((id) => String(id) === myId);
        const hadDown = downvotes.some((id) => String(id) === myId);

        if (type === 'up') {
          downvotes = downvotes.filter((id) => String(id) !== myId);
          upvotes = hadUp ? upvotes.filter((id) => String(id) !== myId) : [...upvotes, myId];
        } else {
          upvotes = upvotes.filter((id) => String(id) !== myId);
          downvotes = hadDown
            ? downvotes.filter((id) => String(id) !== myId)
            : [...downvotes, myId];
        }
      }

      return {
        ...m,
        score: res.score,
        upvotesCount: res.upvotesCount,
        downvotesCount: res.downvotesCount,
        upvotes,
        downvotes
      };
    });
  } catch (err) {
    errorMessage.value = err?.message || 'Erreur lors du vote.';
  } finally {
    votingId.value = null;
  }
}

function handleOpenCreate() {
  editingMusic.value = null;
  showForm.value = !showForm.value;
}

function handleEditMusic(music) {
  editingMusic.value = music;
  showForm.value = true;
}

function handleMusicSaved() {
  showForm.value = false;
  editingMusic.value = null;
  loadMusics();
}

function handleCancelForm() {
  showForm.value = false;
  editingMusic.value = null;
}

async function handleDeleteMusic(musicId) {
  errorMessage.value = '';
  try {
    await apiDelete(`/musics/${musicId}`);
    musics.value = musics.value.filter((m) => m._id !== musicId);
    totalItems.value = Math.max(0, totalItems.value - 1);
  } catch (err) {
    errorMessage.value = err?.message || 'Erreur lors de la suppression de la musique.';
  }
}

function handleFiltersUpdate(nextFilters) {
  filters.value = { ...nextFilters };
  page.value = 1;
  loadMusics();
}

function handlePageUpdate(nextPage) {
  if (nextPage === page.value) return;
  page.value = nextPage;
  loadMusics();
}

/**
 * Synchronisation temps réel via le canal `soundmap` de wsmini.
 */
function handleRealtimeEvent(event) {
  if (!event?.type || !props.zone?._id) return;
  if (event.zoneId && String(event.zoneId) !== String(props.zone._id)) return;

  if (event.type === 'music:created') {
    loadMusics({ silent: true });
  } else if (event.type === 'music:updated' && event.music) {
    musics.value = musics.value.map((m) =>
      m._id === event.music._id ? { ...m, ...event.music } : m
    );
  } else if (event.type === 'music:deleted' && event.musicId) {
    const before = musics.value.length;
    musics.value = musics.value.filter((m) => m._id !== event.musicId);
    if (musics.value.length < before) {
      totalItems.value = Math.max(0, totalItems.value - 1);
    }
  } else if (event.type === 'music:voted' && event.musicId) {
    musics.value = musics.value.map((m) =>
      m._id === event.musicId
        ? {
            ...m,
            score: event.score,
            upvotesCount: event.upvotesCount,
            downvotesCount: event.downvotesCount
          }
        : m
    );
  }
}

watch(
  () => props.zone._id,
  () => {
    filters.value = { search: '', genre: '', sort: 'recent' };
    page.value = 1;
    showForm.value = false;
    editingMusic.value = null;
    loadMusics();
  }
);

onMounted(() => {
  loadMusics();
  unsubscribeSoundMap = subscribeSoundMap(handleRealtimeEvent);
});

onUnmounted(() => {
  if (unsubscribeSoundMap) {
    unsubscribeSoundMap();
    unsubscribeSoundMap = null;
  }
});
</script>

<template>
  <section class="stack">
    <!-- En-tête de la zone -->
    <header class="card stack">
      <div class="row-between">
        <div>
          <h2 class="zone-title">{{ zone.name }}</h2>
          <p v-if="zone.description" class="muted zone-desc">{{ zone.description }}</p>
        </div>
        <button type="button" class="btn btn-sm" @click="$emit('back')">
          ← Retour à la carte
        </button>
      </div>

      <div class="row-between">
        <div class="row">
          <span class="badge badge-success">Rayon : {{ zone.radius || 500 }} m</span>
          <span class="badge">{{ totalItems }} morceau{{ totalItems > 1 ? 'x' : '' }}</span>
        </div>

        <button
          v-if="isAuthenticated"
          type="button"
          class="btn btn-primary btn-sm"
          @click="handleOpenCreate"
        >
          {{ showForm && !editingMusic ? 'Fermer le formulaire' : '+ Déposer une musique' }}
        </button>
        <span v-else class="muted login-hint">
          Connectez-vous (Profil) pour déposer ou voter.
        </span>
      </div>
    </header>

    <div v-if="errorMessage" class="alert alert-error" role="alert">
      {{ errorMessage }}
    </div>

    <!-- Formulaire de dépôt / édition -->
    <MusicForm
      v-if="showForm && isAuthenticated"
      :zone="zone"
      :editing-music="editingMusic"
      @saved="handleMusicSaved"
      @cancel="handleCancelForm"
    />

    <!-- Filtres, tri et pagination (Luka) -->
    <MusicFilters
      :filters="filters"
      :page="page"
      :total-pages="totalPages"
      :total-items="totalItems"
      @update:filters="handleFiltersUpdate"
      @update:page="handlePageUpdate"
    />

    <!-- Liste des musiques -->
    <div v-if="loading && !musics.length" class="card">
      <p class="muted empty-text">Chargement des morceaux de la zone…</p>
    </div>

    <div v-else-if="!musics.length" class="card">
      <p class="muted empty-text">
        Aucun morceau trouvé dans cette zone pour ces critères.
      </p>
    </div>

    <div v-else class="stack">
      <MusicCard
        v-for="music in musics"
        :key="music._id"
        :music="music"
        :current-user="user"
        :voting="votingId === music._id"
        @vote="handleVote"
        @edit="handleEditMusic"
        @delete="handleDeleteMusic"
      />
    </div>

    <!-- Chat temps réel de la zone (Luka) -->
    <ZoneChat :zone-id="zone._id" :zone-name="zone.name" />
  </section>
</template>

<style scoped>
.zone-title {
  margin: 0;
  font-size: 1.25rem;
}

.zone-desc {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
}

.login-hint,
.empty-text {
  margin: 0;
  font-size: 0.875rem;
}
</style>
