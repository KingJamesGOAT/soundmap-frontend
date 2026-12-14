<script setup>
// Carte d'une musique + votes temps réel — à implémenter sur feature/musics-votes (Ryad)
defineProps({
  music: {
    type: Object,
    required: true
  },
  currentUser: {
    type: Object,
    default: null
  }
});

defineEmits(['vote', 'edit', 'delete']);
</script>

<template>
  <article class="card">
    <strong>{{ music.title }}</strong> — {{ music.artist }}
  </article>
</template>
