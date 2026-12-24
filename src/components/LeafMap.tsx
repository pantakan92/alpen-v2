import { useEffect, useRef, type MutableRefObject } from 'react'
import L from 'leaflet'
import { Layers, LocateFixed } from 'lucide-react'
import { baseOf, MAPS, type Base, type OfflineMap } from '../data/maps'
import { can } from '../lib/env'
import { setSetting, useStore } from '../lib/store'
import { cx } from './ui'

export interface Pin {
  id: string
  lat: number
  lng: number
  label: string
  text?: string
  tone?: 'main' | 'glow' | 'opt' | 'done' | 'way' | 'home'
  /** a picture instead of a number: the station we come from */
  icon?: 'train' | 'lift'
  /** a few words under the pin */
  tag?: string
  onClick?: () => void
}
/** 'ride' is a vehicle that brings us to the first stop */
export interface Line { pts: [number, number][]; tone: 'done' | 'next' | 'todo' | 'link' | 'ride'; dash?: boolean }
interface Props {
  pins: Pin[]
  /** real paths between the pins; the next one to walk is drawn on top */
  lines?: Line[]
  /** receives a function that moves the walking figure (null hides it) and one that frames an area */
  drive?: MutableRefObject<{ move: (p: [number, number] | null) => void; frame: (pts: [number, number][]) => void } | null>
  sheets?: string[]
  className?: string
  me?: { lat: number; lng: number; acc?: number; old?: boolean } | null
  /** where the phone points, degrees from north */
  heading?: number | null
  /** keep the blue dot in view as we walk; the padding is what cards cover at the top and bottom */
  follow?: { on: boolean; set: (on: boolean) => void; top: number; bottom: number }
  /** extra classes for the buttons on the right */
  tools?: string
  focus?: { lat: number; lng: number; zoom?: number } | null
  fitKey?: string
  /** rays from a point, e.g. where the sun is: [lat, lng, azimuth, colour] */
  rays?: [number, number, number, string][]
}

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const GLYPH = {
  train: svg('<path d="M8 3.1V7a4 4 0 0 0 8 0V3.1"/><path d="m9 15-1-1"/><path d="m15 15 1-1"/><path d="M9 19c-2.8 0-5-2.2-5-5v-4a8 8 0 0 1 16 0v4c0 2.8-2.2 5-5 5Z"/><path d="m8 19-2 3"/><path d="m16 19 2 3"/>'),
  lift: svg('<path d="m2 9 20-5"/><path d="M12 12V6.5"/><rect width="16" height="10" x="4" y="12" rx="3"/><path d="M9 12v5"/><path d="M15 12v5"/><path d="M4 17h16"/>'),
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const SWISSTOPO = '&copy; <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">swisstopo</a>'
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
const IGN = '&copy; <a href="https://geoservices.ign.fr" target="_blank" rel="noopener">IGN</a>'
const CREDIT: Record<string, string> = { swisstopo: SWISSTOPO, IGN }
const CH: [[number, number], [number, number]] = [[45.8, 5.9], [47.85, 10.6]]

/** On a sharp phone screen, photographs and mountain maps are asked for one level finer and drawn at half size. */
const fine = typeof window !== 'undefined' && window.devicePixelRatio > 1.4
const finer = (deepest: number): L.TileLayerOptions => (fine ? { tileSize: 128, zoomOffset: 1, maxNativeZoom: deepest - 1, maxZoom: 19 } : { maxNativeZoom: deepest, maxZoom: 19 })
const ign = (layer: string, format: string) => `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=${layer}&STYLE=normal&FORMAT=image/${format}&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}`
const alps = () => L.tileLayer('https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg', { ...finer(18), bounds: CH, attribution: SWISSTOPO })
const osm = () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: OSM })
function live(base: Base, sat: boolean): L.TileLayer {
  if (sat) return base === 'ign'
    ? L.tileLayer(ign('ORTHOIMAGERY.ORTHOPHOTOS', 'jpeg'), { ...finer(19), attribution: IGN })
    : L.tileLayer('https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg', { ...finer(19), bounds: CH, attribution: SWISSTOPO })
  if (base === 'ign') return L.tileLayer(ign('GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2', 'png'), { maxZoom: 19, attribution: IGN })
  if (base === 'town') return L.tileLayer('https://tile.osm.ch/osm-swiss-style/{z}/{x}/{y}.png', { maxZoom: 19, attribution: OSM })
  return alps()
}
const url = (m: OfflineMap) => `./maps/${m.file}.webp`

/**
 * Street-level map. The saved sheet of the place is always drawn first, so the map is never blank;
 * live tiles go on top when there is a connection.
 */
export default function LeafMap({ pins, lines, drive, sheets, className, me, focus, fitKey, rays, heading, follow, tools }: Props) {
  const sat = useStore((s) => !!s.settings.sat)
  const saver = useStore((s) => s.settings.saver)
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const meLayer = useRef<L.LayerGroup | null>(null)
  const latest = useRef({ pins, lines })
  latest.current = { pins, lines }
  const moved = useRef(false)
  const lead = useRef(follow)
  lead.current = follow
  const here = useRef(me)
  here.current = me
  const dot = useRef<{ mk: L.Marker; ring: L.Circle } | null>(null)

  const fit = () => {
    const m = map.current
    if (!m) return
    const size = m.getSize()
    if (!size.x || !size.y) return
    const pts: [number, number][] = [...latest.current.pins.map((p) => [p.lat, p.lng] as [number, number]), ...(latest.current.lines ?? []).flatMap((l) => l.pts)]
    if (pts.length === 1) m.setView(pts[0], 16, { animate: false })
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [latest.current.pins.some((p) => p.tag) ? 58 : 40, (lead.current?.top ?? 0) + (can.net ? 62 : 26)], paddingBottomRight: [66, (lead.current?.bottom ?? 0) + (latest.current.pins.some((p) => p.tag) ? 52 : 30)], maxZoom: 16.9, animate: false })
    m.fire('refit')
  }

  useEffect(() => {
    const node = el.current
    if (!node || map.current) return
    const m = L.map(node, { zoomControl: false, attributionControl: false, zoomSnap: 0.25, maxZoom: 19, minZoom: 7, boxZoom: false })
    L.control.attribution({ position: 'bottomright', prefix: false }).addTo(m)
    m.setView([46.8, 7.9], 8)
    map.current = m
    m.createPane('saved').style.zIndex = '150'
    layer.current = L.layerGroup().addTo(m)
    meLayer.current = L.layerGroup().addTo(m)
    const mark = () => { moved.current = true }
    m.on('dragstart', () => lead.current?.set(false))
    node.addEventListener('pointerdown', mark)
    node.addEventListener('wheel', mark, { passive: true })
    const ro = new ResizeObserver(() => { m.invalidateSize({ animate: false }); if (!moved.current) fit() })
    ro.observe(node)
    return () => { ro.disconnect(); node.removeEventListener('pointerdown', mark); node.removeEventListener('wheel', mark); m.remove(); map.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const key = (sheets ?? Object.keys(MAPS)).join()
  useEffect(() => {
    const m = map.current
    if (!m) return
    const g = L.layerGroup().addTo(m)
    const list = key.split(',').filter(Boolean).map((k) => MAPS[k]).filter(Boolean)
    for (const s of list) L.imageOverlay(url(s), s.bounds, { pane: 'saved', className: 'base', attribution: CREDIT[s.credit] ?? OSM, alt: '' }).addTo(g)
    let swapped = false
    if (can.net && !saver) {
      const base = baseOf(list.length <= 2 ? key.split(',')[0] : undefined)
      const top = live(base, sat).addTo(g)
      // a map service that does not answer is replaced by another, unless it is simply that we have no signal
      let good = 0, bad = 0
      top.on('tileload', () => { good++ }).on('tileerror', () => {
        if (good || swapped || ++bad < 4 || !navigator.onLine) return
        swapped = true
        top.remove()
        ;(base === 'ign' ? osm() : alps()).addTo(g)
      })
    }
    return () => { swapped = true; g.remove() }
  }, [key, sat, saver])

  useEffect(() => {
    const m = map.current
    const g = layer.current
    if (!m || !g) return
    // pins that overlap on screen are fanned out side by side; re-laid out on every zoom
    const draw = () => {
      g.clearLayers()
      for (const [lat, lng, az, color] of rays ?? []) {
        const p = m.latLngToContainerPoint([lat, lng])
        const r = (az * Math.PI) / 180
        const q = m.containerPointToLatLng(L.point(p.x + Math.sin(r) * 130, p.y - Math.cos(r) * 130))
        L.polyline([[lat, lng], q], { color, weight: 6, opacity: 0.85, lineCap: 'round' }).addTo(g)
      }
      const order = { ride: 0, done: 0, todo: 1, next: 2, link: 3 }
      for (const l of [...(lines ?? [])].sort((a, b) => order[a.tone] - order[b.tone])) {
        const color = l.tone === 'ride' ? '#2a2f7f' : l.tone === 'link' ? '#1a73e8' : l.tone === 'next' ? '#ff6b4a' : l.tone === 'done' ? '#8b9c9e' : '#0f5c61'
        const w = l.tone === 'next' ? 6 : 4.5
        L.polyline(l.pts, { color: '#ffffff', weight: w + 4, opacity: 0.92, lineJoin: 'round', interactive: false }).addTo(g)
        L.polyline(l.pts, { color, weight: w, opacity: 1, lineJoin: 'round', dashArray: l.dash ? (l.tone === 'ride' ? '11 9' : '1 9') : undefined, interactive: false }).addTo(g)
        if (l.tone === 'next' && !l.dash) L.polyline(l.pts, { color: '#fff', weight: 2.5, opacity: 0.95, className: 'flow', interactive: false }).addTo(g)
      }
      const groups: { pt: L.Point; items: Pin[] }[] = []
      for (const p of pins) {
        const pt = m.latLngToContainerPoint([p.lat, p.lng])
        const hit = groups.find((q) => Math.abs(q.pt.x - pt.x) < 22 && Math.abs(q.pt.y - pt.y) < 22)
        if (hit) hit.items.push(p)
        else groups.push({ pt, items: [p] })
      }
      const wide = m.getSize().x
      for (const grp of groups) grp.items.forEach((p, i) => {
        const dx = Math.round((i - (grp.items.length - 1) / 2) * 27)
        // words under a pin turn away from the edge and from the buttons on the right
        const side = grp.pt.x + dx > wide - 122 ? ' left' : grp.pt.x + dx < 62 ? ' right' : ''
        const icon = L.divIcon({ className: '', html: `<div class="pin ${p.tone && p.tone !== 'main' ? p.tone : ''}">${p.icon ? GLYPH[p.icon] : esc(p.text ?? '')}</div>${p.tag ? `<span class="pin-tag${side}">${esc(p.tag)}</span>` : ''}`, iconSize: [30, 30], iconAnchor: [15 - dx, 15] })
        const mk = L.marker([p.lat, p.lng], { icon, title: p.label, alt: p.label, keyboard: true, riseOnHover: true, zIndexOffset: p.tag ? 800 : p.tone === 'glow' ? 500 : 0 }).addTo(g)
        if (p.onClick) mk.on('click', p.onClick)
        else mk.bindTooltip(esc(p.label), { direction: 'top', offset: [dx, -14] })
      })
    }
    draw()
    m.on('zoomend refit', draw)
    return () => { m.off('zoomend refit', draw) }
  }, [pins, lines, rays])

  useEffect(() => { moved.current = false; fit() }, [fitKey])
  useEffect(() => {
    if (!drive) return
    let mk: L.Marker | null = null
    drive.current = {
      move: (p) => {
        const m = map.current
        if (!m || !p) { mk?.remove(); mk = null; return }
        if (mk) mk.setLatLng(p)
        else mk = L.marker(p, { icon: L.divIcon({ className: '', html: '<div class="walker"><i></i></div>', iconSize: [26, 26], iconAnchor: [13, 13] }), zIndexOffset: 2000, interactive: false }).addTo(m)
      },
      frame: (pts) => { moved.current = true; map.current?.flyToBounds(L.latLngBounds(pts), { padding: [54, 54], maxZoom: 17.5, duration: matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 0.9 }) },
    }
    return () => { mk?.remove(); drive.current = null }
  }, [drive])
  useEffect(() => {
    if (!focus || !map.current) return
    moved.current = true
    map.current.setView([focus.lat, focus.lng], focus.zoom ?? 17, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
  }, [focus])
  // the blue dot glides from fix to fix instead of being drawn anew
  useEffect(() => {
    const g = meLayer.current
    if (!g) return
    if (!me) { g.clearLayers(); dot.current = null; return }
    const acc = me.acc && me.acc < 2000 ? me.acc : 0
    if (!dot.current) dot.current = {
      ring: L.circle([me.lat, me.lng], { radius: acc, color: '#1a73e8', weight: 1, fillOpacity: 0.1, interactive: false }).addTo(g),
      mk: L.marker([me.lat, me.lng], { icon: L.divIcon({ className: '', html: '<div class="cone"></div><div class="me"></div>', iconSize: [20, 20], iconAnchor: [10, 10] }), zIndexOffset: 1000, interactive: false }).addTo(g),
    }
    dot.current.ring.setLatLng([me.lat, me.lng]).setRadius(acc)
    const el = dot.current.mk.getElement()
    el?.classList.add('gliding')
    dot.current.mk.setLatLng([me.lat, me.lng])
    el?.querySelector('.me')?.classList.toggle('old', !!me.old)
    const t = setTimeout(() => el?.classList.remove('gliding'), 320)
    return () => clearTimeout(t)
  }, [me])
  useEffect(() => {
    const c = dot.current?.mk.getElement()?.querySelector<HTMLElement>('.cone')
    if (!c) return
    c.style.opacity = heading == null ? '0' : '1'
    if (heading != null) { // turn the short way round
      const was = Number(c.dataset.a ?? heading)
      const a = was + (((heading - was) % 360) + 540) % 360 - 180
      c.dataset.a = String(a)
      c.style.transform = `rotate(${a}deg)`
    }
  }, [heading, me])

  const centre = (jump = false) => {
    const m = map.current, p = here.current, f = lead.current
    if (!m || !p || !f) return
    const z = jump || m.getZoom() < 16 ? Math.max(m.getZoom(), 17.75) : m.getZoom()
    const to = m.unproject(m.project([p.lat, p.lng], z).add([0, (f.bottom - f.top) / 2]), z)
    moved.current = true
    m.setView(to, z, { animate: !matchMedia('(prefers-reduced-motion: reduce)').matches })
  }
  const on = !!follow?.on
  useEffect(() => { if (on) centre(true) }, [on, !!me]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (on) centre() }, [me?.lat, me?.lng, follow?.top, follow?.bottom]) // eslint-disable-line react-hooks/exhaustive-deps
  const zoom = (d: number) => { const m = map.current, p = here.current; if (!m) return; moved.current = true; if (on && p) m.setZoomAround([p.lat, p.lng], m.getZoom() + d); else m.setZoom(m.getZoom() + d) }

  return (
    <div className={cx('relative isolate overflow-hidden', className)}>
      <div ref={el} className="absolute inset-0" role="application" aria-label="แผนที่ เลื่อนและซูมได้" />
      <div className={cx('absolute right-2 z-[450] flex flex-col overflow-hidden rounded-xl bg-surface text-ink shadow-md', tools ?? 'top-2')}>
        <button className="h-11 w-11 border-0 bg-transparent text-[1.375rem] leading-none" aria-label="ซูมเข้า" onClick={() => zoom(1)}>+</button>
        <button className="h-11 w-11 border-0 border-t border-solid border-line bg-transparent text-[1.375rem] leading-none" aria-label="ซูมออก" onClick={() => zoom(-1)}>−</button>
        <button className="t-tiny h-11 w-11 border-0 border-t border-solid border-line bg-transparent font-semibold" aria-label="กลับไปเห็นทั้งเส้นทาง" onClick={() => { follow?.set(false); moved.current = false; fit() }}>ทั้งหมด</button>
        {follow && <button className={cx('grid h-11 w-11 place-items-center border-0 border-t border-solid border-line bg-transparent', on && 'text-[#1a73e8]')} aria-label="เลื่อนแผนที่ตามเรา" aria-pressed={on} onClick={() => { follow.set(true); centre(true) }}><LocateFixed size={22} /></button>}
      </div>
      {can.net && !saver && <button className={cx('t-tiny absolute left-2 z-[450] flex h-11 items-center gap-1.5 rounded-xl border-0 bg-surface px-3 font-semibold text-ink shadow-md', tools ?? 'top-2')} aria-pressed={sat} onClick={() => setSetting('sat', !sat)}><Layers size={18} /> {sat ? 'แผนที่' : 'ดาวเทียม'}</button>}
    </div>
  )
}
