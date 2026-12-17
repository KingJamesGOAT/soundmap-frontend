# SoundMap — Frontend (Vue 3 + Leaflet + wsmini)

Application web mobile-first développée dans le cadre du cours **DevMobil (HEIG-VD / COMEM+)** pour consommer l'API REST et les WebSockets temps réel (`wsmini`) du projet **SoundMap**.

- **API REST (Render) :** `https://soundmap-dpiq.onrender.com/api`
- **Swagger UI :** `https://soundmap-dpiq.onrender.com/api-docs`
- **WebSocket (`wsmini`) :** `wss://soundmap-dpiq.onrender.com/ws`
- **Comptes de démo :** `admin` / `SoundMapAdmin2026` · `alice` / `password123` · `bob` / `password123`

## Démarrage rapide

```bash
git clone https://github.com/KingJamesGOAT/soundmap-frontend.git
cd soundmap-frontend
npm install
cp .env.example .env
npm run dev
```

Build de production :

```bash
npm run build
```

## Fonctionnalités

- **Authentification JWT & profil** : inscription (`POST /api/users` + connexion auto), connexion (`POST /api/auth/login`), profil (`GET /api/users/me`), test de latence WebSocket RPC `ping` et déconnexion.
- **Carte interactive Leaflet & Zones** : affichage des cercles de zones (conversion GeoJSON `[lon, lat]` → Leaflet `[lat, lon]`), géolocalisation GPS réelle, bouton **« Simuler ma position ici »**, tri par proximité et panneau **Admin CRUD** (`POST`, `PATCH`, `DELETE /api/zones`).
- **Musiques & Votes temps réel** : liste paginée et filtrable (`search`, `genre`, `sort=recent|popular`), dépôt géolocalisé (`POST /api/musics` avec vérification GPS), édition/suppression (auteur ou admin), votes Up/Down synchronisés en direct chez tous les clients via le canal `wsmini` `soundmap`.
- **Chat temps réel & Statistiques** : chat en direct par zone via le canal `wsmini` `chat` et tableau de bord statistiques (`GET /api/zones/stats/overview`) rafraîchi automatiquement en temps réel.

## Équipe et contributions (4 branches mergées sur `main`)

- **Steve** (`feature/setup-auth-ws`) : squelette Vite + Vue 3 + Leaflet + `wsmini`, design system (`src/assets/main.css`), `src/services/api.js`, `src/services/ws.js`, `src/composables/useAuth.js`, `AuthView.vue`, `ProfileView.vue`, `App.vue`.
- **Ryad** (`feature/map-zones`, PR #1) : `src/composables/useGeolocation.js`, `ZoneMap.vue`, `ZoneList.vue`, `AdminZoneForm.vue`.
- **Luka** (`feature/chat-stats-filters`, PR #2) : `ZoneChat.vue`, `MusicFilters.vue`, `StatsView.vue`.
- **Nabil** (`feature/musics-votes`, PR #3) : `ZoneDetail.vue`, `MusicCard.vue`, `MusicForm.vue`.
