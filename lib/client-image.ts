// Browser-side image preparation for admin uploads (runs only in the browser).
// Phone photos are often 5 to 12 MB; the server accepts up to 4 MB, so large images are resized and re-encoded first.
const MAX_SIDE = 2000
const TARGET_BYTES = 3.2 * 1024 * 1024

export async function compressImage(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file
  let bitmap: ImageBitmap
  try { bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }) } catch { return file }
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  if (scale === 1 && file.size <= TARGET_BYTES && file.type !== "image/heic") { bitmap.close(); return file }

  const canvas = document.createElement("canvas")
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()

  for (const quality of [0.86, 0.78, 0.68]) {
    const blob: Blob | null = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality))
    if (blob && blob.size <= TARGET_BYTES) return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" })
  }
  return file
}
