import { create } from 'zustand';
import { MenuItem, Variant, Addon, CartItem, OrderType } from '../types';

interface CartState {
  items: CartItem[];
  orderType: OrderType;
  tableNumber: string;
  notes: string;
  setOrderType: (type: OrderType) => void;
  setTableNumber: (table: string) => void;
  setNotes: (notes: string) => void;
  addItem: (item: MenuItem, variant?: Variant, addons?: Addon[], quantity?: number, itemNotes?: string) => void;
  removeItem: (index: number) => void;
  updateQuantity: (index: number, quantity: number) => void;
  clearCart: () => void;
  getTotalSubtotal: () => number;
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  orderType: 'dine_in',
  tableNumber: '',
  notes: '',

  setOrderType: (type) => set({ orderType: type }),
  setTableNumber: (table) => set({ tableNumber: table }),
  setNotes: (notes) => set({ notes }),

  addItem: (menuItem, variant, addons = [], quantity = 1, itemNotes = '') => {
    set((state) => {
      // Check existing item matching same variant and addons
      const existingIdx = state.items.findIndex(
        (i) =>
          i.menuItem.id === menuItem.id &&
          i.selectedVariant?.id === variant?.id &&
          JSON.stringify(i.selectedAddons.map(a => a.id).sort()) === JSON.stringify(addons.map(a => a.id).sort())
      );

      if (existingIdx > -1) {
        const updated = [...state.items];
        updated[existingIdx].quantity += quantity;
        return { items: updated };
      }

      return {
        items: [
          ...state.items,
          {
            menuItem,
            selectedVariant: variant,
            selectedAddons: addons,
            quantity,
            notes: itemNotes,
          },
        ],
      };
    });
  },

  removeItem: (index) => {
    set((state) => ({
      items: state.items.filter((_, i) => i !== index),
    }));
  },

  updateQuantity: (index, quantity) => {
    if (quantity <= 0) {
      get().removeItem(index);
      return;
    }
    set((state) => {
      const updated = [...state.items];
      updated[index].quantity = quantity;
      return { items: updated };
    });
  },

  clearCart: () => set({ items: [], notes: '', tableNumber: '' }),

  getTotalSubtotal: () => {
    return get().items.reduce((total, item) => {
      const base = item.menuItem.base_price;
      const varAdj = item.selectedVariant ? item.selectedVariant.price_adjustment : 0;
      const addonsTot = item.selectedAddons.reduce((sum, a) => sum + a.price, 0);
      return total + (base + varAdj + addonsTot) * item.quantity;
    }, 0);
  },
}));
