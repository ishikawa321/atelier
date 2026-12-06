import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Product } from '../../types/product'
import StoreImage from '../ui/StoreImage'

export default function ProductGallery({ product }: { product: Product }) {
  const images = (product.images?.length
    ? [...product.images].sort((a, b) => a.position - b.position)
    : [{ id: product.id, url: product.image, alt: product.imageAlt, position: 0 }]
  ).filter((entry) => entry.url)
  const [selectedId, setSelectedId] = useState('')
  const [zoomed, setZoomed] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const selected = Math.max(0, images.findIndex((entry) => entry.id === selectedId))
  const image = images[selected]

  function select(index: number) {
    setSelectedId(images[(index + images.length) % images.length]!.id)
    setZoomed(false)
    viewport.current?.scrollTo(0, 0)
  }

  function navigate(event: KeyboardEvent) {
    if (images.length < 2) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      select(selected + (event.key === 'ArrowRight' ? 1 : -1))
    }
  }

  if (!image) return <div className="flex aspect-[3/4] items-center justify-center bg-sand text-sm text-muted">Product photos are unavailable.</div>

  const navigation = images.length > 1 && <>
    <button type="button" className="min-h-11 px-3 underline" aria-label="Previous photo" onClick={() => select(selected - 1)}>Previous</button>
    <span role="status" aria-live="polite" className="text-xs">Photo {selected + 1} of {images.length}</span>
    <button type="button" className="min-h-11 px-3 underline" aria-label="Next photo" onClick={() => select(selected + 1)}>Next</button>
  </>

  return <div onKeyDown={navigate}>
    <button type="button" className="block w-full cursor-zoom-in bg-white" aria-label={`Zoom ${image.alt}`} aria-haspopup="dialog" onClick={() => { setZoomed(false); dialog.current?.showModal() }}>
      <StoreImage src={image.url} alt={image.alt} loading="eager" sizes="(max-width: 1023px) 100vw, 50vw" width={900} height={1200} className="aspect-[3/4] w-full object-contain" />
    </button>
    <div className="mt-3 flex items-center justify-center gap-3">{navigation}</div>
    <div aria-label="Product photographs" className="mt-4 flex gap-3 overflow-x-auto p-1">
      {images.map((entry, index) => <button key={entry.id} type="button" aria-label={`View photo ${index + 1}: ${entry.alt}`} aria-pressed={index === selected} onClick={() => select(index)} className={`shrink-0 border-2 ${index === selected ? 'border-charcoal' : 'border-transparent'}`}>
        <StoreImage src={entry.url} alt="" sizes="80px" width={80} height={100} loading="lazy" className="h-24 w-20 object-cover" />
      </button>)}
    </div>
    <p className="mt-3 text-xs text-muted">Select a thumbnail to change photos. Select the main image to zoom.</p>
    <dialog ref={dialog} className="fixed inset-0 m-auto h-[95svh] max-h-[95svh] w-[95vw] max-w-[95vw] overflow-hidden bg-ivory p-0 backdrop:bg-overlay" onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close() }} aria-label={`${product.name} photo viewer`}>
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border p-3">
          <div className="flex items-center gap-2">{navigation}</div>
          <div className="flex gap-2">
            <button type="button" className="min-h-11 px-3 underline" aria-pressed={zoomed} onClick={() => setZoomed(!zoomed)}>{zoomed ? 'Fit image' : 'Zoom in'}</button>
            <button type="button" autoFocus className="min-h-11 bg-charcoal px-4 text-white" onClick={() => dialog.current?.close()}>Close zoom</button>
          </div>
        </div>
        <div ref={viewport} className="min-h-0 flex-1 overflow-auto overscroll-contain" tabIndex={0} aria-label="Photo; scroll to explore when zoomed">
          <img src={image.url} alt={image.alt} className={zoomed ? 'max-w-none' : 'h-full w-full object-contain'} style={zoomed ? { width: 'max(160vw, 1600px)' } : undefined} />
        </div>
      </div>
    </dialog>
  </div>
}
