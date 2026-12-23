import { BedDouble, ChevronRight, HeartHandshake, Phone, Siren, Toilet } from 'lucide-react'
import { stayById } from '../data/places'
import { useNow } from '../lib/clock'
import { dayN, rideFor } from '../lib/days'
import { todayView, travelNow, tripStatus } from '../lib/engine'
import { bkkClock, fmtClock, fmtDur } from '../lib/time'
import { tel } from '../lib/links'
import { setSetting, useStore } from '../lib/store'
import { go } from '../lib/router'
import { open } from '../lib/bus'
import { photoFor } from '../data/townPhoto'
import { GUIDE } from '../data/guide'
import { Listen } from '../components/TownGuide'
import { Ext, img, Say } from '../components/ui'

/** One screen for the mother's phone: what we are doing, what comes next, and three big buttons. */
export default function Mom() {
  const now = useNow(15)
  const s = useStore((x) => x)
  const st = tripStatus(now)
  const fly = travelNow(now)
  const day = st.day ?? dayN(1)
  const v = st.day ? todayView(day, now, s) : null
  const cur = v?.current
  const next = v?.events.find((e) => !v.past.has(e.id) && e !== cur && e.s > now)
  const stay = stayById(day.stayId)
  const pl = next?.depart ? rideFor(next.id)?.[0]?.pl : undefined
  const title = fly ? (fly.kind === 'air' ? `อยู่บนเครื่องบินไป${fly.leg.toCity}` : fly.kind === 'before' ? 'วันนี้ขึ้นเครื่องไปสวิส' : `รอเครื่องที่${fly.leg.fromCity}`) : st.phase === 'pre' ? `อีก ${st.daysToGo} วันไปสวิส` : st.phase === 'post' ? 'กลับถึงบ้านแล้ว' : cur ? cur.title : v?.finished ? 'พักผ่อนได้แล้ว' : 'พร้อมออกเดินทาง'
  const nextLine = next ? `${next.start} ${next.title}` : ''
  const phone = s.settings.sonPhone
  return (
    <div className="min-h-dvh bg-bg pb-10 pad-top">
      <div className="mx-auto max-w-xl px-5">
        <div className="flex items-center justify-between py-4"><p className="num text-[1.375rem] font-semibold">{fmtClock(now)} <span className="t-body font-normal text-mute">สวิส · ไทย {bkkClock(now)}</span></p><button className="btn btn-sm" onClick={() => setSetting('mom', false)}>ออก</button></div>
        <img src={img(photoFor(cur?.walkId) ?? day.heroes[0])} alt="" className="h-52 w-full rounded-card object-cover" />
        <p className="mt-5 text-[1.125rem] text-mute">ตอนนี้</p>
        <div className="flex items-start gap-3"><h1 className="flex-1 text-[2rem] font-bold leading-snug">{title}</h1><Say text={`ตอนนี้ ${title}. ${nextLine ? `ต่อไป ${nextLine}` : ''}`} className="!h-14 !w-14" /></div>
        {cur?.walkId && GUIDE[cur.walkId] && !cur.planB && <><p className="mt-3 text-[1.1875rem] leading-relaxed">{GUIDE[cur.walkId].hook}</p><Listen id={cur.walkId} short className="btn-main mt-4 !min-h-16 w-full text-[1.25rem]" /></>}
        {next && (
          <section className="mt-5 rounded-card bg-[#0b3a3d] p-6 text-white">
            <p className="text-[1.125rem] text-white/85">ต่อไป อีก {fmtDur((next.s - now) / 60000)}</p>
            <p className="clock mt-1 text-[4rem]">{next.start}</p>
            <p className="mt-1 text-[1.5rem] font-semibold leading-snug">{next.title}</p>
            {pl && <p className="mt-3 flex items-center gap-3 text-[1.25rem]">ชานชาลา <span className="plate h-14 min-w-14 text-[2rem]">{pl}</span></p>}
          </section>
        )}
        {st.day && <button className="card mt-4 flex w-full items-start gap-4 border-0 p-5 text-left" onClick={() => open({ kind: 'near', what: 'wc' })}><Toilet size={30} className="shrink-0 text-link" /><span className="min-w-0 flex-1 text-[1.125rem] leading-relaxed"><b className="block">ห้องน้ำใกล้สุด</b>{day.mom.toilets}</span><ChevronRight size={24} className="shrink-0 self-center text-mute" /></button>}
        <div className="mt-4 grid gap-3">
          {phone ? <Ext href={tel(phone)} className="btn btn-main !min-h-20 text-[1.375rem]"><Phone size={28} /> โทรหาลูก</Ext> : <button className="btn !min-h-16 text-[1.125rem]" onClick={() => { setSetting('mom', false); go('settings') }}>ใส่เบอร์ลูกในตั้งค่าก่อน</button>}
          <button className="btn btn-glow !min-h-20 text-[1.375rem]" onClick={() => open({ kind: 'family' })}><HeartHandshake size={28} /> หลงกัน ยื่นการ์ดนี้</button>
          <button className="btn !min-h-16 text-[1.1875rem]" onClick={() => open({ kind: 'home' })}><BedDouble size={24} /> ทางกลับที่พัก</button>
          <Ext href="tel:112" className="btn btn-stop !min-h-16 text-[1.1875rem]"><Siren size={24} /> ฉุกเฉิน 112</Ext>
        </div>
        <p className="mt-5 text-[1.0625rem] text-mute">ที่พักคืนนี้ {stay.name}, {stay.address}</p>
      </div>
    </div>
  )
}
