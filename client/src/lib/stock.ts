export const MAX_CART_QUANTITY = 999

export type StockProduct = {
  id: string
  variants: { size: string; colorName: string; stock: number }[]
}

export function selectionStock(
  product: StockProduct | undefined,
  size: string,
  color: string,
  inBag = 0,
) {
  const variant = product?.variants.find(
    (entry) => entry.size === size && entry.colorName === color,
  )
  const stock = variant?.stock ?? 0
  const limit = Math.min(MAX_CART_QUANTITY, stock)
  return {
    exists: Boolean(variant),
    stock,
    limit,
    inBag,
    remaining: Math.max(0, limit - inBag),
    exceedsStock: inBag > stock,
    exceedsLimit: inBag > limit,
  }
}

export function addSelectionError(
  product: StockProduct | undefined,
  size: string,
  color: string,
  inBag: number,
  quantity: number,
) {
  if (!size || !color) return 'Please choose a size and color.'
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    return 'Choose a whole-number quantity of at least 1.'
  }
  if (!product) return 'This product is no longer available.'
  const availability = selectionStock(product, size, color, inBag)
  if (!availability.exists) return 'This size and color combination is not available. Please choose another selection.'
  if (!availability.stock) return 'This selection is sold out. Please choose another size or color.'
  if (availability.exceedsStock) {
    return `Only ${availability.stock} available, but you already have ${inBag} in your bag. Reduce your bag quantity first.`
  }
  if (inBag + quantity > availability.limit) {
    if (availability.stock > MAX_CART_QUANTITY && inBag + quantity > MAX_CART_QUANTITY) {
      return `The bag limit is ${MAX_CART_QUANTITY} per size and color. You already have ${inBag} in your bag.`
    }
    return `Only ${availability.stock} available; ${inBag} already in your bag. You can add ${availability.remaining} more.`
  }
  return null
}
