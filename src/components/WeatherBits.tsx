import { useEffect } from 'react'
import { ArrowDown, ArrowLeftRight, ArrowUp, Cloud, CloudFog, CloudLightning, CloudRain, CloudSun, Snowflake, Sun, Video } from 'lucide-react'
import type { Day } from '../data'
import { FX_PLACES } from '../data/forecast'
import { daysFor } from '../lib/days'
import { basisNow, fxFor, isDaylight, isLoading, isOld, temps, tempTh, layerWord, loadForecast, MOVE, rate, SCORE_TH, scoreTone, swapAdvice, trend, useForecast, VIEW_PLACE, wmo, type Board, type Sky, type Trend } from '../lib/weather'
import { MIST_TH } from '../lib/fog'
import { FINE_DAYS, isTrend, trendTh } from '../lib/skyplan'
import { climbLine, climbOf } from '../lib/heights'
import { stayFor } from '../lib/stay'
import { useStore } from '../lib/store'
import { nowMs } from '../lib/clock'
import { zParts } from '../lib/time'
import { open } from '../lib/bus'
import { cx } from './ui'

const ICON: Record<Sky, typeof Sun> = { sun: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, rain: CloudRain, snow: Snowflake, storm: CloudLightning }
export function SkyIcon({ code, size = 20, className }: { code: number; size?: number; className?: string }) {
  const w = wmo(code)
  const I = ICON[w.icon]
  return <I size={size} aria-label={w.th} className={cx('shrink-0', className)} />
}

/** Shared forecast: asks for a new one when a screen that shows it opens, at most once an hour. */
export function useBoard() {
  const f = useForecast()
  const saver = useStore((s) => s.settings.saver)
  useStore((s) => s.settings.skyBy)
  useEffect(() => { void loadForecast() }, [saver])
  return f
}

const fmtAt = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
/** Always says who made the forecast and when it was fetched. */
export const fxStamp = (b: Board, short?: boolean) => `${short ? '' : 'จาก Open-Meteo · '}${b.source === 'bundled' ? 'มากับแอป' : b.source === 'live' && Date.now() - b.at < 3600_000 ? 'โหลดสด' : 'โหลดไว้'} ${fmtAt.format(b.at)} (ไทย)${isLoading() ? ' · กำลังโหลดชุดใหม่' : isOld(b) ? ' · ชุดเก่า' : ''}`

export const TONE_BG = { go: 'bg-ok-bg text-ok', wait: 'bg-warn-bg text-warn', stop: 'bg-stop-bg text-stop dark:text-ink' } as const
/** colours for numbers that are too old to act on */
export const OLD_BG = 'border-[1.5px] border-dashed border-mute/70 bg-surface-2 text-mute'
export function ScoreDot({ n, th, mist }: { n: number; th?: string; mist?: boolean }) {
  // fog does not move the number, but a green dot over a grey town would mislead
  const t = mist && scoreTone(n) === 'go' ? 'wait' : scoreTone(n)
  const { board, loading } = useForecast()
  if (isOld(board)) return <span className={cx('num inline-grid h-9 w-9 shrink-0 place-items-center rounded-full text-[0.875rem] font-bold', OLD_BG, loading && 'motion-safe:animate-pulse')} title={`ชุดเก่า ${th ?? SCORE_TH[t]}`}>{n}</span>
  return <span className={cx('num inline-grid h-9 w-9 shrink-0 place-items-center rounded-full text-[0.875rem] font-bold', TONE_BG[t])} title={th ?? SCORE_TH[t]}>{n}</span>
}

/** Up or down since the forecast before. Nothing for small moves. */
export function Move({ t, size = 13, num }: { t: Trend | null; size?: number; num?: boolean }) {
  if (!t || Math.abs(t.by) < MOVE) return null
  const I = t.by > 0 ? ArrowUp : ArrowDown
  return <span className={cx('num t-tiny inline-flex items-center font-semibold', t.by > 0 ? 'text-ok' : 'text-stop dark:text-[#ff9aa8]')}><I size={size} strokeWidth={2.75} aria-label={t.by > 0 ? 'ดีขึ้น' : 'แย่ลง'} />{num && Math.abs(t.by)}</span>
}

/** The hours the score of a place is made of, as chosen on the forecast sheet. */
export const slot = (place: string, date: string) => { const st = basisNow() === 'stay' ? stayFor(place, date) : null; return st ? `${st.from}–${st.to}` : '08:00–16:00' }

/** First date whose numbers are only a trend, or null when the whole trip is near enough. */
export const trendFrom = (dates: string[]) => { const today = zParts(nowMs()).date; return dates.find((d) => isTrend(d, today)) ?? null }
export const FAR_NOTE = `ไกลเกิน ${FINE_DAYS} วัน เป็นแค่แนวโน้ม`

/** Seven days at a glance; opens the full board. */
export function WeatherStrip() {
  const { board } = useBoard()
  const swap = useStore((s) => s.swap23)
  const far = trendFrom(daysFor(swap).map((d) => d.date))
  return (
    <button className="card block w-full border-0 p-4 text-left" onClick={() => open({ kind: 'fx' })}>
      <span className="flex items-baseline justify-between gap-2"><span className="t-item">ฟ้า 7 วันตามแผน</span><span className="t-note font-semibold text-link">ดูว่าที่ไหนฟ้าดี</span></span>
      <span className="mt-3 grid grid-cols-7 gap-1 text-center">
        {daysFor(swap).map((d) => {
          const fx = fxFor(board, VIEW_PLACE[d.cid ?? d.n], d.date)
          const s = fx && rate(VIEW_PLACE[d.cid ?? d.n], fx)
          return (
            <span key={d.n} className="flex flex-col items-center gap-1.5">
              <span className="num t-tiny text-mute">{d.date.slice(8).replace(/^0/, '')}</span>
              {fx && <SkyIcon code={fx.code} />}
              {s && <ScoreDot n={s.n} th={`${VIEW_PLACE[d.cid ?? d.n]} ${s.th}`} mist={!!s.mist} />}
              <Move t={trend(board, VIEW_PLACE[d.cid ?? d.n], d.date)} num />
            </span>
          )
        })}
      </span>
      <span className="t-tiny mt-3 block text-mute">คะแนนของ {daysFor(swap).map((d) => `${Number(d.date.slice(8))} ${VIEW_PLACE[d.cid ?? d.n]}`).join(' · ')} · ยอดเขาดูฟ้าเปิด เมืองดูฝน หมอกเตือนแยก{far && ` · ตั้งแต่วันที่ ${Number(far.slice(8))} เป็นแค่แนวโน้ม`} · {fxStamp(board)}</span>
    </button>
  )
}

/** Suggest trading the Zermatt and Colmar days when the mountain looks clearly better on the other date. */
export function SwapHint({ quiet }: { quiet?: boolean }) {
  const { board } = useBoard()
  const swap = useStore((s) => s.swap23)
  const a = swapAdvice(board, swap)
  if (!a || (!a.better && quiet)) return null
  // an old forecast is no basis for changing tickets
  if (!a.better || isOld(board)) return null
  const other = swap ? '27' : '28'
  return (
    <button className="block w-full rounded-card border-0 bg-[#0b3a3d] p-4 text-left text-white dark:bg-[#0f464b]" onClick={() => open({ kind: 'swap' })}>
      <span className="flex items-center gap-2 text-[1.0625rem] font-semibold"><ArrowLeftRight size={20} className="shrink-0 text-[#ff9c84]" /> สลับ Zermatt ไปวันที่ {other} {a.safer ? 'ปลอดภัยกว่า' : a.split ? 'อาจดีกว่า' : 'ดีกว่า'}</span>
      <span className="t-body mt-1 block text-white/85">Gornergrat {swap ? a.d28 : a.d27} → {swap ? a.d27 : a.d28} · Colmar {swap ? a.c27 : a.c28} → {swap ? a.c28 : a.c27}{a.safer ? ' · วันเดิมโมเดลยังขัดกัน' : a.split ? ' · แต่โมเดลยังขัดกัน' : ''}{a.risk && ` · ${a.risk}`} · แตะเพื่อดูผลต่อตั๋วและแผน</span>
    </button>
  )
}

/** Compact weather line for one day with the camera to check. */
export function DayWeather({ day }: { day: Day }) {
  const { board } = useBoard()
  const place = VIEW_PLACE[day.cid ?? day.n]
  const places = [place, ...day.weather.map((w) => w.place)].filter((p, i, a) => FX_PLACES[p] && a.indexOf(p) === i)
  const main = fxFor(board, place, day.date)
  if (!main) return null
  const score = rate(place, main)
  const sky = layerWord(board, place, day.date)
  const tr = trend(board, place, day.date)
  const climb = climbOf(board, place, day.date, zParts(nowMs()).date)
  return (
    <div className="card p-4">
      <div className="flex items-center gap-3">
        <ScoreDot n={score.n} th={score.th} mist={!!score.mist} />
        <div className="min-w-0 flex-1"><p className="t-item">{score.mist ? `${place} · ${score.th}` : `${score.th}ที่ ${place}`}</p><p className="t-note text-mute">{wmo(main.code).th} · แดด {main.sun} ชม. · ลม {main.wind} กม./ชม.{main.snow ? ` · หิมะ ${main.snow} ซม.` : ''}{temps(main).feel != null && ` · รู้สึกเหมือน ${temps(main).feel}°`}{isDaylight(board) && ` · ${slot(place, day.date)} น.`}</p></div>
      </div>
      {sky && <p className="t-note mt-2"><b>{sky.th}</b> <span className="text-mute">{climb?.wet ? 'ตกเกือบทั้งช่วง มองได้ไม่ไกลไม่ว่าสูงแค่ไหน' : climb ? climbLine(climb) : sky.more}</span></p>}
      {tr && <p className="t-note mt-1 text-mute">{trendTh(tr)}</p>}
      <dl className="rows mt-3">
        {places.map((p) => {
          const f = fxFor(board, p, day.date)
          return f && <div key={p} className="flex items-center gap-3 py-2"><dt className="t-note min-w-0 flex-1">{p}{f.mist && <span className="t-tiny block font-semibold text-warn">{MIST_TH[f.mist]}</span>}</dt><SkyIcon code={f.code} size={18} className="text-link" /><dd className="num t-body w-24 text-right font-semibold">{tempTh(f)}</dd></div>
        })}
      </dl>
      <div className="mt-2 flex flex-wrap gap-2">
        {day.webcams.length > 0 && <button className="btn btn-sm" onClick={() => open({ kind: 'webcams', ids: day.webcams })}><Video size={16} /> กล้องสด</button>}
        <button className="btn btn-sm" onClick={() => open({ kind: 'fx', date: day.date })}>วันนี้ที่ไหนฟ้าดี</button>
      </div>
      <p className="t-tiny mt-2 text-mute">{fxStamp(board)}</p>
    </div>
  )
}
