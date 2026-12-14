# SoundMap — Frontend (Vue 3 + Leaflet + wsmini)

Application web mobile-first développée dans le cadre du cours **DevMobil (HEIG-VD / COMEM+)** pour consommer l'API REST et les WebSockets temps réel (`wsmini`) du projet **SoundMap**.

## Démarrage rapide

```bash
npm install
cp .env.example .env
npm run dev
```

## Organisation d'équipe (4 branches)

- **Steve** (`feature/setup-auth-ws`) : squelette, `services/api.js`, `services/ws.js`, `composables/useAuth.js`, `AuthView.vue`, `ProfileView.vue`, layout `App.vue`.
- **Luka** (`feature/map-zones`) : `ZoneMap.vue`, `ZoneList.vue`, `AdminZoneForm.vue`, `composables/useGeolocation.js`.
- **Ryad** (`feature/musics-votes`) : `ZoneDetail.vue`, `MusicCard.vue`, `MusicForm.vue`.
- **Nabil** (`feature/chat-stats-filters`) : `ZoneChat.vue`, `MusicFilters.vue`, `StatsView.vue`.
