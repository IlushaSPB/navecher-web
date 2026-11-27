// Сжатие фото перед загрузкой: длинная сторона до 1600 px, JPEG ≈ 0.85, поворот по EXIF.
// Так загрузка с телефона идёт секунды, а не минуты; сервер всё равно пересохранит картинку и сотрёт EXIF.
const MAX_SIDE = 1600
const QUALITY = 0.85

// UnsupportedImageError — браузер не смог прочитать картинку (HEIC и т. п.): такую не шлём, просим JPEG.
export class UnsupportedImageError extends Error {}

const toJpeg = (canvas: HTMLCanvasElement) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', QUALITY))

// decode — картинка в ImageBitmap; старые браузеры не знают imageOrientation: 'from-image' — тогда без опции.
async function decode(file: Blob): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch (e) {
    if (!(e instanceof TypeError)) throw new UnsupportedImageError('image cannot be decoded')
  }
  try {
    return await createImageBitmap(file)
  } catch {
    throw new UnsupportedImageError('image cannot be decoded')
  }
}

// draw — уменьшенная копия на холсте; нет 2d-контекста (кончилась память) — ошибка, а не пустой кадр.
function draw(bitmap: ImageBitmap): HTMLCanvasElement {
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('canvas 2d context is unavailable')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

// compressImage — JPEG до 1600 px. Не читается — UnsupportedImageError; браузер без createImageBitmap
// или холст не отдал JPEG — исходный файл (картинка читается, сервер её примет).
export async function compressImage(file: Blob): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return file
  const bitmap = await decode(file)
  let canvas: HTMLCanvasElement | null = null
  try {
    canvas = draw(bitmap)
    const jpeg = await toJpeg(canvas)
    return jpeg && jpeg.size > 0 ? jpeg : file
  } finally {
    bitmap.close()
    // iOS держит память холста, пока он не обнулён
    if (canvas) canvas.width = canvas.height = 0
  }
}
