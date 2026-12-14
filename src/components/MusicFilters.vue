<script setup>
// Barre de recherche, filtres, tri et pagination — à implémenter sur feature/chat-stats-filters (Nabil)
defineProps({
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

defineEmits(['update:filters', 'update:page']);
</script>

<template>
  <section class="card">
    <h3>Filtres et pagination</h3>
    <p class="muted">
      Recherche, genre, tri et pagination à implémenter par Nabil (<code>feature/chat-stats-filters</code>).
    </p>
  </section>
</template>
