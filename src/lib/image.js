// 照片在本机缩放后才发送。尺寸控制在模型不会再次缩放的范围内，返回的坐标才能直接对上。
const MAX_EDGE = 1568
const MAX_TOKENS = 3000

const fits = (w, h) => Math.ceil(w / 28) * 28 <= MAX_EDGE && Math.ceil(h / 28) * 28 <= MAX_EDGE && Math.ceil(w / 28) * Math.ceil(h / 28) <= MAX_TOKENS
export function fitSize(width, height) {
  if (fits(width, height)) return [width, height]
  const long = Math.max(width, height); let lo = 1; let hi = long
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1; const k = mid / long
    if (fits(Math.max(1, Math.round(width * k)), Math.max(1, Math.round(height * k)))) lo = mid; else hi = mid
  }
  return [Math.max(1, Math.round((width * lo) / long)), Math.max(1, Math.round((height * lo) / long))]
}

export async function preparePhoto(blob) {
  if (blob.type && !blob.type.startsWith('image/')) throw new Error('请选择图片文件')
  let bitmap
  try { bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' }) } catch { throw new Error('这张图片打不开，请换成 JPG 或 PNG 格式') }
  if (Math.min(bitmap.width, bitmap.height) < 200) throw new Error('图片太小，看不清细节，请换一张大一些的')
  const [width, height] = fitSize(bitmap.width, bitmap.height)
  const canvas = Object.assign(document.createElement('canvas'), { width, height })
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const url = canvas.toDataURL('image/jpeg', 0.9)
  return { url, data: url.slice(url.indexOf(',') + 1), type: 'image/jpeg', width, height }
}

export function saveBlob(blob, filename) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: filename })
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}
export const canvasBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
