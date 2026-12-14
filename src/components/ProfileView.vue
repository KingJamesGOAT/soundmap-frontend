<script setup>
/**
 * ============================================================================
 * VUE PROFIL UTILISATEUR & STATUT TEMPS RÉEL (SoundMap — Steve)
 * ============================================================================
 * Affiche les informations du compte connecté (GET /api/users/me),
 * l'état de la connexion WebSocket wsmini, un test RPC `ping` et la déconnexion.
 */

import { ref, computed } from 'vue';
import { useAuth } from '../composables/useAuth.js';
import { wsStatus, wsAuthenticated, wsError, pingWS } from '../services/ws.js';

const emit = defineEmits(['logged-out']);

const { user, isAdmin, fetchMe, logout } = useAuth();

const refreshing = ref(false);
const pingResult = ref('');
const pingError = ref('');

const formattedCreatedAt = computed(() => {
  if (!user.value?.createdAt) return '—';
  try {
    return new Intl.DateTimeFormat('fr-CH', {
      dateStyle: 'long'
    }).format(new Date(user.value.createdAt));
  } catch {
    return user.value.createdAt;
  }
});

const wsBadgeClass = computed(() => {
  if (wsStatus.value === 'connected') return 'badge-success';
  if (wsStatus.value === 'connecting') return 'badge-warning';
  return 'badge-danger';
});

const wsStatusLabel = computed(() => {
  if (wsStatus.value === 'connected') return 'Connecté';
  if (wsStatus.value === 'connecting') return 'Connexion…';
  if (wsStatus.value === 'error') return 'Erreur';
  return 'Déconnecté';
});

async function handleRefreshProfile() {
  refreshing.value = true;
  try {
    await fetchMe();
  } finally {
    refreshing.value = false;
  }
}

async function handlePing() {
  pingResult.value = '';
  pingError.value = '';
  try {
    const res = await pingWS();
    pingResult.value = `Serveur temps réel OK (${res.latencyMs} ms)`;
  } catch (err) {
    pingError.value = err?.message || 'Échec du ping WebSocket.';
  }
}

function handleLogout() {
  logout();
  emit('logged-out');
}
</script>

<template>
  <section class="stack profile-container">
    <article class="card">
      <div class="row-between">
        <div>
          <h2 class="profile-username">{{ user?.username }}</h2>
          <p class="muted profile-meta">Membre depuis le {{ formattedCreatedAt }}</p>
        </div>
        <span class="badge" :class="isAdmin ? 'badge-success' : ''">
          {{ isAdmin ? 'Administrateur' : 'Membre' }}
        </span>
      </div>

      <dl class="profile-details">
        <div class="profile-detail-row">
          <dt>Identifiant</dt>
          <dd><code>{{ user?._id }}</code></dd>
        </div>
        <div class="profile-detail-row">
          <dt>Droits</dt>
          <dd>
            {{
              isAdmin
                ? 'Gestion complète des zones, musiques, votes et chat'
                : 'Dépôt de musiques, votes temps réel et chat'
            }}
          </dd>
        </div>
      </dl>

      <div class="row profile-actions">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="refreshing"
          @click="handleRefreshProfile"
        >
          {{ refreshing ? 'Actualisation…' : 'Actualiser le profil' }}
        </button>
        <button type="button" class="btn btn-danger btn-sm" @click="handleLogout">
          Se déconnecter
        </button>
      </div>
    </article>

    <article class="card">
      <div class="row-between">
        <h3 class="section-title">Connexion temps réel (wsmini)</h3>
        <span class="badge" :class="wsBadgeClass">{{ wsStatusLabel }}</span>
      </div>

      <p class="muted ws-info">
        Mode :
        <strong>
          {{ wsAuthenticated ? 'Authentifié (lecture + chat actif)' : 'Invité (lecture seule)' }}
        </strong>
      </p>

      <div v-if="wsError" class="alert alert-error" role="alert">
        {{ wsError }}
      </div>
      <div v-if="pingResult" class="alert alert-success" role="status" aria-live="polite">
        {{ pingResult }}
      </div>
      <div v-if="pingError" class="alert alert-error" role="alert">
        {{ pingError }}
      </div>

      <div class="profile-actions">
        <button
          type="button"
          class="btn btn-sm"
          :disabled="wsStatus !== 'connected'"
          @click="handlePing"
        >
          Tester la connexion (Ping RPC)
        </button>
      </div>
    </article>
  </section>
</template>

<style scoped>
.profile-container {
  max-inline-size: 560px;
  margin-inline: auto;
}

.profile-username {
  margin: 0;
  font-size: 1.35rem;
}

.profile-meta {
  margin: 0.2rem 0 0;
  font-size: 0.875rem;
}

.profile-details {
  margin: 1rem 0;
  padding: 0.75rem 0;
  border-block: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.profile-detail-row {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  flex-wrap: wrap;
  font-size: 0.875rem;
}

.profile-detail-row dt {
  color: var(--text-muted);
  font-weight: 600;
}

.profile-detail-row dd {
  margin: 0;
}

.section-title {
  margin: 0;
  font-size: 1rem;
}

.ws-info {
  margin: 0.5rem 0 0.75rem;
  font-size: 0.875rem;
}

.profile-actions {
  margin-block-start: 0.75rem;
}
</style>
