<script setup>
// Liste des zones triée par proximité + simulation GPS — à implémenter sur feature/map-zones (Luka)
defineProps({
  zones: {
    type: Array,
    default: () => []
  },
  selectedZoneId: {
    type: String,
    default: null
  },
  isAdmin: {
    type: Boolean,
    default: false
  }
});

defineEmits(['select-zone', 'edit-zone', 'delete-zone']);
</script>

<template>
  <section class="card">
    <h2>Zones à proximité</h2>
    <p class="muted">
      Liste des zones et bouton « Simuler ma position » à implémenter par Luka (<code>feature/map-zones</code>).
    </p>
  </section>
</template>
