import type { ImgHTMLAttributes } from 'react'
import { responsiveImage } from '../../lib/responsiveImage'

export default function StoreImage({ src, alt, sizes = '(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw', ...props }: ImgHTMLAttributes<HTMLImageElement>) {
  return <img loading="lazy" decoding="async" {...props} {...responsiveImage(src)} alt={alt ?? ''} sizes={sizes} />
}
