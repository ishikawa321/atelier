import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

type WishlistState = {
  productIds: string[]
  toggleProduct: (productId: string) => void
}

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set) => ({
      productIds: [],

      toggleProduct: (productId) =>
        set((state) => ({
          productIds: state.productIds.includes(productId)
            ? state.productIds.filter((id) => id !== productId)
            : [...state.productIds, productId],
        })),
    }),
    {
      name: 'atelier-wishlist',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        productIds: state.productIds,
      }),
    },
  ),
)