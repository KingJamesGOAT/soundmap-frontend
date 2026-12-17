<script setup>
/**
 * ============================================================================
 * CARTE MUSIQUE + VOTES TEMPS RÉEL (Nabil — feature/musics-votes)
 * ============================================================================
 * Affiche un morceau, son lien d'écoute, son score net, les boutons
 * Upvote / Downvote et les actions Modifier / Supprimer (auteur ou admin).
 */

import { ref, computed } from 'vue';

const props = defineProps({
  music: {
    type: Object,
    required: true
  },
  currentUser: {
    type: Object,
    default: null
  },
  voting: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['vote', 'edit', 'delete']);

const confirmingDelete = ref(false);

const authorId = computed(() => {
  const pb = props.music?.postedBy;
  if (!pb) return null;
  return typeof pb === 'object' ? pb._id : pb;
});

const authorName = computed(() => {
  const pb = props.music?.postedBy;
  return typeof pb === 'object' && pb?.username ? pb.username : '';
});

const canManage = computed(() => {
  if (!props.currentUser?._id) return false;
  if (props.currentUser.role === 'admin') return true;
  return Boolean(authorId.value && String(authorId.value) === String(props.currentUser._id));
});

const hasUpvoted = computed(() => {
  if (!props.currentUser?._id || !Array.isArray(props.music?.upvotes)) return false;
  return props.music.upvotes.some((id) => String(id) === String(props.currentUser._id));
});

const hasDownvoted = computed(() => {
  if (!props.currentUser?._id || !Array.isArray(props.music?.downvotes)) return false;
  return props.music.downvotes.some((id) => String(id) === String(props.currentUser._id));
});

const upvotesCount = computed(() => {
  if (typeof props.music?.upvotesCount === 'number') return props.music.upvotesCount;
  return Array.isArray(props.music?.upvotes) ? props.music.upvotes.length : 0;
});

const downvotesCount = computed(() => {
  if (typeof props.music?.downvotesCount === 'number') return props.music.downvotesCount;
  return Array.isArray(props.music?.downvotes) ? props.music.downvotes.length : 0;
});

const netScore = computed(() => {
  if (typeof props.music?.score === 'number') return props.music.score;
  return upvotesCount.value - downvotesCount.value;
});

const formattedDate = computed(() => {
  if (!props.music?.createdAt) return '';
  const date = new Date(props.music.createdAt);
  if (Number.isNaN(date.getTime())) return '';
  try {
    return new Intl.DateTimeFormat('fr-CH', {
      dateStyle: 'medium'
    }).format(date);
  } catch {
    return '';
  }
});

function handleVote(type) {
  if (!props.currentUser || props.voting) return;
  emit('vote', { musicId: props.music._id, type });
}

function handleConfirmDelete() {
  confirmingDelete.value = false;
  emit('delete', props.music._id);
}
</script>

<template>
  <article class="card music-card">
    <div class="music-main">
      <div class="music-info">
        <div class="row-between">
          <h3 class="music-title">{{ music.title }}</h3>
          <span v-if="music.genre" class="badge">{{ music.genre }}</span>
        </div>

        <p class="music-artist">{{ music.artist }}</p>

        <p v-if="authorName || formattedDate" class="muted music-meta">
          <span v-if="authorName">Proposé par @{{ authorName }}</span>
          <span v-if="authorName && formattedDate"> · </span>
          <span v-if="formattedDate">{{ formattedDate }}</span>
        </p>

        <div class="row music-links">
          <a
            v-if="music.url"
            :href="music.url"
            target="_blank"
            rel="noopener noreferrer"
            class="listen-link"
          >
            Écouter le morceau ↗
          </a>
        </div>
      </div>

      <!-- Bloc votes Up / Down -->
      <div class="vote-box" aria-label="Votes pour ce morceau">
        <button
          type="button"
          class="vote-btn"
          :class="{ 'vote-btn-up-active': hasUpvoted }"
          :disabled="!currentUser || voting"
          :title="currentUser ? 'Voter pour (+1)' : 'Connectez-vous pour voter'"
          :aria-pressed="hasUpvoted"
          aria-label="Upvote"
          @click="handleVote('up')"
        >
          ▲ <span class="vote-count">{{ upvotesCount }}</span>
        </button>

        <span
          class="vote-score"
          :class="{
            'vote-score-pos': netScore > 0,
            'vote-score-neg': netScore < 0
          }"
          title="Score net"
        >
          {{ netScore > 0 ? `+${netScore}` : netScore }}
        </span>

        <button
          type="button"
          class="vote-btn"
          :class="{ 'vote-btn-down-active': hasDownvoted }"
          :disabled="!currentUser || voting"
          :title="currentUser ? 'Voter contre (-1)' : 'Connectez-vous pour voter'"
          :aria-pressed="hasDownvoted"
          aria-label="Downvote"
          @click="handleVote('down')"
        >
          ▼ <span class="vote-count">{{ downvotesCount }}</span>
        </button>
      </div>
    </div>

    <!-- Actions Auteur ou Admin -->
    <div v-if="canManage" class="row music-manage">
      <button type="button" class="btn btn-sm" @click="$emit('edit', music)">
        Modifier
      </button>

      <template v-if="confirmingDelete">
        <button type="button" class="btn btn-danger btn-sm" @click="handleConfirmDelete">
          Confirmer la suppression
        </button>
        <button type="button" class="btn btn-sm" @click="confirmingDelete = false">
          Annuler
        </button>
      </template>

      <button
        v-else
        type="button"
        class="btn btn-danger btn-sm"
        @click="confirmingDelete = true"
      >
        Supprimer
      </button>
    </div>
  </article>
</template>

<style scoped>
.music-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.music-main {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.75rem;
}

.music-info {
  flex: 1;
  min-inline-size: 0;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.music-title {
  margin: 0;
  font-size: 1.05rem;
  word-break: break-word;
}

.music-artist {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 500;
  color: var(--text);
}

.music-meta {
  margin: 0;
  font-size: 0.8125rem;
}

.music-links {
  margin-block-start: 0.35rem;
}

.listen-link {
  color: var(--accent-text);
  font-size: 0.875rem;
  font-weight: 600;
  text-decoration: none;
}

.listen-link:hover {
  text-decoration: underline;
}

.vote-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  flex-shrink: 0;
}

.vote-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  min-inline-size: 56px;
  min-block-size: 36px;
  padding: 0.25rem 0.5rem;
  border-radius: var(--radius-sm);
  border: 1px solid var(--border-strong);
  background: var(--surface);
  color: var(--text);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
}

.vote-btn:hover:not(:disabled) {
  background: var(--surface-muted);
}

.vote-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.vote-btn-up-active {
  background: var(--accent-soft);
  border-color: var(--accent);
  color: var(--accent-text);
}

.vote-btn-down-active {
  background: var(--danger-soft);
  border-color: var(--danger);
  color: var(--danger);
}

.vote-score {
  font-size: 0.9375rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--text-muted);
}

.vote-score-pos {
  color: var(--accent-text);
}

.vote-score-neg {
  color: var(--danger);
}

.vote-count {
  font-variant-numeric: tabular-nums;
}

.music-manage {
  padding-block-start: 0.65rem;
  border-block-start: 1px solid var(--border);
}
</style>
