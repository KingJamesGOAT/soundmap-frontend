// Composable d'authentification — à implémenter sur feature/setup-auth-ws (Steve)
import { ref, computed } from 'vue';

const user = ref(null);
const token = ref(null);

export function useAuth() {
  return {
    user,
    token,
    isAuthenticated: computed(() => Boolean(user.value && token.value)),
    isAdmin: computed(() => user.value?.role === 'admin'),
    initAuth: async () => {},
    login: async () => {},
    register: async () => {},
    fetchMe: async () => {},
    logout: () => {}
  };
}
