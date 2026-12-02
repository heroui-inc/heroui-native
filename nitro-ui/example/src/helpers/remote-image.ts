import { ImageLoader } from 'nitro-ui-renderer/hybrids'

const loaders = new Map<string, ImageLoader>()

/**
 * One reusable ImageLoader per URL (NitroUI README: "reuse it for that URL"). The Image view
 * decodes the bytes at its own pixel size, so a thumbnail doesn't hold the full-size bitmap.
 * The demo CDN has no resize parameters; with one, request layout size × screen scale here
 * (nitro-ui-performance skill: "Request remote images at display size").
 */
export function remoteImage(url: string): ImageLoader {
  let loader = loaders.get(url)
  if (loader === undefined) {
    loader = new ImageLoader(async () => {
      const response = await fetch(url)
      if (!response.ok) throw new Error(`Image request failed: ${response.status}`)
      return response.arrayBuffer()
    })
    loaders.set(url, loader)
  }
  return loader
}

/**
 * img.heroui.chat resizes on the server (`w`/`h`), so request the avatar's display size at 3×
 * (the densest phone screens) instead of the RN example's 400 × 400 originals.
 */
export function sizedRemoteImage(url: string, points: number): ImageLoader {
  const pixels = String(Math.ceil(points * 3))
  return remoteImage(url.replace(/([?&])w=\d+/, `$1w=${pixels}`).replace(/([?&])h=\d+/, `$1h=${pixels}`))
}
