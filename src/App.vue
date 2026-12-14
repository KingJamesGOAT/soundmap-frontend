<script setup>
/**
 * ============================================================================
 * COMPOSANT RACINE SOUNDMAP (Vue 3 — Mobile-First)
 * ============================================================================
 * - Initialise la session utilisateur (useAuth) et le WebSocket temps réel (wsmini)
 * - Charge la liste des zones (GET /api/zones) et la maintient synchronisée en direct
 * - Gère la navigation simple par onglets (Carte / Stats / Profil) sans vue-router
 */

import { ref, onMounted, onUnmounted } from 'vue';
import { apiGet, apiDelete } from './services/api.js';
import { wsStatus, subscribeSoundMap, disconnectWS } from './services/ws.js';
import { useAuth } from './composables/useAuth.js';

import AuthView from './components/AuthView.vue';
import ProfileView from './components/ProfileView.vue';
import ZoneMap from './components/ZoneMap.vue';
import ZoneList from './components/ZoneList.vue';
import AdminZoneForm from './components/AdminZoneForm.vue';
import ZoneDetail from './components/ZoneDetail.vue';
import StatsView from './components/StatsView.vue';

const { user, isAuthenticated, isAdmin, authReady, initAuth } = useAuth();

const activeTab = ref('map'); // 'map' | 'stats' | 'profile'
const zones = ref([]);
const zonesLoading = ref(false);
const zonesError = ref('');
const selectedZone = ref(null);
const editingZone = ref(null);

let unsubscribeSoundMap = null;

/**
 * Charge toutes les zones géographiques depuis l'API REST.
 */
async function loadZones() {
  zonesLoading.value = true;
  zonesError.value = '';
  try {
    zones.value = await apiGet('/zones');
  } catch (err) {
    zonesError.value = err?.message || 'Impossible de charger les zones.';
  } finally {
    zonesLoading.value = false;
  }
}

/**
 * Synchronise la liste locale des zones lors d'événements WebSocket `soundmap`.
 */
function handleSoundMapEvent(event) {
  if (!event?.type) return;

  if (event.type === 'zone:created' && event.zone) {
    const exists = zones.value.some((z) => z._id === event.zone._id);
    if (!exists) {
      zones.value = [event.zone, ...zones.value];
    }
  } else if (event.type === 'zone:updated' && event.zone) {
    zones.value = zones.value.map((z) => (z._id === event.zone._id ? event.zone : z));
    if (selectedZone.value?._id === event.zone._id) {
      selectedZone.value = event.zone;
    }
  } else if (event.type === 'zone:deleted' && event.zoneId) {
    zones.value = zones.value.filter((z) => z._id !== event.zoneId);
    if (selectedZone.value?._id === event.zoneId) {
      selectedZone.value = null;
    }
  }
}

function handleSelectZone(zone) {
  selectedZone.value = zone;
  activeTab.value = 'map';
}

function handleZoneSaved(savedZone) {
  if (savedZone?._id) {
    const exists = zones.value.some((z) => z._id === savedZone._id);
    zones.value = exists
      ? zones.value.map((z) => (z._id === savedZone._id ? savedZone : z))
      : [savedZone, ...zones.value];
  } else {
    loadZones();
  }
  editingZone.value = null;
}

async function handleDeleteZone(zone) {
  if (!zone?._id) return;
  try {
    await apiDelete(`/zones/${zone._id}`);
    zones.value = zones.value.filter((z) => z._id !== zone._id);
    if (selectedZone.value?._id === zone._id) {
      selectedZone.value = null;
    }
  } catch (err) {
    zonesError.value = err?.message || 'Erreur lors de la suppression de la zone.';
  }
}

function handleTabChange(tab) {
  activeTab.value = tab;
  if (tab === 'map' && !zones.value.length && !zonesLoading.value) {
    loadZones();
  }
}

onMounted(async () => {
  unsubscribeSoundMap = subscribeSoundMap(handleSoundMapEvent);
  await Promise.all([initAuth(), loadZones()]);
});

onUnmounted(() => {
  if (unsubscribeSoundMap) unsubscribeSoundMap();
  disconnectWS();
});
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <h1 class="app-brand">
        <span class="app-brand-dot" aria-hidden="true"></span>
        SoundMap
      </h1>

      <div class="row">
        <span
          class="badge"
          :class="{
            'badge-success': wsStatus === 'connected',
            'badge-warning': wsStatus === 'connecting',
            'badge-danger': wsStatus === 'disconnected' || wsStatus === 'error'
          }"
          title="État de la connexion WebSocket temps réel"
        >
          {{
            wsStatus === 'connected'
              ? 'Live'
              : wsStatus === 'connecting'
                ? 'Connexion…'
                : 'Hors ligne'
          }}
        </span>

        <button
          type="button"
          class="header-user-btn"
          @click="handleTabChange('profile')"
        >
          {{ isAuthenticated ? `@${user.username}` : 'Connexion' }}
        </button>
      </div>
    </header>

    <main class="app-main">
      <!-- Onglet Carte & Zones -->
      <div v-if="activeTab === 'map'" class="stack">
        <div v-if="zonesError" class="alert alert-error" role="alert">
          {{ zonesError }}
        </div>

        <ZoneDetail
          v-if="selectedZone"
          :zone="selectedZone"
          @back="selectedZone = null"
        />

        <template v-else>
          <ZoneMap
            :zones="zones"
            :selected-zone-id="selectedZone?._id ?? null"
            @select-zone="handleSelectZone"
          />

          <ZoneList
            :zones="zones"
            :selected-zone-id="selectedZone?._id ?? null"
            :is-admin="isAdmin"
            @select-zone="handleSelectZone"
            @edit-zone="editingZone = $event"
            @delete-zone="handleDeleteZone"
          />

          <!-- Panneau d'administration des zones (visible uniquement pour les admins) -->
          <AdminZoneForm
            v-if="isAdmin"
            :editing-zone="editingZone"
            @saved="handleZoneSaved"
            @cancel="editingZone = null"
          />
        </template>
      </div>

      <!-- Onglet Statistiques -->
      <StatsView v-else-if="activeTab === 'stats'" />

      <!-- Onglet Profil / Authentification -->
      <div v-else class="stack">
        <p v-if="!authReady" class="muted">Vérification de la session…</p>
        <ProfileView v-else-if="isAuthenticated" />
        <AuthView v-else @authenticated="activeTab = 'map'" />
      </div>
    </main>

    <!-- Navigation inférieure mobile-first -->
    <nav class="bottom-nav" aria-label="Navigation principale">
      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'map' ? 'page' : undefined"
        @click="handleTabChange('map')"
      >
        <span aria-hidden="true">🗺️</span>
        <span>Carte</span>
      </button>

      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'stats' ? 'page' : undefined"
        @click="handleTabChange('stats')"
      >
        <span aria-hidden="true">📊</span>
        <span>Stats</span>
      </button>

      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'profile' ? 'page' : undefined"
        @click="handleTabChange('profile')"
      >
        <span aria-hidden="true">👤</span>
        <span>{{ isAuthenticated ? user.username : 'Profil' }}</span>
      </button>
    </nav>
  </div>
</template>

<style scoped>
.header-user-btn {
  min-block-size: 36px;
  padding: 0.25rem 0.75rem;
  border-radius: 999px;
  border: 1px solid var(--border);
  background: var(--surface-muted);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.header-user-btn:hover {
  border-color: var(--accent);
  color: var(--accent-text);
}
</style>
