import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Configuration Vite pour le frontend Vue 3 de SoundMap
// En CI GitHub Actions, le site est servi sous /soundmap-frontend/ (GitHub Pages)
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? '/soundmap-frontend/' : '/',
  plugins: [vue()],
  server: {
    port: 5173
  }
});
