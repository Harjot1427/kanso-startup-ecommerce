import { create } from 'zustand';
import api from '../api/client';

const useStoreConfig = create((set, get) => ({
  settings: {
    storeName: 'Kanso Studio',
    tagline: 'Thoughtful objects for slow, intentional living',
    logo: { url: '' },
    announcementText: '',
    contactEmail: 'hello@kansostudio.com',
    contactPhone: '+91 98765 43210',
    address: '42 Indiranagar 100 Feet Road, Bengaluru, Karnataka 560038',
    supportHours: 'Mon – Sat · 10:00 AM – 6:30 PM IST',
    socialLinks: {},
    shippingCharge: 99,
    freeShippingThreshold: 1999,
    codEnabled: true,
    currencyCode: 'INR',
    currencySymbol: '₹',
  },
  banners: [],
  testimonials: [],
  categories: [],
  capabilities: {
    razorpayEnabled: false,
    sandboxAvailable: false,
    cloudinaryEnabled: false,
  },
  loaded: false,
  loading: false,

  fetchStoreConfig: async (force = false) => {
    if (get().loaded && !force) return;
    set({ loading: true });
    try {
      const [storeRes, catRes] = await Promise.all([
        api.get('/store'),
        api.get('/categories'),
      ]);
      set({
        settings: storeRes.data.settings || get().settings,
        banners: storeRes.data.banners || [],
        testimonials: storeRes.data.testimonials || [],
        capabilities: storeRes.data.capabilities || get().capabilities,
        categories: catRes.data.categories || [],
        loaded: true,
        loading: false,
      });
    } catch {
      set({ loading: false });
    }
  },
}));

export default useStoreConfig;
