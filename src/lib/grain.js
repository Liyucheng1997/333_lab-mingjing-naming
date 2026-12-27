// 拓片的石花：启动时生成一次小块噪点，铺在所有墨底上
export function installGrain() {
  const size = 256
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size })
  const ctx = canvas.getContext('2d'); const img = ctx.createImageData(size, size)
  let seed = 7
  const rand = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  for (let i = 0; i < size * size; i++) {
    const r = rand(); const white = r > 0.5
    img.data.fill(white ? 255 : 0, i * 4, i * 4 + 3)
    img.data[i * 4 + 3] = white ? (r > 0.9985 ? 46 : r * 9) : 20 * (1 - r)
  }
  ctx.putImageData(img, 0, 0)
  document.documentElement.style.setProperty('--grain', `url(${canvas.toDataURL()})`)
}
