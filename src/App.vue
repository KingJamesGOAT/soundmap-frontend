<script setup>
// Squelette racine App.vue — finalisé sur feature/setup-auth-ws (Steve)
import { ref } from 'vue';
import AuthView from './components/AuthView.vue';
import ProfileView from './components/ProfileView.vue';
import ZoneMap from './components/ZoneMap.vue';
import ZoneList from './components/ZoneList.vue';
import AdminZoneForm from './components/AdminZoneForm.vue';
import ZoneDetail from './components/ZoneDetail.vue';
import StatsView from './components/StatsView.vue';

const activeTab = ref('map');
const selectedZone = ref(null);
</script>

<template>
  <div class="app-shell">
    <header class="app-header">
      <h1 class="app-brand">
        <span class="app-brand-dot" aria-hidden="true"></span>
        SoundMap
      </h1>
    </header>

    <main class="app-main">
      <div v-if="activeTab === 'map'" class="stack">
        <ZoneDetail
          v-if="selectedZone"
          :zone="selectedZone"
          @back="selectedZone = null"
        />
        <template v-else>
          <ZoneMap :zones="[]" @select-zone="selectedZone = $event" />
          <ZoneList :zones="[]" @select-zone="selectedZone = $event" />
          <AdminZoneForm v-if="false" />
        </template>
      </div>

      <StatsView v-else-if="activeTab === 'stats'" />

      <div v-else class="stack">
        <AuthView />
        <ProfileView v-if="false" />
      </div>
    </main>

    <nav class="bottom-nav" aria-label="Navigation principale">
      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'map' ? 'page' : undefined"
        @click="activeTab = 'map'"
      >
        Carte
      </button>
      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'stats' ? 'page' : undefined"
        @click="activeTab = 'stats'"
      >
        Stats
      </button>
      <button
        type="button"
        class="bottom-nav-btn"
        :aria-current="activeTab === 'profile' ? 'page' : undefined"
        @click="activeTab = 'profile'"
      >
        Profil
      </button>
    </nav>
  </div>
</template>
