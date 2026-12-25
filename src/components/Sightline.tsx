import { Eye } from 'lucide-react'
import type { DayFx } from '../data/forecast'
import { cloudChance } from '../lib/daylight'
import { clash, FAR, farShort, farTh, LOOK, showsTh } from '../lib/visibility'
import { cx } from './ui'
import { TONE_BG } from './WeatherBits'

/** 1 km → 0, 60 km → 100: near distances matter most, so the ruler is logarithmic. */
const pos = (km: number) => Math.max(2, Math.min(98, (Math.log(Math.max(0.5, km)) - Math.log(0.5)) / (Math.log(FAR) - Math.log(0.5)) * 100))

/** How far one can see, on a ruler with the summit marked on it, and the separate risk of standing in the cloud. */
export function Sightline({ d, place, date, today }: { d: NonNullable<DayFx['day']>; place: string; date: string; today: string }) {
  const look = LOOK[place]
  const v = d.vis!
  const ahead = Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000))
  const p = d.at != null ? cloudChance(d.at, ahead) : null
  const tone = d.see == null ? (v < 1 ? 'stop' : v < 4 ? 'wait' : 'go') : d.see >= 70 ? 'go' : d.see >= 25 ? 'wait' : 'stop'
  return (
    <section className="rounded-2xl bg-surface-2 p-3" aria-label="มองเห็นได้ไกลแค่ไหน" data-sight={place}>
      <div className="flex items-center gap-2"><Eye size={18} className="shrink-0 text-link" /><p className="t-note min-w-0 flex-1"><b>เห็นไกล{farTh(v)}</b></p>{look && d.see != null && <span className={cx('t-note shrink-0 rounded-full px-2.5 py-0.5 font-semibold', TONE_BG[tone])}>{showsTh(d.see)}</span>}</div>
      <div className="relative mt-3 h-2.5 rounded-full bg-surface" role="img" aria-label={`เห็นไกล${farTh(v)}${look ? ` ${look.name} อยู่ห่าง ${Math.round(look.km)} กิโลเมตร` : ''}`}>
        <span className={cx('absolute inset-y-0 left-0 rounded-full', tone === 'go' ? 'bg-link' : tone === 'wait' ? 'bg-glow' : 'bg-stop')} style={{ width: `${pos(v)}%` }} />
        {look && <span className="absolute -inset-y-1 w-1 -translate-x-1/2 rounded-full bg-ink ring-2 ring-surface-2" style={{ left: `${pos(look.km)}%` }} />}
      </div>
      {look && <p className="t-tiny mt-1.5 text-mute">ขีดเข้มคือ {look.name} ห่างราว <span className="num">{Math.round(look.km)}</span> กม.</p>}
      <p className="t-tiny mt-1 text-mute">{p != null && p >= 10 ? <>ตัวเลขนี้คือตอนไม่ได้อยู่ในเมฆ เสี่ยงอยู่ในเมฆ <span className="num font-semibold text-ink">{p}%</span> ซึ่งจะเห็นไม่ถึง 200 ม.</> : 'คิดจากหิมะหรือฝนที่ตกกับความชื้นของอากาศ'}{d.us != null && <> · แบบจำลองสหรัฐฯ บอก <span className="num">{d.us >= 10 ? Math.round(d.us) : d.us}</span> กม.</>}</p>
      {clash(place, d) && <p className="t-note mt-1.5 font-semibold text-warn">สองแหล่งขัดกัน ค่าจริงอยู่ได้ตั้งแต่ <span className="num">{farShort(Math.min(v, d.us!))}</span> ถึง <span className="num">{farShort(Math.max(v, d.us!))}</span> กม. ดูกล้องสดก่อนจ่ายค่าขึ้นเขา</p>}
    </section>
  )
}
