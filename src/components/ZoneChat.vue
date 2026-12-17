<script setup>
/**
 * Chat temps réel par zone via wsmini (canal `chat`).
 * - Lecture ouverte à tous (visiteurs compris)
 * - Envoi réservé aux utilisateurs connectés (1 à 300 caractères)
 */
import { ref, computed, nextTick, onMounted, onUnmounted, watch } from 'vue';
import {
  subscribeChat,
  publishChatMessage,
  wsStatus,
  wsAuthenticated
} from '../services/ws.js';
import { useAuth } from '../composables/useAuth.js';

const props = defineProps({
  zoneId: {
    type: String,
    required: true
  },
  zoneName: {
    type: String,
    default: ''
  }
});

const MAX_LENGTH = 300;
const MAX_MESSAGES = 100; // Limite l'historique affiché pour garder l'interface fluide

const { user, isAuthenticated } = useAuth();

const messages = ref([]);
const draft = ref('');
const sending = ref(false);
const sendError = ref('');
const listRef = ref(null);

const trimmedDraft = computed(() => draft.value.trim());
const remaining = computed(() => MAX_LENGTH - draft.value.length);
const isConnected = computed(() => wsStatus.value === 'connected');
const canSend = computed(
  () =>
    isAuthenticated.value &&
    isConnected.value &&
    wsAuthenticated.value &&
    trimmedDraft.value.length > 0 &&
    trimmedDraft.value.length <= MAX_LENGTH &&
    !sending.value
);

/**
 * Normalise un message reçu du serveur (le format exact peut varier légèrement).
 */
function normalizeMessage(raw) {
  const author =
    (typeof raw.user === 'string' && raw.user) ||
    raw.username ||
    raw.user?.username ||
    raw.author?.username ||
    (typeof raw.author === 'string' ? raw.author : '') ||
    raw.from ||
    'Anonyme';

  const timestamp = raw.time || raw.createdAt || raw.timestamp || raw.date || Date.now();

  return {
    id: raw._id || raw.id || `${timestamp}-${Math.random().toString(36).slice(2)}`,
    author,
    text: String(raw.text ?? raw.message ?? ''),
    time: new Date(timestamp)
  };
}

function formatTime(date) {
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('fr-CH', { hour: '2-digit', minute: '2-digit' });
}

function toIso(date) {
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

function isOwnMessage(message) {
  return Boolean(user.value && message.author === user.value.username);
}

// Fait défiler la liste jusqu'au dernier message
async function scrollToBottom() {
  await nextTick();
  if (listRef.value) {
    listRef.value.scrollTop = listRef.value.scrollHeight;
  }
}

// Réception des messages du canal `chat` : on ne garde que ceux de la zone affichée
function handleChatMessage(raw) {
  if (!raw || raw.zoneId !== props.zoneId) return;

  messages.value.push(normalizeMessage(raw));
  if (messages.value.length > MAX_MESSAGES) {
    messages.value.splice(0, messages.value.length - MAX_MESSAGES);
  }
  scrollToBottom();
}

async function sendMessage() {
  sendError.value = '';
  if (!canSend.value) return;

  sending.value = true;
  try {
    await publishChatMessage(props.zoneId, trimmedDraft.value);
    draft.value = '';
  } catch (err) {
    sendError.value = err?.message || "Le message n'a pas pu être envoyé.";
  } finally {
    sending.value = false;
  }
}

let unsubscribe = null;

onMounted(() => {
  unsubscribe = subscribeChat(handleChatMessage);
});

onUnmounted(() => {
  if (unsubscribe) unsubscribe();
});

// Changement de zone : on repart d'un chat vide
watch(
  () => props.zoneId,
  () => {
    messages.value = [];
    sendError.value = '';
  }
);
</script>

<template>
  <section class="card chat" aria-labelledby="zone-chat-title">
    <div class="row-between">
      <h3 id="zone-chat-title" class="chat-title">
        Chat en direct<span v-if="zoneName"> · {{ zoneName }}</span>
      </h3>
      <span
        class="badge"
        :class="isConnected ? 'badge-success' : 'badge-warning'"
      >
        {{ isConnected ? 'En ligne' : 'Hors ligne' }}
      </span>
    </div>

    <ul
      ref="listRef"
      class="chat-list"
      role="log"
      aria-live="polite"
      aria-label="Messages du chat"
    >
      <li v-if="messages.length === 0" class="chat-empty muted">
        Aucun message pour l'instant. Lancez la conversation !
      </li>
      <li
        v-for="message in messages"
        :key="message.id"
        class="chat-message"
        :class="{ 'chat-message-own': isOwnMessage(message) }"
      >
        <div class="chat-meta">
          <strong>{{ message.author }}</strong>
          <time :datetime="toIso(message.time)">{{ formatTime(message.time) }}</time>
        </div>
        <p class="chat-text">{{ message.text }}</p>
      </li>
    </ul>

    <form v-if="isAuthenticated" class="chat-form" @submit.prevent="sendMessage">
      <label for="zone-chat-input" class="visually-hidden">Votre message</label>
      <div class="chat-input-row">
        <input
          id="zone-chat-input"
          v-model="draft"
          class="form-input"
          type="text"
          :maxlength="MAX_LENGTH"
          placeholder="Écrire un message…"
          autocomplete="off"
          :disabled="!isConnected"
        />
        <button class="btn btn-primary" type="submit" :disabled="!canSend">
          {{ sending ? 'Envoi…' : 'Envoyer' }}
        </button>
      </div>
      <p class="form-hint" :class="{ 'chat-limit': remaining < 20 }">
        {{ remaining }} caractère{{ remaining > 1 ? 's' : '' }} restant{{ remaining > 1 ? 's' : '' }}
      </p>
      <p v-if="!isConnected" class="form-hint">
        Connexion temps réel en cours… l'envoi sera possible dès qu'elle sera rétablie.
      </p>
      <p v-if="sendError" class="alert alert-error" role="alert">{{ sendError }}</p>
    </form>

    <p v-else class="alert chat-login">
      Connectez-vous depuis l'onglet <strong>Profil</strong> pour participer au chat.
    </p>
  </section>
</template>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.chat-title {
  margin: 0;
  font-size: 1.0625rem;
}

.chat-list {
  list-style: none;
  margin: 0;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  max-block-size: 320px;
  min-block-size: 120px;
  overflow-y: auto;
  background: var(--surface-muted);
  border-radius: var(--radius-sm);
}

.chat-empty {
  margin: auto;
  text-align: center;
  font-size: 0.875rem;
}

.chat-message {
  align-self: flex-start;
  max-inline-size: 85%;
  padding: 0.5rem 0.75rem;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
}

.chat-message-own {
  align-self: flex-end;
  background: var(--accent-soft);
  border-color: #bbf7d0;
}

.chat-meta {
  display: flex;
  gap: 0.5rem;
  align-items: baseline;
  font-size: 0.75rem;
  color: var(--text-muted);
}

.chat-meta strong {
  color: var(--text);
}

.chat-text {
  margin: 0.15rem 0 0;
  overflow-wrap: anywhere;
}

.chat-input-row {
  display: flex;
  gap: 0.5rem;
}

.chat-input-row .form-input {
  flex: 1;
  min-inline-size: 0;
}

.chat-form .form-hint {
  margin: 0.35rem 0 0;
}

.chat-limit {
  color: var(--warning);
}

.chat-login {
  margin: 0;
  background: var(--surface-muted);
  color: var(--text-muted);
}
</style>
