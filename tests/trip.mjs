import assert from 'node:assert/strict'
import { createServer } from 'vite'
// the store attaches its save handlers when it loads, so the browser stand-ins come first
const tab = new EventTarget()
globalThis.window = Object.assign(tab,{setTimeout,clearTimeout,setInterval,clearInterval,matchMedia:()=>({matches:false,addEventListener(){}})})
globalThis.document = new EventTarget()
const saved = new Map()
Object.defineProperty(globalThis,'localStorage',{value:{getItem:k=>saved.get(k)??null,setItem:(k,v)=>saved.set(k,v)},configurable:true})
const vite = await createServer({configFile:false, optimizeDeps:{noDiscovery:true}, server:{middlewareMode:true, hmr:false, watch:null},appType:'custom'})
try {
  const load = name => vite.ssrLoadModule('/src/'+name+'.ts')
  const { DAYS, walkById } = await load('data/index')
  const {cues,rail,narration}=await load("lib/tour")
  for(const d of DAYS){
    for(const w of d.walks){
      assert.equal(cues[w.id].length,w.stops.length)
      w.stops.forEach((s,i)=>assert(narration(w.id+":"+i,s).includes(cues[w.id][i])))
    }
    for(const e of d.events.filter(e=>e.kind==="train")) assert(rail[e.id]?.length>15)
  }
  const { todayView, timedEvents } = await load('lib/engine')
  { // real paths: every leg starts and ends at its stops, and only the known snow fields and lifts lack one
    const { leg, legsOf } = await load('lib/path')
    const { SPOTS } = await load('data/spots')
    const { PATHS } = await load('data/paths')
    const { walkPlan: plan } = await load('lib/walkPlan')
    const { distance } = await load('lib/geo')
    const { existsSync } = await import('node:fs')
    for (const d of DAYS) for (const w of d.walks) for (const mode of ['easy','express','classic','explorer']) for (const l of legsOf(w, plan(w, mode).list)) {
      const [a, b] = [w.stops[l.from], w.stops[l.to]], z = l.pts.at(-1)
      assert(distance({lat:l.pts[0][0],lng:l.pts[0][1]}, a) < 2 && distance({lat:z[0],lng:z[1]}, b) < 2)
      if (l.kind === 'guess') assert(['riffelberg','allmendhubel'].includes(w.id) || l.m < 15, `${w.id} ${l.from}-${l.to}`)
      let sum = 0; for (let i = 1; i < l.pts.length; i++) sum += distance({lat:l.pts[i-1][0],lng:l.pts[i-1][1]},{lat:l.pts[i][0],lng:l.pts[i][1]})
      if (l.kind === 'path') assert(Math.abs(sum - l.m) < 175, `${w.id} ${l.from}-${l.to} ${sum} ${l.m}`)
    }
    for (const [k, s] of Object.entries(SPOTS)) { const [id, i] = k.split(':'); assert(walkById(id)?.walk.stops[+i], k); if (s.photo) assert(existsSync(`public/img/${s.photo}.webp`), s.photo) }
    for (const d of DAYS) for (const w of d.walks) w.stops.forEach((s, i) => { if (s.imp === 'must' && s.stay >= 12) assert(SPOTS[`${w.id}:${i}`], `${w.id}:${i} ${s.name}`) })
    assert(PATHS.colmar && leg(walkById('oeschinensee').walk, 0, 1).kind === 'lift')
    const { whereAt } = await load('lib/where')
    const at = whereAt(DAYS[1], Date.parse('2026-12-27T10:20:00Z'))
    assert(Math.abs(at.lat - 45.9832) < 0.001 && !at.ride)
  }
  const { zEpoch, zParts } = await load('lib/time')
  const { usableService } = await load('lib/service')
  const { walkPreviews } = await load('lib/links')
  const { walkPlan } = await load('lib/walkPlan')
  const { parseConn } = await load('lib/sbb')
  const day = DAYS[1]
  const time = hm => zEpoch(day.date, hm)
  const state = {done:{},board:{},planB:{}}
  assert.equal(todayView(day,time('10:26'),state).confirm.id,'d2-t3')
  assert.equal(todayView(day,time('11:50'),state).confirm,undefined)
  assert.equal(todayView(day,time('11:50'),{...state,board:{'d2-t3':'missed'}}).confirm,undefined)
  const conn = parseConn({from:{departure:'2026-12-27T12:00:00+0100'},to:{arrival:'2026-12-27T12:33:00+0100'}})
  assert(usableService(conn,time('11:50'),time('10:24')))
  assert(!usableService(conn,time('11:56'),time('10:24')))
  assert(!usableService({...conn,dep:time('10:54')},time('11:50'),time('10:24')))
  assert(!usableService({...conn,arr:null},time('11:50'),time('10:24')))
  const adj = {mode:'dep',from:'d2-t3',depAt:conn.dep,arrAt:conn.arr,at:time('11:50')}
  const events = timedEvents(day,{...state,adjust:{2:[adj]}})
  assert.equal(events.find(e=>e.id==='d2-t3').end,'12:33')
  assert.equal(events.find(e=>e.id==='d2-gornergrat').start,'12:33')
  assert(!events.some(e=>e.shift?.cut?.some(n=>/พัก|Riedweg/.test(n))))
  assert.equal(zParts(zEpoch('2026-12-31','00:05',true)).date,'2027-01-01')
  assert.equal(walkById('zermatt-transfer').walk.stops.length,2)
  assert.match(walkById('zermatt-village').walk.stops[0].name,/GGB/)
  const {ACTIVITIES} = await load('data/activities')
  const {gPlace} = await load('lib/links')
  assert(!gPlace({q:'Oeschinensee'}).includes('/dir/'))
  const {previews, fold, spare} = await load("lib/field")
  assert.equal(fold("Mürren"),"murren")
  assert.equal(spare(time("12:05"),time("11:50"),10),5)
  assert.equal(spare(time("11:05"),time("11:50"),10),0)
  const {guideSteps, localGuide, questions, stepKey, observe} = await load('lib/guideSteps')
  const keys=new Set()
  for(const d of DAYS)for(const e of timedEvents(d,state)){
    const steps=guideSteps(e,d)
    assert(steps.length>=2,e.id)
    assert(steps.every(t=>t && !t.includes('undefined')),e.id)
    const k=stepKey(e,false)
    assert(!keys.has(k))
    keys.add(k)
    if(e.depart)assert.notEqual(stepKey(e,true),k)
    for(const q of questions)assert(localGuide(q,d,e,steps,15)?.length,e.id+' '+q)
  }
  console.log('Guided',keys.size,'events')
  const ids = new Set()
  for (const d of DAYS) {
    for (const e of d.events) if(e.walkId) assert(d.walks.some(w=>w.id===e.walkId),e.id)
    for (const w of d.walks) {
      assert(!ids.has(w.id),w.id)
      ids.add(w.id)
      assert(observe[w.id], w.id)
      assert(ACTIVITIES[w.id].length>0)
      for(const a of ACTIVITIES[w.id]) { assert.equal(new URL(a.url).protocol,"https:"); assert(a.q && a.price && a.book && a.note && a.min>0,a.name) }
      w.stops.forEach((s,i)=>{if(!i || s.liftUrl)return;const prev=w.stops[i-1]; assert(Math.hypot(111000*(s.lat-prev.lat),77000*(s.lng-prev.lng))<=95*s.walk+50,w.id+" check distance to "+s.name)})
      for(const p of w.stops) assert(p.lat>45 && p.lat<49 && p.lng>5 && p.lng<11,w.id+' '+p.name)
      for (const mode of ['classic','easy','express','explorer']) {
        const {list,minutes} = walkPlan(w,mode)
        assert(Number.isFinite(minutes) && minutes>=0)
        const urls = previews(w,list)
        if(w.id==="oeschinensee"){assert(urls.every(u=>!(u.includes("46.49758")&&u.includes("46.50206"))));continue}
        let last
        for(const url of urls) {
          const q = new URL(url).searchParams
          assert.equal(q.get('travelmode'),'walking')
          assert(q.get('origin') && q.get('destination'))
          if(last) assert.equal(q.get('origin'),last)
          last = q.get('destination')
          assert((q.get('waypoints')?.split('|').length??0)<=3)
        }
      }
    }
  }
  const store = await load('lib/store')
  store.markBoard('d2-t3','missed')
  store.dismiss('miss:d2-t3')
  store.markBoard('d2-t3',null)
  store.markBoard('d2-t3','missed')
  assert(!store.getState().dismissed['miss:d2-t3'])
  store.addAdjust(2,adj)
  tab.dispatchEvent(new Event('pagehide'))
  assert.equal(JSON.parse(saved.get('alpen:v1')).adjust[2][0].arrAt,conn.arr)
  const backup = store.exportData()
  store.importData(backup)
  assert.throws(()=>store.importData('{"v":1,"stops":[],"settings":{}}'))
  const { startSim, stopSim } = await load('lib/clock')
  startSim(time('10:26'))
  store.markBoard('d2-t3','boarded')
  stopSim()
  assert.equal(store.getState().board['d2-t3'],'missed')
  const {loadForecast, fxFor} = await load('lib/weather')
  globalThis.fetch = async () => {throw Error('offline')}
  const board = await loadForecast(true)
  assert.equal(board.source,'bundled')
  assert(board.error)
  assert(Number.isFinite(fxFor(board,'Gornergrat',day.date).hi))
  console.log('PASS',DAYS.length,'days',ids.size,'walks')
} finally { await vite.close() }
