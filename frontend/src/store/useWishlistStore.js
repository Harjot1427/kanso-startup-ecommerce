import { create } from 'zustand';
import api from '../api/client';

const useWishlistStore = create((set, get) => ({
  products: [],
  loading: false,

  fetchWishlist: async () => {
    if (!localStorage.getItem('kanso_token')) return;
    set({ loading: true });
    try {
      const { data } = await api.get('/wishlist');
      set({ products: data.products || [], loading: false });
    } catch {
      set({ loading: false });
    }
  },

  toggleWishlist: async (productId) => {
    const { data } = await api.post(`/wishlist/toggle/${productId}`);
    set({ products: data.products || [] });
    return data;
  },

  removeFromWishlist: async (productId) => {
    const { data } = await api.delete(`/wishlist/${productId}`);
    set({ products: data.products || [] });
    return data;
  },

  isWishlisted: (productId) =>
    get().products.some((p) => String(p._id) === String(productId)),

  clearWishlist: () => set({ products: [] }),
}));

export default useWishlistStore;
