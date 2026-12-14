<script setup>
// Chat temps réel par zone via wsmini — à implémenter sur feature/chat-stats-filters (Nabil)
defineProps({
  zoneId: {
    type: String,
    required: true
  },
  zoneName: {
    type: String,
    default: ''
  }
});
</script>

<template>
  <section class="card">
    <h3>Chat en direct</h3>
    <p class="muted">
      Chat temps réel (canal <code>chat</code>) à implémenter par Nabil (<code>feature/chat-stats-filters</code>).
    </p>
  </section>
</template>
