<script setup>
/**
 * Barre de recherche, filtre par genre, tri et pagination des musiques d'une zone.
 * Composant contrôlé : le parent garde l'état via `v-model:filters` et `v-model:page`.
 */
import { ref, watch, onUnmounted } from 'vue';

const props = defineProps({
  filters: {
    type: Object,
    default: () => ({ search: '', genre: '', sort: 'recent' })
  },
  page: {
    type: Number,
    default: 1
  },
  totalPages: {
    type: Number,
    default: 1
  },
  totalItems: {
    type: Number,
    default: 0
  }
});

const emit = defineEmits(['update:filters', 'update:page']);

// Genres proposés en suggestion (saisie libre toujours possible)
const GENRE_SUGGESTIONS = [
  'Electro',
  'Hip-Hop',
  'Jazz',
  'Pop',
  'R&B',
  'Rap',
  'Reggae',
  'Rock',
  'Synthpop',
  'Techno'
];

const SEARCH_DEBOUNCE_MS = 350;

// Copies locales pour une saisie fluide (la recherche est envoyée avec un délai)
const searchInput = ref(props.filters.search || '');
const genreInput = ref(props.filters.genre || '');

let searchTimer = null;

// Resynchronise les champs si le parent réinitialise les filtres
watch(
  () => props.filters,
  (next) => {
    if ((next.search || '') !== searchInput.value) searchInput.value = next.search || '';
    if ((next.genre || '') !== genreInput.value) genreInput.value = next.genre || '';
  },
  { deep: true }
);

/**
 * Émet une nouvelle version des filtres et revient à la page 1
 * (les résultats changent, l'ancienne page peut ne plus exister).
 */
function updateFilters(patch) {
  emit('update:filters', { ...props.filters, ...patch });
  if (props.page !== 1) emit('update:page', 1);
}

function onSearchInput() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    updateFilters({ search: searchInput.value.trim() });
  }, SEARCH_DEBOUNCE_MS);
}

function onGenreChange() {
  updateFilters({ genre: genreInput.value.trim() });
}

function onSortChange(event) {
  updateFilters({ sort: event.target.value });
}

function resetFilters() {
  clearTimeout(searchTimer);
  searchInput.value = '';
  genreInput.value = '';
  updateFilters({ search: '', genre: '', sort: 'recent' });
}

function goToPage(target) {
  const safeTotal = Math.max(1, props.totalPages);
  const next = Math.min(Math.max(1, target), safeTotal);
  if (next !== props.page) emit('update:page', next);
}

onUnmounted(() => clearTimeout(searchTimer));
</script>

<template>
  <section class="card filters" aria-label="Filtres et pagination des musiques">
    <div class="filters-grid">
      <div class="form-group filters-search">
        <label class="form-label" for="music-search">Rechercher</label>
        <input
          id="music-search"
          v-model="searchInput"
          class="form-input"
          type="search"
          placeholder="Titre ou artiste…"
          autocomplete="off"
          @input="onSearchInput"
        />
      </div>

      <div class="form-group">
        <label class="form-label" for="music-genre">Genre</label>
        <input
          id="music-genre"
          v-model="genreInput"
          class="form-input"
          type="text"
          list="music-genre-suggestions"
          placeholder="Tous les genres"
          autocomplete="off"
          @change="onGenreChange"
        />
        <datalist id="music-genre-suggestions">
          <option v-for="genre in GENRE_SUGGESTIONS" :key="genre" :value="genre" />
        </datalist>
      </div>

      <div class="form-group">
        <label class="form-label" for="music-sort">Trier par</label>
        <select
          id="music-sort"
          class="form-select"
          :value="filters.sort || 'recent'"
          @change="onSortChange"
        >
          <option value="recent">Plus récentes</option>
          <option value="popular">Plus populaires</option>
        </select>
      </div>
    </div>

    <div class="row-between">
      <span class="muted filters-count" aria-live="polite">
        {{ totalItems }} musique{{ totalItems > 1 ? 's' : '' }}
      </span>
      <button
        v-if="filters.search || filters.genre || (filters.sort && filters.sort !== 'recent')"
        class="btn btn-sm"
        type="button"
        @click="resetFilters"
      >
        Réinitialiser
      </button>
    </div>

    <nav class="pagination" aria-label="Pagination des musiques">
      <button
        class="btn btn-sm"
        type="button"
        :disabled="page <= 1"
        @click="goToPage(page - 1)"
      >
        ← Précédent
      </button>
      <span class="pagination-counter" aria-current="page">
        Page {{ page }} / {{ Math.max(1, totalPages) }}
      </span>
      <button
        class="btn btn-sm"
        type="button"
        :disabled="page >= totalPages"
        @click="goToPage(page + 1)"
      >
        Suivant →
      </button>
    </nav>
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.filters-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0 0.75rem;
}

.filters-grid .form-group {
  margin-block-end: 0.5rem;
}

.filters-count {
  font-size: 0.875rem;
}

.pagination {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.pagination-counter {
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

@media (min-width: 640px) {
  .filters-grid {
    grid-template-columns: 2fr 1fr 1fr;
  }
}
</style>
