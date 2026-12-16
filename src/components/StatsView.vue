<script setup>
/**
 * Vue Statistiques globales et par zone (GET /zones/stats/overview).
 * Se rafraîchit automatiquement à chaque événement du canal `soundmap`.
 */
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { apiGet } from '../services/api.js';
import { subscribeSoundMap } from '../services/ws.js';

const REFRESH_DEBOUNCE_MS = 800;

const globalStats = ref({ totalMusics: 0, totalUsers: 0 });
const zonesStats = ref([]);
const loading = ref(true);
const refreshing = ref(false);
const error = ref('');
const lastUpdate = ref(null);

// Zones triées par nombre de musiques (les plus actives en premier)
const sortedZones = computed(() =>
  [...zonesStats.value].sort(
    (a, b) => (b.totalMusics || 0) - (a.totalMusics || 0) || (b.averageScore || 0) - (a.averageScore || 0)
  )
);

const totalVotes = computed(() =>
  zonesStats.value.reduce(
    (sum, zone) => sum + (zone.totalUpvotes || 0) + (zone.totalDownvotes || 0),
    0
  )
);

const maxMusics = computed(() =>
  Math.max(1, ...zonesStats.value.map((zone) => zone.totalMusics || 0))
);

function formatScore(value) {
  const score = Number(value) || 0;
  return score.toLocaleString('fr-CH', { maximumFractionDigits: 2 });
}

function formatTime(date) {
  return date ? date.toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '';
}

async function loadStats({ silent = false } = {}) {
  if (silent) {
    refreshing.value = true;
  } else {
    loading.value = true;
  }
  error.value = '';

  try {
    const data = await apiGet('/zones/stats/overview');
    globalStats.value = {
      totalMusics: data?.globalStats?.totalMusics ?? 0,
      totalUsers: data?.globalStats?.totalUsers ?? 0
    };
    zonesStats.value = Array.isArray(data?.zonesStats) ? data.zonesStats : [];
    lastUpdate.value = new Date();
  } catch (err) {
    error.value = err?.message || 'Impossible de charger les statistiques.';
  } finally {
    loading.value = false;
    refreshing.value = false;
  }
}

// Plusieurs événements peuvent arriver en rafale (ex: votes) : on regroupe les rechargements
let refreshTimer = null;
function scheduleRefresh() {
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => loadStats({ silent: true }), REFRESH_DEBOUNCE_MS);
}

let unsubscribe = null;

onMounted(() => {
  loadStats();
  unsubscribe = subscribeSoundMap(scheduleRefresh);
});

onUnmounted(() => {
  clearTimeout(refreshTimer);
  if (unsubscribe) unsubscribe();
});
</script>

<template>
  <section class="stack" aria-labelledby="stats-title">
    <div class="row-between">
      <h2 id="stats-title" class="stats-title">Statistiques SoundMap</h2>
      <button
        class="btn btn-sm"
        type="button"
        :disabled="loading || refreshing"
        @click="loadStats({ silent: true })"
      >
        {{ refreshing ? 'Actualisation…' : 'Actualiser' }}
      </button>
    </div>

    <p v-if="lastUpdate" class="muted stats-update" aria-live="polite">
      Mise à jour en temps réel · dernière actualisation à {{ formatTime(lastUpdate) }}
    </p>

    <p v-if="error" class="alert alert-error" role="alert">{{ error }}</p>

    <p v-if="loading" class="card muted">Chargement des statistiques…</p>

    <template v-else-if="!error || zonesStats.length">
      <!-- Chiffres clés globaux -->
      <div class="stats-kpis">
        <div class="card kpi">
          <span class="kpi-value">{{ globalStats.totalMusics }}</span>
          <span class="kpi-label">Musiques partagées</span>
        </div>
        <div class="card kpi">
          <span class="kpi-value">{{ globalStats.totalUsers }}</span>
          <span class="kpi-label">Utilisateurs</span>
        </div>
        <div class="card kpi">
          <span class="kpi-value">{{ zonesStats.length }}</span>
          <span class="kpi-label">Zones</span>
        </div>
        <div class="card kpi">
          <span class="kpi-value">{{ totalVotes }}</span>
          <span class="kpi-label">Votes</span>
        </div>
      </div>

      <!-- Détail par zone -->
      <h3 class="stats-subtitle">Par zone</h3>

      <p v-if="sortedZones.length === 0" class="card muted">
        Aucune zone pour le moment.
      </p>

      <ul v-else class="stats-zones">
        <li v-for="zone in sortedZones" :key="zone.zoneId" class="card stack zone-stat">
          <div class="row-between">
            <strong class="zone-name">{{ zone.zoneName }}</strong>
            <span class="badge badge-success">
              Score moyen {{ formatScore(zone.averageScore) }}
            </span>
          </div>

          <div class="zone-bar" aria-hidden="true">
            <span
              class="zone-bar-fill"
              :style="{ inlineSize: `${((zone.totalMusics || 0) / maxMusics) * 100}%` }"
            ></span>
          </div>

          <dl class="zone-figures">
            <div>
              <dt>Musiques</dt>
              <dd>{{ zone.totalMusics || 0 }}</dd>
            </div>
            <div>
              <dt>Votes positifs</dt>
              <dd class="up">▲ {{ zone.totalUpvotes || 0 }}</dd>
            </div>
            <div>
              <dt>Votes négatifs</dt>
              <dd class="down">▼ {{ zone.totalDownvotes || 0 }}</dd>
            </div>
          </dl>

          <div v-if="zone.genres?.length" class="row">
            <span v-for="genre in zone.genres" :key="genre" class="badge">{{ genre }}</span>
          </div>
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.stats-title {
  margin: 0;
}

.stats-update {
  margin: -0.5rem 0 0;
  font-size: 0.8125rem;
}

.stats-subtitle {
  margin: 0.5rem 0 0;
  font-size: 1.0625rem;
}

.stats-kpis {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;
}

.kpi {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
}

.kpi-value {
  font-size: 1.75rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--accent-text);
  line-height: 1.1;
}

.kpi-label {
  font-size: 0.8125rem;
  color: var(--text-muted);
}

.stats-zones {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.zone-stat {
  gap: 0.75rem;
}

.zone-name {
  font-size: 1rem;
}

.zone-bar {
  block-size: 6px;
  border-radius: 999px;
  background: var(--surface-muted);
  overflow: hidden;
}

.zone-bar-fill {
  display: block;
  block-size: 100%;
  background: var(--accent);
  border-radius: inherit;
  transition: inline-size 0.3s ease;
}

.zone-figures {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.5rem;
  margin: 0;
}

.zone-figures dt {
  font-size: 0.75rem;
  color: var(--text-muted);
}

.zone-figures dd {
  margin: 0;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}

.zone-figures .up {
  color: var(--accent-text);
}

.zone-figures .down {
  color: var(--danger);
}

@media (min-width: 640px) {
  .stats-kpis {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (prefers-reduced-motion: reduce) {
  .zone-bar-fill {
    transition: none;
  }
}
</style>
