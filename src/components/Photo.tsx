import { usePhotoUrl } from '@/lib/photos'
import { cn } from './ui'

export { usePhotoUrl }

/**
 * A photo the family uploaded. Same props as the `<img>` it replaces, plus
 * a placeholder of the same size while the link is being signed, so nothing
 * on the page moves when it arrives.
 */
export function Photo({
  path, alt = '', className,
}: {
  path?: string | null
  alt?: string
  className?: string
}) {
  const url = usePhotoUrl(path)
  if (!path) return null
  if (!url) return <div className={cn('animate-pulse bg-surface-variant', className)} />
  return <img src={url} alt={alt} className={className} loading="lazy" />
}
