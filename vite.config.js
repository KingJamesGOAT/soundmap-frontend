import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

// Configuration Vite pour le frontend Vue 3 de SoundMap
export default defineConfig({
  plugins: [vue()],
  server: {
    port: 5173
  }
});
