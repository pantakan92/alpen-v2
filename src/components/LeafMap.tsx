import { useEffect, useRef, type MutableRefObject } from 'react'
import L from 'leaflet'
import { MAPS, type OfflineMap } from '../data/maps'
import { can } from '../lib/env'
import { getState } from '../lib/store'
import { cx } from './ui'

export interface Pin {
  id: string
  lat: number
  lng: number
  label: string
  text?: string
  tone?: 'main' | 'glow' | 'opt' | 'done' | 'way' | 'home'
  onClick?: () => void
}
export interface Line { pts: [number, number][]; tone: 'done' | 'next' | 'todo'; dash?: boolean }
interface Props {
  pins: Pin[]
  /** real paths between the pins; the next one to walk is drawn on top */
  lines?: Line[]
  /** receives a function that moves the walking figure (null hides it) and one that frames an area */
  drive?: MutableRefObject<{ move: (p: [number, number] | null) => void; frame: (pts: [number, number][]) => void } | null>
  sheets?: string[]
  className?: string
  me?: { lat: number; lng: number; acc?: number } | null
  focus?: { lat: number; lng: number; zoom?: number } | null
  fitKey?: string
  /** rays from a point, e.g. where the sun is: [lat, lng, azimuth, colour] */
  rays?: [number, number, number, string][]
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const SWISSTOPO = '&copy; <a href="https://www.swisstopo.admin.ch" target="_blank" rel="noopener">swisstopo</a>'
const OSM = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap contributors</a>'
const url = (m: OfflineMap) => `./maps/${m.file}.webp`

/**
 * Street-level map. The saved sheet of the place is always drawn first, so the map is never blank;
 * live tiles go on top when there is a connection.
 */
export default function LeafMap({ pins, lines, drive, sheets, className, me, focus, fitKey, rays }: Props) {
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<L.Map | null>(null)
  const layer = useRef<L.LayerGroup | null>(null)
  const meLayer = useRef<L.LayerGroup | null>(null)
  const latest = useRef({ pins, lines })
  latest.current = { pins, lines }
  const moved = useRef(false)

  const fit = () => {
    const m = map.current
    if (!m) return
    const size = m.getSize()
    if (!size.x || !size.y) return
    const pts: [number, number][] = [...latest.current.pins.map((p) => [p.lat, p.lng] as [number, number]), ...(latest.current.lines ?? []).flatMap((l) => l.pts)]
    if (pts.length === 1) m.setView(pts[0], 16, { animate: false })
    else if (pts.length > 1) m.fitBounds(L.latLngBounds(pts), { paddingTopLeft: [22, 26], paddingBottomRight: [66, 30], maxZoom: 16.9, animate: false })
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
    for (const s of list) L.imageOverlay(url(s), s.bounds, { pane: 'saved', className: 'base', attribution: s.credit === 'swisstopo' ? SWISSTOPO : OSM, alt: '' }).addTo(g)
    const france = list.length > 0 && list.every((s) => s.credit !== 'swisstopo')
    if (can.net && !getState().settings.saver) {
      const swiss = L.tileLayer('https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.pixelkarte-farbe/default/current/3857/{z}/{x}/{y}.jpeg', { maxNativeZoom: 18, maxZoom: 19, bounds: [[45.8, 5.9], [47.85, 10.6]], attribution: SWISSTOPO })
      const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: OSM })
      if (france || list.length > 2) osm.addTo(g)
      if (!france) swiss.addTo(g)
    }
    return () => { g.remove() }
  }, [key])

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
      const order = { done: 0, todo: 1, next: 2 }
      for (const l of [...(lines ?? [])].sort((a, b) => order[a.tone] - order[b.tone])) {
        const color = l.tone === 'next' ? '#ff6b4a' : l.tone === 'done' ? '#8b9c9e' : '#0f5c61'
        const w = l.tone === 'next' ? 6 : 4.5
        L.polyline(l.pts, { color: '#ffffff', weight: w + 4, opacity: 0.92, lineJoin: 'round', interactive: false }).addTo(g)
        L.polyline(l.pts, { color, weight: w, opacity: 1, lineJoin: 'round', dashArray: l.dash ? '1 9' : undefined, interactive: false }).addTo(g)
        if (l.tone === 'next' && !l.dash) L.polyline(l.pts, { color: '#fff', weight: 2.5, opacity: 0.95, className: 'flow', interactive: false }).addTo(g)
      }
      const groups: { pt: L.Point; items: Pin[] }[] = []
      for (const p of pins) {
        const pt = m.latLngToContainerPoint([p.lat, p.lng])
        const hit = groups.find((q) => Math.abs(q.pt.x - pt.x) < 22 && Math.abs(q.pt.y - pt.y) < 22)
        if (hit) hit.items.push(p)
        else groups.push({ pt, items: [p] })
      }
      for (const grp of groups) grp.items.forEach((p, i) => {
        const dx = Math.round((i - (grp.items.length - 1) / 2) * 27)
        const icon = L.divIcon({ className: '', html: `<div class="pin ${p.tone && p.tone !== 'main' ? p.tone : ''}">${esc(p.text ?? '')}</div>`, iconSize: [30, 30], iconAnchor: [15 - dx, 15] })
        const mk = L.marker([p.lat, p.lng], { icon, title: p.label, alt: p.label, keyboard: true, riseOnHover: true, zIndexOffset: p.tone === 'glow' ? 500 : 0 }).addTo(g)
        if (p.onClick) mk.on('click', p.onClick)
        else mk.bindTooltip(esc(p.label), { direction: 'top', offset: [dx, -14] })
      })
    }
    draw()
    m.on('zoomend', draw)
    return () => { m.off('zoomend', draw) }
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
  useEffect(() => {
    const g = meLayer.current
    if (!g) return
    g.clearLayers()
    if (!me) return
    if (me.acc && me.acc < 2000) L.circle([me.lat, me.lng], { radius: me.acc, color: '#1a73e8', weight: 1, fillOpacity: 0.1 }).addTo(g)
    L.marker([me.lat, me.lng], { icon: L.divIcon({ className: '', html: '<div class="me"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), zIndexOffset: 1000, interactive: false }).addTo(g)
  }, [me])

  return (
    <div className={cx('relative isolate overflow-hidden', className)}>
      <div ref={el} className="absolute inset-0" role="application" aria-label="แผนที่ เลื่อนและซูมได้" />
      <div className="absolute right-2 top-2 z-[450] flex flex-col overflow-hidden rounded-xl bg-surface text-ink shadow-md">
        <button className="h-11 w-11 border-0 bg-transparent text-[1.375rem] leading-none" aria-label="ซูมเข้า" onClick={() => { moved.current = true; map.current?.zoomIn(1) }}>+</button>
        <button className="h-11 w-11 border-0 border-t border-solid border-line bg-transparent text-[1.375rem] leading-none" aria-label="ซูมออก" onClick={() => { moved.current = true; map.current?.zoomOut(1) }}>−</button>
        <button className="t-tiny h-11 w-11 border-0 border-t border-solid border-line bg-transparent font-semibold" aria-label="กลับไปเห็นทั้งเส้นทาง" onClick={() => { moved.current = false; fit() }}>ทั้งหมด</button>
      </div>
    </div>
  )
}
