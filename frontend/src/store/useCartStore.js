import { create } from 'zustand';
import api from '../api/client';
import { getEffectivePrice } from '../utils/helpers';
import useStoreConfig from './useStoreConfig';

const GUEST_CART_KEY = 'kanso_guest_cart_v1';

const readGuestItems = () => {
  try {
    const raw = localStorage.getItem(GUEST_CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeGuestItems = (items) => {
  localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
};

const computeGuestCart = (items, couponInfo = null) => {
  const settings = useStoreConfig.getState().settings;
  let itemsOriginalTotal = 0;
  let itemsSubtotal = 0;

  const formattedItems = items.map((item) => {
    const orig = Number(item.product.price || 0);
    const unit = getEffectivePrice(item.product);
    itemsOriginalTotal += orig * item.quantity;
    itemsSubtotal += unit * item.quantity;

    return {
      _id: item.localId,
      product: {
        ...item.product,
        effectivePrice: unit,
        image: item.product.images?.[0]?.url || item.product.image || '',
      },
      quantity: item.quantity,
      size: item.size || '',
      color: item.color || '',
      lineTotal: unit * item.quantity,
      exceedsStock: item.quantity > (item.product.stock ?? 0),
      outOfStock: (item.product.stock ?? 0) <= 0,
      maxAllowed: item.product.stock ?? 99,
    };
  });

  const productDiscount = Math.max(0, itemsOriginalTotal - itemsSubtotal);
  let couponDiscount = 0;
  if (couponInfo && itemsSubtotal >= (couponInfo.minOrderValue || 0)) {
    if (couponInfo.discountType === 'percentage') {
      couponDiscount = Math.round((itemsSubtotal * couponInfo.discountValue) / 100);
      if (couponInfo.maxDiscount) {
        couponDiscount = Math.min(couponDiscount, couponInfo.maxDiscount);
      }
    } else {
      couponDiscount = couponInfo.discountValue;
    }
    couponDiscount = Math.min(couponDiscount, itemsSubtotal);
  }

  const discountedSubtotal = Math.max(0, itemsSubtotal - couponDiscount);
  const threshold = settings.freeShippingThreshold ?? 1999;
  const shippingCharge =
    discountedSubtotal === 0 || discountedSubtotal >= threshold
      ? 0
      : Number(settings.shippingCharge ?? 99);

  return {
    items: formattedItems,
    couponCode: couponInfo?.code || '',
    couponWarning: '',
    pricing: {
      itemsOriginalTotal,
      itemsSubtotal,
      productDiscount,
      couponDiscount,
      shippingCharge,
      totalAmount: discountedSubtotal + shippingCharge,
      freeShippingThreshold: threshold,
      amountToFreeShipping: Math.max(0, threshold - discountedSubtotal),
    },
  };
};

const useCartStore = create((set, get) => ({
  cart: {
    items: [],
    couponCode: '',
    couponWarning: '',
    pricing: {
      itemsOriginalTotal: 0,
      itemsSubtotal: 0,
      productDiscount: 0,
      couponDiscount: 0,
      shippingCharge: 0,
      totalAmount: 0,
      freeShippingThreshold: 1999,
      amountToFreeShipping: 1999,
    },
  },
  guestCoupon: null,
  loading: false,
  isDrawerOpen: false,

  openDrawer: () => set({ isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false }),

  loadGuestCart: () => {
    const guestItems = readGuestItems();
    set({ cart: computeGuestCart(guestItems, get().guestCoupon) });
  },

  resetToGuest: () => {
    writeGuestItems([]);
    set({ guestCoupon: null, cart: computeGuestCart([], null) });
  },

  syncAndFetchCart: async () => {
    const token = localStorage.getItem('kanso_token');
    if (!token) {
      get().loadGuestCart();
      return;
    }
    set({ loading: true });
    try {
      const guestItems = readGuestItems();
      if (guestItems.length > 0) {
        await api.post('/cart/merge', {
          items: guestItems.map((i) => ({
            productId: i.product._id,
            quantity: i.quantity,
            size: i.size || '',
            color: i.color || '',
          })),
        });
        writeGuestItems([]);
      }
      const { data } = await api.get('/cart');
      set({ cart: data.cart, loading: false });
    } catch {
      set({ loading: false });
    }
  },

  fetchCart: async () => {
    const token = localStorage.getItem('kanso_token');
    if (!token) {
      get().loadGuestCart();
      return;
    }
    const { data } = await api.get('/cart');
    set({ cart: data.cart });
  },

  addItem: async (product, quantity = 1, size = '', color = '', openDrawerAfter = true) => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.post('/cart/items', {
        productId: product._id,
        quantity,
        size,
        color,
      });
      set({ cart: data.cart, ...(openDrawerAfter ? { isDrawerOpen: true } : {}) });
      return data.cart;
    }

    // Guest cart path
    const guestItems = readGuestItems();
    const existing = guestItems.find(
      (i) =>
        i.product._id === product._id &&
        (i.size || '') === size &&
        (i.color || '') === color
    );
    const nextQty = (existing ? existing.quantity : 0) + quantity;
    if (nextQty > (product.stock ?? 0)) {
      throw new Error(`Only ${product.stock} unit(s) of "${product.name}" available in stock`);
    }
    if (existing) {
      existing.quantity = nextQty;
      existing.product = product;
    } else {
      guestItems.push({
        localId: `${product._id}_${size}_${color}_${Date.now()}`,
        product,
        quantity,
        size,
        color,
      });
    }
    writeGuestItems(guestItems);
    const nextCart = computeGuestCart(guestItems, get().guestCoupon);
    set({ cart: nextCart, ...(openDrawerAfter ? { isDrawerOpen: true } : {}) });
    return nextCart;
  },

  updateQuantity: async (itemId, quantity) => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.put(`/cart/items/${itemId}`, { quantity });
      set({ cart: data.cart });
      return;
    }

    let guestItems = readGuestItems();
    if (quantity <= 0) {
      guestItems = guestItems.filter((i) => i.localId !== itemId);
    } else {
      const item = guestItems.find((i) => i.localId === itemId);
      if (item) {
        if (quantity > (item.product.stock ?? 0)) {
          throw new Error(`Only ${item.product.stock} unit(s) available in stock`);
        }
        item.quantity = quantity;
      }
    }
    writeGuestItems(guestItems);
    set({ cart: computeGuestCart(guestItems, get().guestCoupon) });
  },

  removeItem: async (itemId) => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.delete(`/cart/items/${itemId}`);
      set({ cart: data.cart });
      return;
    }
    const guestItems = readGuestItems().filter((i) => i.localId !== itemId);
    writeGuestItems(guestItems);
    set({ cart: computeGuestCart(guestItems, get().guestCoupon) });
  },

  applyCoupon: async (code) => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.post('/cart/coupon', { code });
      set({ cart: data.cart });
      return data.cart;
    }
    const current = get().cart;
    const { data } = await api.post('/coupons/validate', {
      code,
      itemsSubtotal: current.pricing.itemsSubtotal,
    });
    const guestItems = readGuestItems();
    set({
      guestCoupon: data.coupon,
      cart: computeGuestCart(guestItems, data.coupon),
    });
    return get().cart;
  },

  removeCoupon: async () => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.delete('/cart/coupon');
      set({ cart: data.cart });
      return;
    }
    const guestItems = readGuestItems();
    set({ guestCoupon: null, cart: computeGuestCart(guestItems, null) });
  },

  clearCart: async () => {
    const token = localStorage.getItem('kanso_token');
    if (token) {
      const { data } = await api.delete('/cart');
      set({ cart: data.cart });
    } else {
      writeGuestItems([]);
      set({ guestCoupon: null, cart: computeGuestCart([], null) });
    }
  },
}));

export default useCartStore;
