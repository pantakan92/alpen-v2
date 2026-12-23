import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { BellRing, CalendarDays, HeartHandshake, LayoutGrid, Loader2, Map as MapIcon, Mountain, Sparkles, WifiOff, X, type LucideIcon } from 'lucide-react'
import { useRoute, go } from './lib/router'
import { useApplyTheme } from './lib/theme'
import { answerAsk, open, useAsk, useOverlay, useToast } from './lib/bus'
import { stopSim, useNow } from './lib/clock'
import { todayView, tripStatus, urgency } from './lib/engine'
import { exportData, getState, setSetting, useStore } from './lib/store'
import { chime, notify } from './lib/notify'
import { session } from './lib/safe'
import { saveFile } from './lib/download'
import { fmtClock, thDate, zParts } from './lib/time'
import Overlays from './components/Overlays'
import ArrivalAgent from './components/ArrivalAgent'
import { GuideBar } from './components/TownGuide'
import { cx, img } from './components/ui'
import Today from './screens/Today'
import Trip from './screens/Trip'
import DayDetail from './screens/DayDetail'
import Guide, { EventsView, FoodView, FunView, LanguageView, LightView, PlanBPage, SafetyView } from './screens/Guide'
import { AirportView, AppsView, ChecklistsView, PassView, StationsView, WalletView } from './screens/Prep'
import { ExpensesView, JournalView, LuggageView, MoneyView } from './screens/Records'
import SettingsView from './screens/Settings'
import Mom from './screens/Mom'

const MapScreen = lazy(() => import('./screens/MapScreen'))
const WalkView = lazy(() => import('./screens/WalkView'))
const SyncView = lazy(() => import('./screens/Sync'))
const PinsView = lazy(() => import('./screens/Pins'))
const ReadyView = lazy(() => import('./screens/Ready'))
const PeaksView = lazy(() => import('./screens/Peaks'))
const LiveView = lazy(() => import('./screens/Live'))
const HowToView = lazy(() => import('./screens/HowTo'))
const FinderView = lazy(() => import('./screens/Finder'))
const TownsView = lazy(() => import('./screens/Towns'))

const TABS: { id: string; th: string; icon: LucideIcon; match: string[] }[] = [
  { id: 'today', th: 'วันนี้', icon: Mountain, match: ['today'] },
  { id: 'trip', th: 'ทริป', icon: CalendarDays, match: ['trip', 'journey', 'day', 'walk', 'planb'] },
  { id: 'map', th: 'แผนที่', icon: MapIcon, match: ['map'] },
  { id: 'guide', th: 'เครื่องมือ', icon: LayoutGrid, match: ['guide', 'kit', 'settings'] },
]
const TOOLS: Record<string, () => ReactNode> = {
  wallet: () => <WalletView />, pass: () => <PassView />, money: () => <MoneyView />, expenses: () => <ExpensesView />, bags: () => <LuggageView />, luggage: () => <LuggageView />,
  journal: () => <JournalView />, checklists: () => <ChecklistsView />, stations: () => <StationsView />, leader: () => <StationsView />, airport: () => <AirportView />, apps: () => <AppsView />,
  language: () => <LanguageView />, food: () => <FoodView />, events: () => <EventsView />, safety: () => <SafetyView />, light: () => <LightView />, fun: () => <FunView />, settings: () => <SettingsView />,
}

function Screen({ r: [a, b, c, d, e] }: { r: string[] }) {
  switch (a) {
    case 'trip': case 'journey': return <Trip />
    case 'day': return <DayDetail key={b} n={Number(b) || 1} tab={c} />
    case 'walk': return <WalkView key={`${b}/${c}/${d}`} id={b ?? ''} tab={c} stop={d} />
    case 'planb': return <PlanBPage key={b} id={b ?? ''} />
    case 'map': return <MapScreen />
    case 'settings': return <SettingsView />
    case 'sync': return <SyncView key={b} code={b} />
    // links saved from the first version of the app still open the right page
    case 'guide': case 'kit': if (b === 'ready') return <ReadyView />
      if (b === 'pins') return <PinsView key={c} n={c} />
      if (b === 'live') return <LiveView key={`${c}${d}${e}`} from={c} to={d} date={e} />
      if (b === 'howto') return <HowToView />
      if (b === 'towns') return <TownsView />
      if (b === 'finder') return <FinderView />
      if (b === 'peaks') return <PeaksView key={c} id={c} />
      return TOOLS[b ?? '']?.() ?? <Guide />
    default: return <Today />
  }
}

export default function App() {
  useApplyTheme()
  const r = useRoute()
  const onboarded = useStore((s) => s.settings.onboarded)
  const mom = useStore((s) => s.settings.mom)
  const online = useOnline()
  // a shared plan opens even on a phone that has never used the app, and on the mother's simple screen
  if (r[0] === 'sync' && r[1] && (!onboarded || mom)) return <><main className="pb-10"><Suspense fallback={null}><SyncView code={r[1]} /></Suspense></main><Toast /><Confirm /></>
  if (!onboarded) return <><Welcome /><Toast /></>
  if (mom) return <><SimBar /><Mom /><Overlays /><Toast /><Confirm /></>
  const active = TABS.find((t) => t.match.includes(r[0]))?.id ?? 'today'
  return (
    <div className="min-h-dvh lg:pl-24">
      <SimBar />
      {!online && <p className="t-tiny flex items-center justify-center gap-1.5 bg-surface-2 px-3 py-1.5 font-semibold pad-top"><WifiOff size={14} /> ไม่มีเน็ต ใช้ข้อมูลที่บันทึกไว้</p>}
      <main className="pb-[calc(var(--bar)+env(safe-area-inset-bottom)+2rem)] lg:pb-10">
        <Guard key={r.join('/')}>
          <Suspense fallback={<div className="grid h-[60vh] place-items-center text-mute"><Loader2 className="animate-spin" aria-label="กำลังเปิด" /></div>}><div className="screen rise"><Screen r={r} /></div></Suspense>
        </Guard>
      </main>
      <TabBar active={active} />
      <Reminder />
      <Overlays />
      <ArrivalAgent />
      <GuideBar />
      <Toast />
      <Confirm />
    </div>
  )
}

function TabBar({ active }: { active: string }) {
  const tab = (t: (typeof TABS)[number]) => {
    const on = t.id === active
    return (
      <button key={t.id} onClick={() => go(t.id)} aria-current={on ? 'page' : undefined} className={cx('flex h-full min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-0 bg-transparent lg:h-20 lg:flex-none', on ? 'text-link' : 'text-mute')}>
        <span className={cx('grid h-8 w-full max-w-14 place-items-center rounded-full', on && 'tab-pill bg-ice')}><t.icon size={22} strokeWidth={on ? 2.3 : 1.9} /></span>
        <span className="text-[13px] font-semibold leading-tight">{t.th}</span>
      </button>
    )
  }
  return (
    <nav aria-label="เมนูหลัก" className="tabbar fixed inset-x-3 bottom-[calc(max(env(safe-area-inset-bottom),0.5rem))] z-40 mx-auto max-w-lg rounded-[1.75rem] bg-surface/88 shadow-[0_8px_30px_rgb(4_24_26/0.18)] ring-1 ring-line/70 backdrop-blur-xl lg:inset-x-auto lg:inset-y-0 lg:left-0 lg:mx-0 lg:w-24 lg:rounded-none lg:shadow-none">
      <div className="mx-auto flex h-[4.25rem] items-stretch px-1.5 lg:h-full lg:flex-col lg:justify-center lg:gap-2">
        {TABS.slice(0, 2).map(tab)}
        <button className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 border-0 bg-transparent lg:h-20 lg:flex-none" onClick={() => open({ kind: 'ask' })}>
          <span className="grid h-8 w-full max-w-14 place-items-center rounded-full bg-brand text-white"><Sparkles size={19} /></span><span className="text-[13px] font-semibold leading-tight">ถาม</span>
        </button>
        {TABS.slice(2).map(tab)}
      </div>
    </nav>
  )
}

function SimBar() {
  const on = useStore((s) => s.sim.on)
  const now = useNow(1)
  if (!on) return null
  return (
    <div className="flex items-center gap-2 bg-[#2a2f7f] px-4 py-1.5 text-white pad-top">
      <button className="t-note min-w-0 flex-1 border-0 bg-transparent p-0 text-left" onClick={() => open({ kind: 'sim' })}><b>จำลอง</b> <span className="num">{thDate(zParts(now).date)} {fmtClock(now)}</span> · แตะเพื่อเลื่อนเวลา</button>
      <button className="t-note min-h-9 rounded-full border-0 bg-white/20 px-3 font-semibold text-white" onClick={() => stopSim()}>เลิก</button>
    </div>
  )
}

function Toast() {
  const t = useToast()
  return <div className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bar)+env(safe-area-inset-bottom)+0.75rem)] z-[95] flex justify-center px-6" role="status" aria-live="polite">{t && <p key={t.id} className="rise t-body rounded-2xl bg-[#0b2225] px-4 py-2.5 text-center font-semibold text-white shadow-lg dark:bg-[#e9f3f3] dark:text-[#0b2225]">{t.text}</p>}</div>
}

function useOnline() {
  const [on, setOn] = useState(navigator.onLine !== false)
  useEffect(() => {
    const f = () => setOn(navigator.onLine !== false)
    window.addEventListener('online', f)
    window.addEventListener('offline', f)
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f) }
  }, [])
  return on
}

/** Time to move: shown on every screen, with a chime and a system notification when the group turned those on. */
const fired = new Set<string>((() => { try { const v = JSON.parse(session.get('alpen:fired') || '[]'); return Array.isArray(v) ? v : [] } catch { return [] } })())
function Reminder() {
  const now = useNow(15)
  const [a, setA] = useState<{ key: string; title: string; body: string; until: number } | null>(null)
  const covered = !!useOverlay()
  const sim = useStore((s) => s.sim.on)
  // a reminder belongs to the clock it was made with: starting or ending the rehearsal clears it
  useEffect(() => setA(null), [sim])
  useEffect(() => {
    const s = getState()
    const st = tripStatus(now)
    if (!st.day) return
    const v = todayView(st.day, now, s)
    let next: { key: string; title: string; body: string } | null = null
    if (v.confirm) next = { key: `${v.confirm.id}:confirm`, title: `รถ ${v.confirm.start} ออกแล้ว ขึ้นทันไหม`, body: v.confirm.title }
    else if (v.target) {
      const min = (v.target.leaveAt - now) / 60000
      const u = urgency(min)
      if (u === 'yellow' || u === 'orange') next = { key: `${v.target.ev.id}:${u}`, title: u === 'orange' ? `อีก ${Math.max(1, Math.round(min))} นาทีต้องออก` : `อีกราว ${Math.round(min / 5) * 5} นาทีต้องออก`, body: `${v.target.ev.start} ${v.target.ev.title}` }
    }
    if (!next || fired.has(`${s.sim.on}:${next.key}`)) return
    fired.add(`${s.sim.on}:${next.key}`)
    if (!s.sim.on) session.set('alpen:fired', JSON.stringify([...fired]))
    setA({ ...next, until: now + 90_000 })
    if (s.settings.notify && !s.sim.on) {
      chime()
      try { navigator.vibrate?.([180, 80, 180]) } catch { /* not allowed */ }
      void notify(next.title, next.body, next.key)
    }
  }, [now])
  const route = useRoute()[0]
  if (!a || now > a.until || now < a.until - 100_000 || covered || route === 'today') return null
  return (
    <div className={cx('fixed inset-x-0 z-50 px-3 pt-2 pad-top', sim ? 'top-12' : 'top-0')} role="alert">
      <div className="rise mx-auto flex max-w-xl items-center gap-3 rounded-2xl bg-glow p-3 pl-4 text-[#2a0a02] shadow-lg">
        <BellRing size={21} className="shrink-0" />
        <button className="min-w-0 flex-1 border-0 bg-transparent p-0 text-left" onClick={() => { setA(null); go('today') }}><b className="t-item block">{a.title}</b><span className="t-note block truncate">{a.body}</span></button>
        <button className="icon-btn" aria-label="ปิด" onClick={() => setA(null)}><X size={19} /></button>
      </div>
    </div>
  )
}

function Welcome() {
  const start = (mom: boolean) => { if (mom) { setSetting('mom', true); setSetting('large', true) } setSetting('onboarded', true) }
  return (
    <div className="relative min-h-dvh overflow-hidden bg-[#04181a] text-white">
      <img src={img('zermatt-village')} alt="" className="absolute inset-0 h-[68dvh] w-full object-cover object-[62%_40%]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#04181a]/50 via-40% to-[#04181a] to-68%" />
      <div className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-end px-6 pb-10 pad-bottom">
        <h1 className="clock text-[4.5rem]">ALPEN</h1>
        <p className="mt-3 text-[1.25rem] font-semibold leading-snug">บอกว่าตอนนี้ต้องทำอะไร รถออกชานชาลาไหน และถ้าพลาดต้องทำอย่างไร</p>
        <p className="t-body mt-2 text-white/80">26 ธ.ค. – 1 ม.ค. · ใช้ได้แม้ไม่มีเน็ต</p>
        <button className="btn btn-glow mt-7 !min-h-14 w-full text-[1.0625rem]" onClick={() => start(false)}>เริ่มใช้</button>
        <button className="btn mt-2.5 !min-h-14 w-full !bg-white/15 text-[1.0625rem] !text-white" onClick={() => start(true)}><HeartHandshake size={20} /> เครื่องนี้ของคุณแม่</button>
      </div>
    </div>
  )
}

function Confirm() {
  const a = useAsk()
  useEffect(() => {
    if (!a) return
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); answerAsk(false) } }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [a])
  if (!a) return null
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center p-6" role="alertdialog" aria-modal="true" aria-label={a.text}>
      <button className="fade-in absolute inset-0 border-0 bg-[#04100f]/60" aria-label="ยกเลิก" tabIndex={-1} onClick={() => answerAsk(false)} />
      <div className="rise relative w-full max-w-sm rounded-card bg-bg p-6"><p className="t-head">{a.text}</p><div className="mt-5 grid grid-cols-2 gap-2"><button autoFocus className="btn" onClick={() => answerAsk(false)}>ยกเลิก</button><button className="btn btn-stop" onClick={() => answerAsk(true)}>{a.ok}</button></div></div>
    </div>
  )
}

/** One broken screen must never take the whole app away during the trip. */
class Guard extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false }
  static getDerivedStateFromError() { return { bad: true } }
  componentDidCatch(e: unknown) { console.error('ALPEN screen failed', e) }
  render() {
    if (!this.state.bad) return this.props.children
    return (
      <div className="mx-auto max-w-md px-6 pt-24 text-center"><h1 className="t-title">หน้านี้เปิดไม่ได้</h1><p className="t-body mt-2 text-mute">ข้อมูลของคุณยังอยู่ หน้าอื่นใช้ได้ตามปกติ</p><div className="mt-6 grid gap-2"><button className="btn btn-main" onClick={() => { this.setState({ bad: false }); go('today') }}>ไปหน้าวันนี้</button><button className="btn" onClick={() => location.reload()}>เปิดแอปใหม่</button><button className="btn btn-text" onClick={() => void saveFile('alpen-backup.json', exportData(), 'application/json')}>สำรองข้อมูลไว้ก่อน</button></div></div>
    )
  }
}
