/**
 * Compresses any uploaded smartphone/desktop image to a crisp JPEG data URL
 * (max 1080px, ~80-160KB) so uploads are instant even on mobile 4G.
 */
export async function compressImageFile(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Seleziona un file immagine valido (JPG, PNG o WebP).')
  }

  const bitmap = await createImageBitmap(file)
  const maxDim = 1080
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height))
  const width = Math.max(1, Math.round(bitmap.width * scale))
  const height = Math.max(1, Math.round(bitmap.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    bitmap.close()
    throw new Error('Impossibile elaborare l’immagine sul browser.')
  }

  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()

  let quality = 0.78
  let dataUrl = canvas.toDataURL('image/jpeg', quality)
  while (dataUrl.length > 350_000 && quality > 0.4) {
    quality -= 0.12
    dataUrl = canvas.toDataURL('image/jpeg', quality)
  }

  if (dataUrl.length > 370_000) {
    throw new Error('Immagine troppo pesante anche dopo compressione. Prova un’altra foto.')
  }

  return dataUrl
}
