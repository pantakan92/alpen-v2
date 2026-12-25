import { useState } from 'react'
import { MODELS, type ModelId } from '../lib/weather'
import { Fold } from './ui'

/** The file Open-Meteo keeps beside each model with the time of its last run. */
const META: Record<ModelId, string> = { ch: 'meteoswiss_icon_ch2', de: 'dwd_icon_eu', eu: 'ecmwf_ifs025', us: 'ncep_gfs013' }
const at = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })

/** When each service last started its computers, which is older than the moment we fetched the numbers. Asked for when opened. */
export function Runs() {
  const [runs, setRuns] = useState<Partial<Record<ModelId, number | null>>>()
  const load = () => {
    if (runs) return
    setRuns({})
    for (const m of MODELS) {
      fetch(`https://api.open-meteo.com/data/${META[m.id]}/static/meta.json`, { signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        .then((j) => setRuns((x) => ({ ...x, [m.id]: Number.isFinite(j?.last_run_initialisation_time) ? j.last_run_initialisation_time * 1000 : null })))
    }
  }
  return (
    <div className="border-t border-line" onClickCapture={load}><Fold title="แต่ละเจ้าคำนวณรอบล่าสุดเมื่อไหร่" sub="คนละเวลากับตอนที่แอปโหลด">
      <div className="t-note space-y-2">
        <dl className="rows">{MODELS.map((m) => { const t = runs?.[m.id]; return <div key={m.id} className="flex items-baseline gap-3 py-1.5"><dt className="min-w-0 flex-1"><b>{m.name}</b> <span className="text-mute">{m.org}</span></dt><dd className="num">{t ? at.format(t) : t === null ? 'ถามไม่ได้ตอนนี้' : 'กำลังถาม'}</dd></div> })}</dl>
        <p>เวลาไทย ถ้ารอบใหม่กว่าเวลาที่แอปโหลด กดโหลดใหม่แล้วตัวเลขอาจเปลี่ยน แต่ละเจ้าใช้เวลาคำนวณหลายชั่วโมงกว่าจะส่งออกมา</p>
      </div>
    </Fold></div>
  )
}
