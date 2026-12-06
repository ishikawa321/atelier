import { useCartStore } from '../store/cartStore'
import { addSelectionError, selectionStock } from './stock'

export function useProductAvailability(productId: string, size: string, color: string) {
  const product = useCartStore((state) => state.catalog.find((entry) => entry.id === productId))
  const loaded = useCartStore((state) => Boolean(state.catalogSource))
  const catalogError = useCartStore((state) => state.catalogError)
  const inBag = useCartStore((state) => state.items.find(
    (item) => item.productId === productId && item.size === size && item.color === color,
  )?.quantity ?? 0)
  const availability = selectionStock(product, size, color, inBag)
  const soldOut = Boolean(product) && !product?.variants.some((entry) => entry.stock > 0)
  const message = catalogError
    ? 'Stock could not be refreshed. Please retry loading products.'
    : !loaded
      ? 'Loading product availability...'
      : !product
        ? 'This product is no longer available.'
        : soldOut
          ? 'This product is sold out.'
          : size && color ? addSelectionError(product, size, color, inBag, 1) ?? '' : ''
  const sizeStock = (option: string) => product?.variants.filter((entry) => entry.size === option && (!color || entry.colorName === color)).reduce((sum, entry) => sum + entry.stock, 0) ?? 0
  // Color changes clear an incompatible size, so all stocked colors remain selectable.
  const colorStock = (option: string) => product?.variants.filter((entry) => entry.colorName === option).reduce((sum, entry) => sum + entry.stock, 0) ?? 0
  const sizeForColor = (nextColor: string) => {
    if (product?.variants.some((entry) => entry.size === size && entry.colorName === nextColor && entry.stock > 0)) return size
    const sizes = [...new Set(product?.variants.map((entry) => entry.size))]
    return sizes.length === 1 && product?.variants.some((entry) => entry.size === sizes[0] && entry.colorName === nextColor && entry.stock > 0) ? sizes[0]! : ''
  }
  return { sizeForColor, ...availability, soldOut, message, sizeStock, colorStock, loaded }
}
