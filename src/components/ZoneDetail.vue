<script setup>
// Vue détail d'une zone (musiques, votes, filtres, chat) — à implémenter sur feature/musics-votes (Ryad)
import MusicFilters from './MusicFilters.vue';
import MusicCard from './MusicCard.vue';
import MusicForm from './MusicForm.vue';
import ZoneChat from './ZoneChat.vue';

defineProps({
  zone: {
    type: Object,
    required: true
  }
});

defineEmits(['back']);
</script>

<template>
  <section class="stack">
    <div class="card">
      <div class="row-between">
        <h2>{{ zone.name }}</h2>
        <button type="button" class="btn btn-sm" @click="$emit('back')">Retour</button>
      </div>
      <p class="muted">
        Vue détail de la zone à implémenter par Ryad (<code>feature/musics-votes</code>).
      </p>
    </div>

    <MusicFilters :filters="{ search: '', genre: '', sort: 'recent' }" :page="1" :total-pages="1" :total-items="0" />
    <MusicForm :zone="zone" />
    <ZoneChat :zone-id="zone._id" :zone-name="zone.name" />
  </section>
</template>
