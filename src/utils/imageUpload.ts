import { coverCrop, isAvatarDataUrl, validateAvatarFile, validateDimensions } from '../game/avatar'

export type AvatarUploadResult = { ok: true; dataUrl: string } | { ok: false; reason: string }

/** Bytes read from the start of the file for the magic-byte check (WebP needs 12). */
const HEAD_BYTES = 16
const QUALITY = 0.85

/**
 * Browser glue for an uploaded avatar; every rule it applies lives in src/game/avatar.ts (tested).
 * Runs entirely on this device: nothing is sent anywhere.
 *  1. Check type, size and magic bytes before decoding (SVG is never decoded).
 *  2. Decode with createImageBitmap (applies EXIF orientation) and check the dimensions.
 *  3. Centre-crop to a 256 px square on a canvas.
 *  4. Re-encode as WebP, or JPEG where the browser cannot encode WebP. Re-encoding also drops
 *     EXIF metadata such as GPS location.
 *  5. Check the final data URL against the storage size limit.
 */
export async function processAvatarFile(file: File): Promise<AvatarUploadResult> {
  const head = new Uint8Array(await file.slice(0, HEAD_BYTES).arrayBuffer())
  const fileCheck = validateAvatarFile({ mimeType: file.type, size: file.size, head })
  if (!fileCheck.ok) return fileCheck

  let bitmap: ImageBitmap
  try {
    bitmap = await createImageBitmap(file)
  } catch {
    return { ok: false, reason: "Couldn't read that image" }
  }

  try {
    const sizeCheck = validateDimensions(bitmap.width, bitmap.height)
    if (!sizeCheck.ok) return sizeCheck

    const { sx, sy, size, target } = coverCrop(bitmap.width, bitmap.height)
    const canvas = document.createElement('canvas')
    canvas.width = target
    canvas.height = target
    const context = canvas.getContext('2d')
    if (!context) return { ok: false, reason: "Couldn't process that image" }
    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, sx, sy, size, size, 0, 0, target, target)

    // Some browsers silently return PNG when asked for WebP; fall back to JPEG (much smaller than PNG).
    let dataUrl = canvas.toDataURL('image/webp', QUALITY)
    if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', QUALITY)

    if (!isAvatarDataUrl(dataUrl)) return { ok: false, reason: 'That image is too large to save, even after resizing' }
    return { ok: true, dataUrl }
  } finally {
    bitmap.close()
  }
}
