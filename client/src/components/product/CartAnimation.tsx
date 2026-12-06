import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useCartStore } from '../../store/cartStore'
import type { Product } from '../../types/product'
import { CART_FLIGHT_DURATION, CART_PULSE_DURATION } from '../../lib/cartAnimationTiming'

export default function CartAnimation() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const cleanups = new Set<() => void>()

    const unsubscribe = useCartStore.subscribe((state, previous) => {
      if (state.items === previous.items) return

      const added = state.items.find((item) => {
        const old = previous.items.find((entry) => entry.id === item.id)
        return item.quantity > (old?.quantity ?? 0)
      })

      if (!added) return

      const cart = document.querySelector<HTMLAnchorElement>(
        'header a[href="/cart"]',
      )

      if (!cart) return

      const reducedMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
      ).matches

      if (reducedMotion) return

      const target = cart.getBoundingClientRect()
      if (target.width === 0 || target.height === 0) return

      const origin = document.activeElement?.getBoundingClientRect()
      const startX = origin && origin.width > 0
        ? origin.left + origin.width / 2
        : window.innerWidth / 2
      const startY = origin && origin.height > 0
        ? origin.top + origin.height / 2
        : window.innerHeight / 2

      const products = queryClient.getQueryData<Product[]>(['products'])
      const product = products?.find((entry) => entry.id === added.productId)

      const particle = document.createElement('div')
      particle.setAttribute('aria-hidden', 'true')
      particle.style.cssText = `
        position: fixed;
        inset: auto;
        left: ${startX - 28}px;
        top: ${startY - 28}px;
        width: 56px;
        height: 56px;
        margin: 0;
        padding: 0;
        border: 2px solid white;
        border-radius: 50%;
        background: #E9E1D8;
        color: #242321;
        box-shadow: 0 8px 24px #0003;
        overflow: hidden;
        pointer-events: none;
        z-index: 2147483647;
        display: grid;
        place-items: center;
        font: 24px sans-serif;
      `

      if (product?.image) {
        const image = document.createElement('img')
        image.src = product.image
        image.alt = ''
        image.style.cssText = 'width:100%;height:100%;object-fit:cover'
        particle.append(image)
      } else {
        particle.textContent = '+'
      }

      // Keep the animation above the Quick Add modal.
      const host = document.querySelector('dialog[open]') ?? document.body
      host.append(particle)

      const dx = target.left + target.width / 2 - startX
      const dy = target.top + target.height / 2 - startY

      const flight = particle.animate(
        [
          { transform: 'translate(0, 0) scale(1)', opacity: 1 },
          {
            transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 70}px) scale(.85)`,
            opacity: 1,
            offset: 0.5,
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(.2)`,
            opacity: 0,
          },
        ],
        {
          duration: CART_FLIGHT_DURATION,
          easing: 'cubic-bezier(.22,.61,.36,1)',
        },
      )

      let pulse: Animation | undefined

      const cleanup = () => {
        flight.cancel()
        pulse?.cancel()
        particle.remove()
        cleanups.delete(cleanup)
      }

      cleanups.add(cleanup)

      flight.onfinish = () => {
        particle.remove()
        pulse = cart.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(1.2)' },
            { transform: 'scale(1)' },
          ],
          { duration: CART_PULSE_DURATION, easing: 'ease-out' },
        )
        pulse.onfinish = cleanup
      }
    })

    return () => {
      unsubscribe()
      cleanups.forEach((cleanup) => cleanup())
    }
  }, [queryClient])

  return null
}
