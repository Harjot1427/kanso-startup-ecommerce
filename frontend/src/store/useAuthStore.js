import { create } from 'zustand';
import api from '../api/client';
import useCartStore from './useCartStore';
import useWishlistStore from './useWishlistStore';

const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('kanso_token') || null,
  initializing: true,

  initAuth: async () => {
    const token = localStorage.getItem('kanso_token');
    if (!token) {
      useCartStore.getState().loadGuestCart();
      set({ initializing: false, user: null, token: null });
      return;
    }

    try {
      const { data } = await api.get('/auth/me');
      set({ user: data.user, token, initializing: false });
      await Promise.all([
        useCartStore.getState().syncAndFetchCart(),
        useWishlistStore.getState().fetchWishlist(),
      ]);
    } catch {
      localStorage.removeItem('kanso_token');
      useCartStore.getState().loadGuestCart();
      set({ user: null, token: null, initializing: false });
    }
  },

  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('kanso_token', data.token);
    set({ user: data.user, token: data.token });
    await Promise.all([
      useCartStore.getState().syncAndFetchCart(),
      useWishlistStore.getState().fetchWishlist(),
    ]);
    return data.user;
  },

  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('kanso_token', data.token);
    set({ user: data.user, token: data.token });
    await Promise.all([
      useCartStore.getState().syncAndFetchCart(),
      useWishlistStore.getState().fetchWishlist(),
    ]);
    return data.user;
  },

  setSession: (user, token) => {
    if (token) localStorage.setItem('kanso_token', token);
    set({ user, ...(token ? { token } : {}) });
  },

  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore logout network error
    }
    localStorage.removeItem('kanso_token');
    set({ user: null, token: null });
    useCartStore.getState().resetToGuest();
    useWishlistStore.getState().clearWishlist();
  },

  refreshUser: async () => {
    if (!get().token) return null;
    const { data } = await api.get('/auth/me');
    set({ user: data.user });
    return data.user;
  },
}));

export default useAuthStore;
