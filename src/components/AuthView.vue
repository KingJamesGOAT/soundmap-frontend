<script setup>
/**
 * ============================================================================
 * ÉCRAN D'AUTHENTIFICATION : CONNEXION & INSCRIPTION (SoundMap — Steve)
 * ============================================================================
 * Permet de se connecter (POST /api/auth/login) ou de créer un compte
 * (POST /api/users suivi d'une connexion automatique).
 */

import { ref } from 'vue';
import { useAuth } from '../composables/useAuth.js';

const emit = defineEmits(['authenticated']);

const { login, register, authLoading } = useAuth();

const mode = ref('login'); // 'login' | 'register'
const username = ref('');
const password = ref('');
const showPassword = ref(false);
const errorMessage = ref('');

function switchMode(nextMode) {
  mode.value = nextMode;
  errorMessage.value = '';
}

function fillDemoAccount(demoUser, demoPass) {
  mode.value = 'login';
  username.value = demoUser;
  password.value = demoPass;
  errorMessage.value = '';
}

async function handleSubmit() {
  errorMessage.value = '';

  const trimmedUser = username.value.trim();
  if (trimmedUser.length < 3) {
    errorMessage.value = "Le nom d'utilisateur doit contenir au moins 3 caractères.";
    return;
  }
  if (password.value.length < 4) {
    errorMessage.value = 'Le mot de passe doit contenir au moins 4 caractères.';
    return;
  }

  try {
    const loggedUser =
      mode.value === 'login'
        ? await login(trimmedUser, password.value)
        : await register(trimmedUser, password.value);

    password.value = '';
    emit('authenticated', loggedUser);
  } catch (err) {
    errorMessage.value = err?.message || "Erreur lors de l'authentification.";
  }
}
</script>

<template>
  <section class="card auth-card">
    <div class="auth-tabs" role="tablist" aria-label="Mode d'authentification">
      <button
        type="button"
        role="tab"
        class="auth-tab"
        :aria-selected="mode === 'login'"
        :class="{ active: mode === 'login' }"
        @click="switchMode('login')"
      >
        Connexion
      </button>
      <button
        type="button"
        role="tab"
        class="auth-tab"
        :aria-selected="mode === 'register'"
        :class="{ active: mode === 'register' }"
        @click="switchMode('register')"
      >
        Inscription
      </button>
    </div>

    <h2 id="auth-heading" class="auth-title">
      {{ mode === 'login' ? 'Se connecter à SoundMap' : 'Créer un compte SoundMap' }}
    </h2>
    <p class="muted auth-subtitle">
      {{
        mode === 'login'
          ? 'Connectez-vous pour déposer des musiques, voter et discuter en direct.'
          : 'Rejoignez la carte musicale en quelques secondes.'
      }}
    </p>

    <div v-if="errorMessage" class="alert alert-error auth-alert" role="alert" aria-live="assertive">
      {{ errorMessage }}
    </div>

    <form aria-labelledby="auth-heading" @submit.prevent="handleSubmit">
      <div class="form-group">
        <label class="form-label" for="auth-username">
          Nom d'utilisateur <span aria-hidden="true">*</span>
        </label>
        <input
          id="auth-username"
          v-model="username"
          name="username"
          type="text"
          class="form-input"
          autocomplete="username"
          autocorrect="off"
          autocapitalize="none"
          spellcheck="false"
          enterkeyhint="next"
          minlength="3"
          maxlength="30"
          required
          aria-describedby="username-hint"
          @input="errorMessage = ''"
        />
        <span id="username-hint" class="form-hint">Entre 3 et 30 caractères.</span>
      </div>

      <div class="form-group">
        <div class="row-between">
          <label class="form-label" for="auth-password">
            Mot de passe <span aria-hidden="true">*</span>
          </label>
          <button
            type="button"
            class="toggle-password-btn"
            :aria-pressed="showPassword"
            aria-controls="auth-password"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Masquer' : 'Afficher' }}
          </button>
        </div>
        <input
          id="auth-password"
          v-model="password"
          name="password"
          :type="showPassword ? 'text' : 'password'"
          class="form-input"
          :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
          enterkeyhint="done"
          minlength="4"
          required
          aria-describedby="password-hint"
          @input="errorMessage = ''"
        />
        <span id="password-hint" class="form-hint">Minimum 4 caractères.</span>
      </div>

      <button type="submit" class="btn btn-primary btn-block" :disabled="authLoading">
        {{
          authLoading
            ? 'Chargement…'
            : mode === 'login'
              ? 'Se connecter'
              : 'Créer mon compte'
        }}
      </button>
    </form>

    <!-- Raccourcis pratiques pour tester rapidement en démonstration -->
    <div class="demo-box">
      <p class="demo-label">Comptes de démo rapides :</p>
      <div class="row">
        <button
          type="button"
          class="btn btn-sm"
          @click="fillDemoAccount('alice', 'password123')"
        >
          alice
        </button>
        <button
          type="button"
          class="btn btn-sm"
          @click="fillDemoAccount('bob', 'password123')"
        >
          bob
        </button>
        <button
          type="button"
          class="btn btn-sm"
          @click="fillDemoAccount('admin', 'SoundMapAdmin2026')"
        >
          admin
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.auth-card {
  max-inline-size: 440px;
  margin-inline: auto;
}

.auth-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.35rem;
  padding: 0.25rem;
  background: var(--surface-muted);
  border-radius: var(--radius-sm);
  margin-block-end: 1.25rem;
}

.auth-tab {
  min-block-size: 44px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: var(--text-muted);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}

.auth-tab.active {
  background: var(--surface);
  color: var(--accent-text);
  box-shadow: var(--shadow-sm);
}

.auth-title {
  margin: 0 0 0.25rem;
  font-size: 1.25rem;
}

.auth-subtitle {
  margin: 0 0 1.25rem;
  font-size: 0.9rem;
}

.auth-alert {
  margin-block-end: 1rem;
}

.toggle-password-btn {
  border: 0;
  background: transparent;
  color: var(--accent-text);
  font: inherit;
  font-size: 0.8125rem;
  font-weight: 600;
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  border-radius: 6px;
}

.toggle-password-btn:hover {
  background: var(--accent-soft);
}

.demo-box {
  margin-block-start: 1.25rem;
  padding-block-start: 1rem;
  border-block-start: 1px solid var(--border);
}

.demo-label {
  margin: 0 0 0.5rem;
  font-size: 0.8125rem;
  color: var(--text-muted);
}
</style>
