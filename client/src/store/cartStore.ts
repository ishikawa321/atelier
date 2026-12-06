import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { MAX_CART_QUANTITY, addSelectionError, selectionStock } from '../lib/stock.ts'
import type { StockProduct } from '../lib/stock.ts'
export { MAX_CART_QUANTITY } from '../lib/stock.ts'

export type CartItem = {
  id: string
  productId: string
  size: string
  color: string
  quantity: number
}

type CartState = {
  items: CartItem[]
  catalog: StockProduct[]
  catalogError: string | null
  catalogSource: 'api' | null
  setCatalog: (products: StockProduct[], source?: 'api') => void
  getAddError: (productId: string, size: string, color: string, quantity?: number) => string | null
  addItem: (
    productId: string,
    size: string,
    color: string,
    quantity?: number,
  ) => boolean
  setQuantity: (itemId: string, quantity: number) => boolean
  removeItem: (itemId: string) => void
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      catalog: [],

      catalogError: null,
      catalogSource: null,
      setCatalog: (catalog, catalogSource = 'api') => set({ catalog, catalogSource, catalogError: null }),

      getAddError: (productId, size, color, quantity = 1) => {
        const state = get()
        if (state.catalogError) return 'Stock could not be refreshed. Please retry loading products before adding to your bag.'
        if (!state.catalogSource) return 'Product availability is still loading. Please try again shortly.'
        const product = state.catalog.find((entry) => entry.id === productId)
        const inBag = state.items.find((entry) => entry.productId === productId && entry.size === size && entry.color === color)?.quantity ?? 0
        return addSelectionError(product, size, color, inBag, quantity)
      },

      addItem: (productId, size, color, quantity = 1) => {
        if (get().getAddError(productId, size, color, quantity)) return false

        const id = JSON.stringify([productId, size, color])
        const existing = get().items.find((item) => item.id === id)
        const nextQuantity = (existing?.quantity ?? 0) + quantity

        set((state) => ({
          items: existing
            ? state.items.map((item) =>
                item.id === id ? { ...item, quantity: nextQuantity } : item,
              )
            : [...state.items, { id, productId, size, color, quantity }],
        }))

        return true
      },

      setQuantity: (itemId, quantity) => {
        if (
          !Number.isInteger(quantity) ||
          quantity < 1 ||
          quantity > MAX_CART_QUANTITY
        ) return false

        const item = get().items.find((entry) => entry.id === itemId)
        if (!item) return false

        const product = get().catalog.find((entry) => entry.id === item.productId)
        const { limit } = selectionStock(product, item.size, item.color)
        // Keep reductions possible after a stock drop or a failed refresh.
        if (quantity > item.quantity && (get().catalogError || quantity > limit)) return false

        set((state) => ({
          items: state.items.map((entry) =>
            entry.id === itemId ? { ...entry, quantity } : entry,
          ),
        }))
        return true
      },

      removeItem: (itemId) => set((state) => ({
        items: state.items.filter((item) => item.id !== itemId),
      })),
    }),
    {
      name: 'atelier-cart',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
)