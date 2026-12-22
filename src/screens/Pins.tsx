import { useState } from 'react'
import { BedDouble, MapPin, Sparkles, Utensils } from 'lucide-react'
import { ACTIVITIES } from '../data/activities'
import { stayById } from '../data/places'
import { SPOTS } from '../data/spots'
import { useDays } from '../lib/days'
import { gPlace } from '../lib/links'
import { Page, Pills, Row, Sec } from '../components/ui'

/** Every place of the trip as a Google Maps page (photos, reviews, opening hours), not directions. */
export default function PinsView({ n }: { n?: string }) {
  const days = useDays()
  const [at, setAt] = useState(String(days.find((d) => String(d.n) === n)?.n ?? 1))
  const day = days.find((d) => String(d.n) === at)!
  const stay = stayById(day.stayId)
  return (
    <Page title="หมุดใน Google Maps" sub="แตะเพื่อดูรูป รีวิว และเวลาเปิด" fallback="guide">
      <Pills<string> label="วัน" value={at} onChange={setAt} options={days.map((d) => ({ v: String(d.n), label: `${d.dowShort} ${d.dateTh}` }))} />
      <h2 className="t-title mt-4">{day.title}</h2>
      {day.walks.map((w) => {
        const seen = new Set<string>()
        const list = w.stops.map((s, i) => ({ s, q: SPOTS[`${w.id}:${i}`]?.q })).filter(({ s, q }) => { const k = q ?? `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`; return !seen.has(k) && !!seen.add(k) })
        return (
          <Sec key={w.id} title={w.title}>
            <div className="card rows">
              {list.map(({ s, q }) => <Row key={s.name} icon={MapPin} title={s.name} sub={q ? undefined : 'หมุดตามพิกัด'} href={gPlace({ ...s, q })} />)}
              {(ACTIVITIES[w.id] ?? []).filter((a) => !seen.has(a.q) && !!seen.add(a.q)).map((a) => <Row key={a.name} icon={Sparkles} title={a.name} sub={`กิจกรรม · ${a.price}`} href={gPlace({ q: a.q })} />)}
            </div>
          </Sec>
        )
      })}
      <Sec title="ร้านอาหาร"><div className="card rows">{day.restaurants.map((r) => <Row key={r.name} icon={Utensils} title={r.name} sub={`${r.meal} · ${r.price}`} href={gPlace({ q: r.q })} />)}</div></Sec>
      {stay && <Sec title="ที่พัก"><div className="card rows"><Row icon={BedDouble} title={stay.name} sub={stay.address} href={gPlace({ q: stay.address })} /></div></Sec>}
    </Page>
  )
}
