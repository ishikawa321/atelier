import { Heart } from 'lucide-react'
import { useWishlistStore } from '../../store/wishlistStore'

type WishlistButtonProps = {
  productId: string
  productName: string
}

export default function WishlistButton({
  productId,
  productName,
}: WishlistButtonProps) {
  const isSaved = useWishlistStore((state) =>
    state.productIds.includes(productId),
  )

  const toggleProduct = useWishlistStore(
    (state) => state.toggleProduct,
  )

  return (
    <button
      type="button"
      aria-label={`Save ${productName} to wishlist`}
      aria-pressed={isSaved}
      title={isSaved ? 'Remove from wishlist' : 'Add to wishlist'}
      onClick={() => toggleProduct(productId)}
      className="inline-flex h-11 w-11 items-center
        justify-center rounded-full bg-ivory text-charcoal
        transition-colors hover:bg-sand
        motion-reduce:transition-none"
    >
      <Heart
        size={19}
        strokeWidth={1.5}
        fill={isSaved ? 'currentColor' : 'none'}
        aria-hidden="true"
      />
    </button>
  )
}