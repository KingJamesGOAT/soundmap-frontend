<script setup>
// Carte Leaflet interactive des zones — à implémenter sur feature/map-zones (Luka)
defineProps({
  zones: {
    type: Array,
    default: () => []
  },
  selectedZoneId: {
    type: String,
    default: null
  }
});

defineEmits(['select-zone']);
</script>

<template>
  <section class="card">
    <h2>Carte des zones</h2>
    <p class="muted">
      Carte interactive Leaflet à implémenter par Luka (<code>feature/map-zones</code>).
    </p>
  </section>
</template>
