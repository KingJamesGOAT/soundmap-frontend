<script setup>
// Formulaire Admin CRUD des zones — à implémenter sur feature/map-zones (Luka)
defineProps({
  editingZone: {
    type: Object,
    default: null
  }
});

defineEmits(['saved', 'cancel']);
</script>

<template>
  <section class="card">
    <h3>Administration des zones</h3>
    <p class="muted">
      Formulaire de création / modification de zone (Admin) à implémenter par Luka (<code>feature/map-zones</code>).
    </p>
  </section>
</template>
