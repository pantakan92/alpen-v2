import type { Day } from '../data'
import { toast } from './bus'
import { saveBlob } from './download'

/** Turns the day's illustration into a 1080 × 1350 postcard with its title. */
export async function savePoster(day: Day) {
  const svg = document.querySelector<SVGSVGElement>(`svg[data-art="${day.cid ?? day.n}"]`)
  if (!svg) return
  const copy = svg.cloneNode(true) as SVGSVGElement
  copy.setAttribute('width', '1080')
  copy.setAttribute('height', '1350')
  copy.setAttribute('viewBox', '40 -100 320 400')
  copy.removeAttribute('class')
  const im = new Image()
  im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`
  try {
    await im.decode()
    await document.fonts.ready
    const c = document.createElement('canvas')
    c.width = 1080
    c.height = 1350
    const g = c.getContext('2d')!
    g.drawImage(im, 0, 0, 1080, 1350)
    const shade = g.createLinearGradient(0, 0, 0, 480)
    shade.addColorStop(0, 'rgba(4,24,26,.62)')
    shade.addColorStop(1, 'rgba(4,24,26,0)')
    g.fillStyle = shade
    g.fillRect(0, 0, 1080, 480)
    g.fillStyle = '#fff'
    const font = getComputedStyle(document.body).fontFamily
    g.font = `600 40px ${font}`
    g.fillText(`${day.dow} ${day.dateTh}`, 72, 120)
    let size = 92
    do { g.font = `700 ${size}px ${font}`; size -= 4 } while (g.measureText(day.title).width > 936 && size > 40)
    g.fillText(day.title, 72, 222)
    g.font = `500 38px ${font}`
    g.fillText(day.tagline.length > 46 ? `${day.tagline.slice(0, 45)}…` : day.tagline, 72, 290)
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
    if (blob) await saveBlob(`alpen-day-${day.n}.png`, blob)
  } catch {
    toast('สร้างภาพไม่สำเร็จ ลองอีกครั้ง')
  }
}
