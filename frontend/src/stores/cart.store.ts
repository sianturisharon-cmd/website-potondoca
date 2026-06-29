import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem, Menu, MenuVariant } from '@/types';

interface CartState {
  items: CartItem[];
  addItem: (menu: Menu, variant?: MenuVariant, notes?: string) => void;
  removeItem: (menuId: string, variantId?: string) => void;
  updateQuantity: (menuId: string, variantId: string | undefined, quantity: number) => void;
  clearCart: () => void;
  totalAmount: () => number;
  totalItems: () => number;
}

const getItemKey = (menuId: string, variantId?: string) => `${menuId}-${variantId ?? 'base'}`;

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (menu, variant, notes) => {
        const key = getItemKey(menu.id, variant?.id);
        const existing = get().items.find(
          (i) => getItemKey(i.menuId, i.variantId) === key
        );
        if (existing) {
          set((s) => ({
            items: s.items.map((i) =>
              getItemKey(i.menuId, i.variantId) === key
                ? { ...i, quantity: i.quantity + 1 }
                : i
            ),
          }));
        } else {
          set((s) => ({
            items: [
              ...s.items,
              {
                menuId: menu.id,
                menu,
                variantId: variant?.id,
                variant,
                quantity: 1,
                notes,
                price: Number(variant?.price ?? menu.basePrice),
              },
            ],
          }));
        }
      },
      removeItem: (menuId, variantId) => {
        const key = getItemKey(menuId, variantId);
        set((s) => ({ items: s.items.filter((i) => getItemKey(i.menuId, i.variantId) !== key) }));
      },
      updateQuantity: (menuId, variantId, quantity) => {
        const key = getItemKey(menuId, variantId);
        if (quantity <= 0) {
          set((s) => ({ items: s.items.filter((i) => getItemKey(i.menuId, i.variantId) !== key) }));
        } else {
          set((s) => ({
            items: s.items.map((i) =>
              getItemKey(i.menuId, i.variantId) === key ? { ...i, quantity } : i
            ),
          }));
        }
      },
      clearCart: () => set({ items: [] }),
      totalAmount: () => get().items.reduce((sum, i) => sum + i.price * i.quantity, 0),
      totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: 'potondoca-cart' }
  )
);
