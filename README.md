# SoundMap — Frontend (Vue 3 + Leaflet + wsmini)

Application web mobile-first développée pour le cours **DevMobil (HEIG-VD / COMEM+)** consommant l'API REST et le serveur WebSocket `wsmini` du projet **SoundMap** déjà déployé sur Render.

- **API REST :** `https://soundmap-dpiq.onrender.com/api`
- **Swagger UI :** `https://soundmap-dpiq.onrender.com/api-docs`
- **WebSocket (`wsmini`) :** `wss://soundmap-dpiq.onrender.com/ws`
- **Comptes de démo :** `admin` / `SoundMapAdmin2026` · `alice` / `password123` · `bob` / `password123`

---

## Démarrage rapide (pour toute l'équipe)

```bash
git clone https://github.com/KingJamesGOAT/soundmap-frontend.git
cd soundmap-frontend
npm install
cp .env.example .env
npm run dev
```

Créez ensuite **votre propre branche** depuis `main` avant de coder :

```bash
git checkout -b <votre-branche>
```

---

## Ce qui est déjà prêt sur `main` (Steve — `feature/setup-auth-ws`)

- `src/services/api.js` : `apiGet`, `apiPost`, `apiPatch`, `apiDelete` (ajoute automatiquement `Authorization: Bearer <token>` et gère les erreurs + `204`).
- `src/services/ws.js` : `wsStatus`, `wsAuthenticated`, `subscribeSoundMap(cb)`, `subscribeChat(cb)`, `publishChatMessage(zoneId, text)`, `pingWS()`.
- `src/composables/useAuth.js` : `user`, `isAuthenticated`, `isAdmin`, `login`, `register`, `fetchMe`, `logout`.
- `src/App.vue`, `src/components/AuthView.vue`, `src/components/ProfileView.vue` et `src/assets/main.css` (thème clair `#F8FAFC` / `#FFFFFF` + accent vert `#1DB954`).

> **Règle zéro conflit Git :** Ne modifiez **que vos fichiers attribués** ci-dessous. Ne touchez pas à `App.vue`, `api.js`, `ws.js`, `useAuth.js` ni aux fichiers des autres membres.

---

## Répartition des tâches (3 branches à développer)

### 1. Luka — Branche `feature/map-zones`
**Fichiers attribués :**
- `src/composables/useGeolocation.js`
- `src/components/ZoneMap.vue`
- `src/components/ZoneList.vue`
- `src/components/AdminZoneForm.vue`

**À faire :**
- **`useGeolocation.js`** : implémenter `locate()` avec `navigator.geolocation.getCurrentPosition`, gérer `geoError` / `isLocating`, et garder `simulatePosition(lon, lat, label)` + `clearSimulation()` + `activePosition` (partagé avec Ryad).
- **`ZoneMap.vue`** (props : `zones`, `selectedZoneId` ; emit : `select-zone`) : carte interactive **Leaflet** (OpenStreetMap), afficher un cercle vert `#1DB954` (`L.circle`) pour chaque zone selon son `radius` (mètres), un marqueur pour la position active (réelle ou simulée), et émettre `select-zone(zone)` au clic.
  - ⚠️ **Attention GeoJSON ↔ Leaflet :** le backend stocke `[longitude, latitude]`, Leaflet attend `[latitude, longitude]` !
- **`ZoneList.vue`** (props : `zones`, `selectedZoneId`, `isAdmin` ; emits : `select-zone`, `edit-zone`, `delete-zone`) : liste des zones triée par proximité (distance calculée depuis `activePosition`), bouton **« Simuler ma position dans cette zone »** sur chaque zone, et boutons Modifier / Supprimer si `isAdmin`.
- **`AdminZoneForm.vue`** (props : `editingZone` ; emits : `saved`, `cancel`) : formulaire création (`POST /zones`) et édition (`PATCH /zones/:id`) avec nom, description, rayon (m), longitude et latitude.

---

### 2. Ryad — Branche `feature/musics-votes`
**Fichiers attribués :**
- `src/components/ZoneDetail.vue`
- `src/components/MusicCard.vue`
- `src/components/MusicForm.vue`

**À faire :**
- **`ZoneDetail.vue`** (props : `zone` ; emit : `back`) :
  - Charger les musiques de la zone via `GET /musics?zone=<id>&page=...&limit=10&genre=...&search=...&sort=recent|popular`.
  - Brancher `<MusicFilters />` (Nabil) sur les filtres et la pagination, `<MusicForm />` pour le dépôt/édition, `<MusicCard />` pour chaque morceau, et `<ZoneChat :zone-id="zone._id" :zone-name="zone.name" />` (Nabil).
  - S'abonner au temps réel via `subscribeSoundMap(cb)` (ne pas oublier le désabonnement dans `onUnmounted`) pour réagir à `music:created`, `music:updated`, `music:deleted`, `music:voted`.
- **`MusicCard.vue`** (props : `music`, `currentUser` ; emits : `vote`, `edit`, `delete`) :
  - Afficher titre, artiste, genre, lien d'écoute (`url`), score net et boutons Upvote / Downvote (`POST /musics/:id/vote` avec `{ type: 'up' | 'down' }`).
  - Afficher Modifier / Supprimer uniquement si `currentUser` est l'auteur (`music.postedBy`) ou `admin`.
- **`MusicForm.vue`** (props : `zone`, `editingMusic` ; emits : `saved`, `cancel`) :
  - Formulaire de dépôt (`POST /musics`) et édition (`PATCH /musics/:id`).
  - Utiliser `activePosition` de `useGeolocation()` pour envoyer `userCoordinates: [lon, lat]` (GeoJSON). Afficher un message clair si aucune position GPS n'est disponible ou si le backend refuse (hors rayon).

---

### 3. Nabil — Branche `feature/chat-stats-filters`
**Fichiers attribués :**
- `src/components/ZoneChat.vue`
- `src/components/MusicFilters.vue`
- `src/components/StatsView.vue`

**À faire :**
- **`ZoneChat.vue`** (props : `zoneId`, `zoneName`) :
  - S'abonner au canal `chat` via `subscribeChat(cb)` (filtrer par `msg.zoneId === props.zoneId`, désabonner dans `onUnmounted`).
  - Publier un message (1–300 caractères) via `publishChatMessage(props.zoneId, text)` si l'utilisateur est connecté (`useAuth()`), sinon afficher un message invitant à se connecter.
- **`MusicFilters.vue`** (props : `filters`, `page`, `totalPages`, `totalItems` ; emits : `update:filters`, `update:page`) :
  - Champ recherche (`search`), filtre genre (`genre`), sélecteur de tri (`recent` / `popular`) et contrôles de pagination (Précédent / Suivant + compteur `page / totalPages`).
- **`StatsView.vue`** :
  - Charger `GET /zones/stats/overview` (`globalStats: { totalMusics, totalUsers }` et `zonesStats: [{ zoneId, zoneName, totalMusics, totalUpvotes, totalDownvotes, averageScore, genres }]`).
  - Rafraîchir automatiquement les stats lors d'événements `soundmap` via `subscribeSoundMap(cb)`.

---

## Règles de code

- Vue 3 Composition API (`<script setup>`), JavaScript simple (pas de TypeScript).
- Commentaires en **français**.
- Design mobile-first cohérent avec `src/assets/main.css` (classes `.card`, `.btn`, `.btn-primary`, `.badge`, `.form-input`, `.stack`, `.row-between`).
- Avant de pousser votre branche : vérifier que `npm run build` passe sans erreur.
