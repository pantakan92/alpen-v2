import { Fragment } from 'react'
import { ArrowLeftRight, BedDouble, CalendarPlus, Download, FileDown, Footprints, Plane, Shuffle, Video } from 'lucide-react'
import { FLIGHTS, STAYS } from '../data/places'
import { PLAN_B } from '../data/planb'
import { EXPLORE } from '../data/explore'
import { useNow } from '../lib/clock'
import { useDays } from '../lib/days'
import { tripStatus } from '../lib/engine'
import { buildIcs } from '../lib/ics'
import { saveFile } from '../lib/download'
import { downloadTour } from '../lib/pack'
import { altPath, highest } from '../lib/profile'
import { dayRate, VIEW_PLACE } from '../lib/weather'
import { useStore } from '../lib/store'
import { go } from '../lib/router'
import { open } from '../lib/bus'
import DayArt from '../components/DayArt'
import { DAY_MOOD } from '../components/Postcards'
import Relief from '../components/Relief'
import TopBar from '../components/TopBar'
import { ScoreDot, SwapHint, useBoard, WeatherStrip } from '../components/WeatherBits'
import { art, cx, Row, Sec, Stat } from '../components/ui'

/** Tiny altitude line for a day row. */
function Spark({ n }: { n: number }) {
  const d = useDays()[n - 1]
  const pts = altPath(d)
  const [t0, t1] = [pts[0].t, pts[pts.length - 1].t]
  const path = pts.map((p) => `${(((p.t - t0) / (t1 - t0)) * 100).toFixed(1)},${(38 - ((p.m - 190) / 2900) * 36).toFixed(1)}`).join(' ')
  return <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-8 w-full" aria-hidden="true"><polygon points={`0,40 ${path} 100,40`} fill="var(--ice)" /><polyline points={path} fill="none" stroke="var(--link)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>
}

export default function Trip() {
  const days = useDays()
  const now = useNow(60)
  const today = tripStatus(now).day?.n
  const swap = useStore((s) => s.swap23)
  const planB = useStore((s) => s.planB)
  const { board } = useBoard()
  const top = Math.max(...days.map((d) => highest(altPath(d)).m))
  return (
    <>
      <TopBar title="ทริปของเรา" sub="26 ธ.ค. 2026 – 1 ม.ค. 2027" />
      <div className="mx-auto max-w-2xl px-4">
        <section className="grid grid-cols-[minmax(0,184px)_minmax(0,1fr)] gap-4">
          <button className="block border-0 bg-transparent p-0" aria-label="เปิดแผนที่" onClick={() => go('map')}><Relief className="rounded-card" names={['ZRH', 'Bern', 'Interlaken', 'Luzern', 'Colmar', 'Zermatt']} /></button>
          <div className="flex flex-col justify-between py-1">
            <h2 className="t-title">จากหมู่บ้านไม้ใน Alsace ถึงยอดเขา 3,089 เมตร</h2>
            <dl className="grid gap-3"><Stat k="เมืองที่นอน" v="Bern, Interlaken" /><Stat k="จุดสูงสุด" v={`${top.toLocaleString()} ม.`} /><Stat k="รถและกระเช้า" v={`${days.reduce((a, d) => a + d.events.filter((e) => e.depart).length, 0)} เที่ยว`} /></dl>
          </div>
        </section>

        <div className="mt-5 space-y-3">
          <SwapHint />
          {swap && <Row icon={ArrowLeftRight} title="สลับวันแล้ว" sub="27 Colmar · 28 Oeschinensee · 29 Zermatt แล้วย้ายไป Interlaken" onClick={() => go('day/4')} />}
        </div>

        <Sec title="ทีละวัน">
          <ol>
            {days.map((d) => {
              const score = dayRate(board, d)
              const stay = STAYS.find((s) => s.id === d.stayId)!
              const last = d.n === 7 || days[d.n].stayId !== d.stayId
              return (
                <Fragment key={d.n}>
                  <li>
                    <button className={cx('card mb-3 grid w-full grid-cols-[6.5rem_1fr] overflow-hidden border-0 text-left', today === d.n && 'ring-[3px] ring-glow')} onClick={() => go(`day/${d.n}`)}>
                      <span className="relative block overflow-hidden" style={art(`day-${d.n}`)}><DayArt cid={d.cid ?? d.n} mood={DAY_MOOD[d.cid ?? d.n]} sun={[230, 70]} id={`t${d.n}`} className="absolute inset-0 h-full w-full" /></span>
                      <span className="block min-w-0 p-3.5">
                        <span className="flex items-start gap-2"><span className="min-w-0 flex-1"><span className="t-note block text-mute">{d.dowShort} {d.dateTh}{today === d.n ? ' · วันนี้' : ''}</span><span className="t-item block">{d.title}</span></span>{score != null && <ScoreDot n={score.n} th={score.th} mist={!!score.mist} />}</span>
                        {score != null && <span className={cx('t-tiny block text-right', score.mist ? 'font-semibold text-warn' : 'text-mute')}>{score.town ? '' : 'วิว '}{VIEW_PLACE[d.cid ?? d.n]} {score.n}{score.mist ? ` · ${score.th}` : ''}</span>}
                        <Spark n={d.n} />
                        <span className="num t-tiny mt-1 block text-mute">{/\d/.test(d.leave) ? `ออก ${d.leave} · ` : ''}กลับ {d.returnBy} · เดิน {d.walkKm}</span>
                        {planB[d.n] && <span className="chip mt-1.5 bg-warn-bg text-warn">ใช้แผน {PLAN_B.find((p) => p.id === planB[d.n])?.title}</span>}
                      </span>
                    </button>
                  </li>
                  {last && d.n < 7 && <li className="t-note mb-4 flex items-center gap-2 px-1 text-mute"><BedDouble size={17} className="shrink-0" /> {stay.nights.split('·')[1]?.trim()} ที่ {stay.name}, {stay.city}</li>}
                </Fragment>
              )
            })}
          </ol>
        </Sec>

        <Sec title="ฟ้าทั้งสัปดาห์"><WeatherStrip /><button className="btn mt-3 w-full" onClick={() => open({ kind: 'webcams', ids: [] })}><Video size={18} /> กล้องสดบนเขา</button></Sec>

        <Sec title="เที่ยวบิน"><div className="card rows">{[...FLIGHTS.out.legs, ...FLIGHTS.back.legs].map((l) => <Row key={l.no} icon={Plane} title={<span className="num">{l.from} {l.dep} ไป {l.to} {l.arr}</span>} sub={`${l.no} · ${l.date}`} />)}</div></Sec>

        <Sec title="แผนสำรอง" note="ใช้เมื่อฟ้าปิด ลมแรง หรือเหนื่อย"><div className="card rows">{PLAN_B.map((p) => <Row key={p.id} icon={Shuffle} title={p.title} sub={`${p.when} · ${p.days}`} onClick={() => go(`planb/${p.id}`)} />)}</div></Sec>

        <Sec title="ที่เที่ยวเก็บไว้" note="ไม่อยู่ในแผนแล้ว แต่ไกด์ แผนที่ และมุมถ่ายรูปยังใช้ได้ครบ"><div className="card rows">{EXPLORE.map((x) => <Row key={x.walk.id} icon={Footprints} title={x.walk.title} sub={x.why} onClick={() => go(`walk/${x.walk.id}`)} />)}</div></Sec>

        <Sec title="เก็บแผนไว้นอกแอป">
          <div className="card rows">
            <Row icon={CalendarPlus} title="ใส่ปฏิทินมือถือ" sub="เตือนก่อนรถออก 30 และ 10 นาที แม้ปิดแอป" end={<Download size={18} className="text-mute" />} onClick={() => void saveFile('alpen-trip.ics', buildIcs(days), 'text/calendar')} />
            <Row icon={FileDown} title="คู่มือฉบับพกพา" sub="ไฟล์เดียว เปิดได้ทุกเครื่อง พิมพ์ได้" end={<Download size={18} className="text-mute" />} onClick={() => void downloadTour()} />
          </div>
        </Sec>
      </div>
    </>
  )
}
