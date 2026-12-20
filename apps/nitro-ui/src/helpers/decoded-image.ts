import { useEffect, useState } from 'react'
import type { Image, ImageLoader } from 'nitro-ui-renderer/hybrids'

const decoded = new Map<ImageLoader, Image>()

/**
 * Decodes an image once and keeps it. Native options that take an `ImageLoader` (header and
 * tab icons) load it again for every screen, so a pushed screen's icon appears a moment after
 * the push. Passing the decoded `Image` instead shows it in the same frame.
 * Returns the loader itself until the first decode finishes.
 */
export function useDecodedImage(loader: ImageLoader): Image | ImageLoader {
  // Only re-renders once a decode lands; the image itself is read from the cache.
  const [, setRevision] = useState(0)
  useEffect(() => {
    if (decoded.has(loader)) return
    let active = true
    loader.loadImage().then((result) => {
      decoded.set(loader, result)
      if (active) setRevision((revision) => revision + 1)
    })
    return () => {
      active = false
    }
  }, [loader])
  return decoded.get(loader) ?? loader
}
