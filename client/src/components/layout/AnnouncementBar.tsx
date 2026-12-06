import { useShipping } from '../../lib/useShipping'
import { formatCurrency } from '../../lib/formatCurrency'
export default function AnnouncementBar() {
  const shipping = useShipping()
  return (
    <div
      className="flex min-h-8 items-center justify-center
        bg-charcoal px-4 py-1 text-center text-[10px]
        font-medium tracking-[0.08em] text-white sm:text-[11px]"
    >
      {shipping.data ? `COMPLIMENTARY SHIPPING ON ORDERS OF ${formatCurrency(shipping.data.freeThreshold)} OR MORE` : 'CONSIDERED ESSENTIALS FOR EVERY DAY'}
    </div>
  )
}
