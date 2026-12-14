<script setup>
// Formulaire de dépôt / édition d'une musique avec GPS — à implémenter sur feature/musics-votes (Ryad)
defineProps({
  zone: {
    type: Object,
    required: true
  },
  editingMusic: {
    type: Object,
    default: null
  }
});

defineEmits(['saved', 'cancel']);
</script>

<template>
  <section class="card">
    <h3>Déposer une musique</h3>
    <p class="muted">
      Formulaire de dépôt GPS à implémenter par Ryad (<code>feature/musics-votes</code>).
    </p>
  </section>
</template>
