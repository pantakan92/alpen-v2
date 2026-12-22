// Logic added in v2: day swap, saved timetable fallback, forecast scores, settling up, search, offline answers, calendar.
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const mem = new Map()
globalThis.window = Object.assign(globalThis.window ?? {}, { setTimeout, clearTimeout, setInterval, clearInterval, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) })
globalThis.localStorage = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) }
globalThis.document = { addEventListener() {}, visibilityState: 'visible' }
const vite = await createServer({ configFile: false, logLevel: 'error', optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' })
const load = (n) => vite.ssrLoadModule(`/src/${n}.ts`)
let n = 0
const t = (name, f) => { f(); n++; void name }
try {
  const { daysFor, rideFor, servicesFor, nightList } = await load('lib/days')
  const { zEpoch, fmtClock } = await load('lib/time')
  const E = await load('lib/engine')
  const S = await load('lib/store')
  const { RIDES, RIDES_SWAPPED } = await load('data/timetable')

  t('swap trades only days 2 and 3 and keeps ids unique', () => {
    const [a, b] = [daysFor(false), daysFor(true)]
    assert.deepEqual(b.map((d) => d.cid), [1, 3, 2, 4, 5, 6, 7])
    assert.deepEqual(a.map((d) => d.date), b.map((d) => d.date))
    const ids = b.flatMap((d) => d.events.map((e) => e.id))
    assert.equal(new Set(ids).size, ids.length)
  })
  t('events run forward in time and rides match the plan, in both orders', () => {
    for (const swap of [false, true]) for (const d of daysFor(swap)) {
      const ev = E.baseEvents(d)
      ev.forEach((e, i) => { assert(e.e >= e.s, e.id); if (i) assert(e.s >= ev[i - 1].s, `${e.id} before ${ev[i - 1].id}`) })
      for (const e of ev) {
        const r = rideFor(e.id, swap)
        if (!r) continue
        const flat = r.flatMap((l) => l.stops)
        assert.equal(flat[0][1], e.start, `${e.id} departs`)
        const last = flat.at(-1)[1]
        assert(Math.abs(zEpoch(d.date, last) - e.e) <= 25 * 60000, `${e.id} arrives ${last} vs ${e.end}`)
        flat.forEach((s, i) => i && assert(s[1] >= flat[i - 1][1], `${e.id} ${s[0]}`))
        const sv = servicesFor(e.id, swap)
        assert(sv.some((x) => x[0] === e.start), `${e.id} in services`)
        assert(sv.some((x) => x[0] > e.start), `${e.id} has a later service`)
      }
    }
    assert(Object.keys(RIDES).length > 20 && Object.keys(RIDES_SWAPPED).length === 2)
  })
  t('every morning has a checklist for the night before', () => { for (const s of [false, true]) for (const d of ['2026-12-25', '2026-12-26', '2026-12-27', '2026-12-31']) assert(nightList(d, s).length >= 3) })
  t('late group is moved to a real later service', () => {
    const day = daysFor(false)[1]
    const evs = E.timedEvents(day, { planB: {}, adjust: { 2: [{ from: 'd2-t2', at: 0, mode: 'late', delay: 10 }] } })
    const e = evs.find((x) => x.id === 'd2-t2')
    assert.equal(e.start, '09:09'); assert.equal(e.shift.known, true); assert.equal(e.shift.est, undefined)
  })
  t('the way there and back', () => {
    const at = (iso) => E.travelNow(Date.parse(iso))
    assert.equal(at('2026-12-24T12:00:00+07:00'), null)
    assert.equal(at('2026-12-25T15:00:00+07:00').kind, 'before')
    assert.equal(at('2026-12-26T00:30:00+08:00').kind, 'layover')
    assert.equal(at('2026-12-26T03:00:00+01:00').leg.no, 'SQ346')
    assert.equal(at('2026-12-26T08:30:00+01:00'), null)
    assert.equal(at('2027-01-02T12:00:00+04:00').dir, 'back')
    assert.equal(at('2027-01-03T07:00:00+07:00'), null)
  })
  const W = await load('lib/weather')
  t('view score', () => {
    const clear = { hi: 0, lo: -5, code: 0, rain: 0, wind: 10, snow: 0, sun: 8, cloud: 5 }
    assert(W.viewScore(clear) > 90); assert(W.viewScore({ ...clear, sun: 0, cloud: 95, snow: 10 }) < 10)
    const day = (sun, cloud) => ({ ...clear, sun, cloud }); const bd = { source: 'live', at: 0, fx: { Gornergrat: { '2026-12-27': day(0, 90), '2026-12-28': day(8, 10) } } }
    const a = W.swapAdvice(bd, false); const b = W.swapAdvice(bd, true); console.log(W.swapAdvice(W.currentBoard(), false))
    assert.equal(a.better, true); assert.equal(b.better, false); assert.equal(a.gain, -b.gain)
  })
  const M = await load('lib/money')
  t('settle up', () => {
    const e = (who, amount, cur = 'THB') => ({ id: who + amount, ts: 0, day: 1, amount, cur, cat: '', note: '', who })
    assert.deepEqual(M.settle([]), []); assert.deepEqual(M.settle([e(M.POOL, 900)]), [])
    assert.deepEqual(M.settle([e('ผม', 900)]).map((d) => [d.to, d.thb]).sort(), [['ผม', 300], ['ผม', 300]])
    const list = [e('ผม', 100), e('แฟน', 250), e('แม่', 10)]
    const bal = { ผม: 100, แฟน: 250, แม่: 10 }
    for (const d of M.settle(list)) { bal[d.from] += d.thb; bal[d.to] -= d.thb }
    Object.values(bal).forEach((v) => assert(Math.abs(v - 120) <= 1.01, JSON.stringify(bal)))
    assert.equal(M.parseAmount('1,250.50'), 1250.5); assert.equal(M.parseAmount('12,50'), 12.5); assert.equal(M.parseAmount('1,250'), 1250); assert(Number.isNaN(M.parseAmount('1.2.3')))
  })
  const { search } = await load('lib/search')
  t('search', () => { for (const q of ['Matterhorn', 'ล็อกเกอร์', 'murren', 'Gleis', 'ตกรถ', 'แสงทอง', 'วีซ่า', '144']) assert(search(q).length, q); assert.equal(search('zzzz').length, 0); assert.equal(search('  ').length, 0) })
  const { offlineAnswer } = await load('lib/ask')
  t('offline answers', () => {
    const now = zEpoch('2026-12-27', '08:10')
    const a = (q, at = now) => offlineAnswer(q, at)
    assert.match(a('รถคันต่อไปกี่โมง'), /08:36[\s\S]*ชานชาลา 3[\s\S]*09:09/)
    assert.match(a('ที่พักวันที่ 1 ม.ค.'), /วันที่|ibis|1 ม\.ค\./)
    assert.match(a('ร้านอาหารวันที่ 28'), /วันที่ 3/)
    assert.match(a('ร้านอาหารวันที่ 28 ธ.ค.'), /วันที่ 3/)
    assert.match(a('อากาศพรุ่งนี้'), /Colmar/)
    assert.match(a('ควรสลับวันไหม'), /28/)
    assert.match(a('20 ฟรังก์กี่บาท'), /790/)
    assert(!/ร้านที่เลือกไว้/.test(a('เลยเวลามาเกินไปแล้ว')))
    assert(!/สำหรับคุณแม่/.test(a('แม่น้ำ Aare อยู่ไหน')))
    assert.match(a('ตกรถ', zEpoch('2026-12-27', '08:40')), /09:09/)
    for (const q of ['ตอนนี้ต้องทำอะไร', 'ห้องน้ำ', 'แผนสำรอง', 'พาส', 'บินกี่โมง']) for (const d of ['2026-12-22', '2026-12-26', '2026-12-31', '2027-01-04']) assert(a(q, zEpoch(d, '12:00')).length > 10, q)
  })
  const { parseConn } = await load('lib/sbb')
  t('a connection that starts with a walk uses the train time', () => {
    const c = parseConn({ from: { departure: '2027-01-01T09:52:00+0100' }, to: { arrival: '2027-01-01T10:34:00+0100' }, sections: [
      { walk: {}, journey: null, departure: { departure: '2027-01-01T09:52:00+0100' }, arrival: { arrival: '2027-01-01T09:55:00+0100' } },
      { journey: { category: 'R', number: '81' }, departure: { departure: '2027-01-01T09:55:00+0100', platform: '11' }, arrival: { arrival: '2027-01-01T10:34:00+0100' } }] })
    assert.equal(c.depHM, '09:55'); assert.equal(c.arrHM, '10:34'); assert.equal(c.platform, '11'); assert.equal(c.line, 'R 81')
  })
  const { sunPos, crossing } = await load('lib/sun')
  t('sun', () => {
    const noon = zEpoch('2026-12-27', '12:00')
    const set = fmtClock(crossing(noon, 8, 46.95, 7.44, -0.83, false))
    assert(set >= '16:40' && set <= '16:52', set)
    const p = sunPos(zEpoch('2026-12-27', '12:30'), 46.95, 7.44); assert(p.alt > 18 && p.alt < 21 && Math.abs(p.az - 180) < 6, JSON.stringify(p))
  })
  const { altPath, highest } = await load('lib/profile')
  t('altitude profile', () => { for (const s of [false, true]) for (const d of daysFor(s)) { const p = altPath(d); assert(p.length > 5 && p.every((x) => Number.isFinite(x.m) && x.m > 150 && x.m < 3100), `day ${d.n}`) } assert.equal(highest(altPath(daysFor(false)[1])).m, 3089) })
  const { buildIcs } = await load('lib/ics')
  t('calendar', () => { for (const s of [false, true]) { const x = buildIcs(daysFor(s)); assert(x.startsWith('BEGIN:VCALENDAR') && x.trimEnd().endsWith('END:VCALENDAR')); assert.equal(x.split('BEGIN:VEVENT').length, x.split('END:VEVENT').length) } })
  const { guideHtml } = await load('lib/pack')
  t('offline guide page', () => { const h = guideHtml(); assert(!/undefined|NaN|\[object/.test(h)); assert.equal(h.split('<section>').length, 8) })
  t('saved data of the wrong shape is ignored, good data survives', () => {
    const good = JSON.parse(S.exportData()); good.expenses = [{ id: 'a', ts: 1, day: 1, amount: 5, cur: 'CHF', cat: 'x', note: '', who: 'ผม' }]
    S.importData(JSON.stringify(good)); assert.equal(S.getState().expenses.length, 1)
    assert.throws(() => S.importData('{"v":1}')); assert.throws(() => S.importData('{"v":1,"settings":{},"stops":{},"expenses":"x"}')); assert.equal(S.getState().expenses.length, 1)
  })
  t('settings changed in a rehearsal are kept, trip data is not', () => {
    S.setState((s) => ({ ...s, sim: { on: true, base: 0, real: 0 } })); S.setSetting('large', true); S.markDone('fake')
    S.setState((s) => ({ ...s, sim: { on: false, base: 0, real: 0 } })); assert.equal(S.getState().settings.large, true); assert.equal(S.getState().done.fake, undefined)
  })
  {
    const Y = await load('lib/sync')
    const { eventById } = await load('data/index')
    const id = daysFor(false)[1].events.find((e) => eventById(e.id)).id
    S.importData(S.exportData())
    S.setState((s) => ({ ...s, done: { [id]: 5 }, swap23: true, planB: {}, checks: { mine: true }, chat: [{ role: 'user', text: 'SECRETCHAT', ts: 1 }], settings: { ...s.settings, orKey: 'SECRETKEY' }, expenses: [{ id: 'a', ts: 1, day: 1, amount: 9, cur: 'CHF', cat: 'x', note: 'กาแฟ', who: 'แม่' }], luggage: [{ id: 'l', ts: 1, place: 'Bern', locker: '12', code: 'SECRETCODE', until: '', note: '', collected: false }] }))
    const raw = JSON.stringify(Y.buildPacket('ลูก', true, 1000)); assert.ok(!raw.includes('SECRET'), 'secrets stay on the phone')
    const code = await Y.encode(Y.buildPacket('ลูก', true, 1000)); assert.ok(!code.includes('--') && /^[\w.]+$/.test(code))
    const p = await Y.decode(`แผนล่าสุด\nhttps://x.github.io/alpen-v2/#sync--${code}\nส่งแล้ว`)
    assert.equal(p.from, 'ลูก'); assert.equal(p.plan.swap23, true); assert.deepEqual(p.plan.done, { [id]: 5 }); assert.equal(p.more.expenses[0].note, 'กาแฟ')
    const me = { ...S.getState(), done: {}, swap23: false, checks: { theirs: true }, expenses: [{ ...p.more.expenses[0], id: 'b', ts: 2 }], luggage: [{ ...S.getState().luggage[0], code: 'OWN' }] }
    const m = Y.merge(me, p); assert.equal(m.expenses.length, 2); assert.deepEqual(m.checks, { theirs: true, mine: true }); assert.equal(m.luggage[0].code, 'OWN'); assert.equal(m.swap23, true)
    assert.equal(Y.merge(m, p).expenses.length, 2, 'opening the same link twice adds nothing')
    await assert.rejects(Y.decode('hello')); await assert.rejects(Y.decode(`#sync--${code.slice(0, 40)}`)); assert.throws(() => Y.check({ v: 1, at: 1, plan: null }))
    const evil = Y.check({ v: 1, at: 1, from: 'x'.repeat(99), plan: { done: { nope: 1 }, board: { [id]: 'hack' }, planB: { 2: 'nope', 9: 'x' }, adjust: { 2: [{ from: id, at: 1, mode: 'late', delay: 'x' }] }, swap23: 'yes' }, more: { expenses: [{ id: 1 }], rates: { chf: -1, eur: 2 } } })
    assert.deepEqual(evil.plan, { done: {}, board: {}, planB: {}, adjust: {}, swap23: false }); assert.equal(evil.more.rates, null); assert.equal(evil.from.length, 30); n++
  }
  {
    const [W, { SIGHTS }, { STORIES }, { BRIEFS }, H, A, P, { seatFor }] = await Promise.all(['lib/window', 'data/sights', 'data/stories', 'data/briefs', 'data/howto', 'lib/aim', 'data/peaks', 'lib/seat'].map(load))
    const { walkById } = await load('data/index')
    t('train windows: every sight is on its ride, on the side the map says, and agrees with where we sit', () => {
      const seen = new Set()
      for (const d of daysFor(false)) for (const e of d.events) for (const c of W.cuesFor(e.id, rideFor(e.id, false), d.date)) {
        seen.add(c.name + c.ride)
        assert.ok(c.t >= zEpoch(d.date, e.start) && c.t <= zEpoch(d.date, e.end ?? '23:59'), c.name)
        if (c.side !== 'สองฝั่ง') assert.equal(W.sideOf(c), c.side, c.name)
      }
      assert.equal(seen.size, SIGHTS.length, 'no sight is lost to a wrong stop name or to darkness')
      for (const d of daysFor(false)) for (const e of d.events) { const s = seatFor(d, e), c = W.cuesFor(e.id, rideFor(e.id, false), d.date); if (s && c.length) assert.ok(c.some((x) => x.side === s.side), `${e.id} seat ${s.side}`) }
    })
    t('a late train is noticed from the position, and a phone elsewhere is ignored', () => {
      const date = '2026-12-29', legs = RIDES['d4-t1'], now = zEpoch(date, '08:30')
      const f = (lat, lng) => ({ lat, lng, acc: 30, ts: now })
      assert.equal(Math.round(W.drift(legs, date, f(46.7548, 7.6296), now) / 60000), 6)
      assert.equal(W.drift(legs, date, f(47.37, 8.54), now), null); assert.equal(W.drift(legs, date, null, now), null)
      assert.equal(W.drift(legs, date, { ...f(46.7548, 7.6296), ts: now - 600000 }, now), null)
    })
    t('stories sit on real stops and name a source; every train and bus has a briefing', () => {
      assert.ok(Object.keys(STORIES).length >= 23)
      for (const [k, s] of Object.entries(STORIES)) { const [w, i] = k.split(':'); assert.ok(walkById(w)?.walk.stops[+i], k); assert.ok(s.src.length && s.src.every(([a, u]) => a && new URL(u).pathname.length > 1), `${k} needs a page, not a home page`); assert.ok(s.quick && s.long && s.t.length > 80, k) }
      for (const d of daysFor(false)) for (const e of d.events) { if (rideFor(e.id, false)) assert.ok(BRIEFS[e.id], `brief ${e.id}`); H.lessonsFor(e).forEach((l) => assert.ok(l?.steps.length, e.id)) }
      const ids = daysFor(false).flatMap((d) => d.events.map((e) => e.id)); for (const [id, b] of Object.entries(BRIEFS)) { assert.ok(ids.includes(id), id); if (b.walk) assert.ok(walkById(b.walk), id) }
    })
    t('peak finder points the right way', () => {
      const near = (a, b, tol = 1) => assert.ok(Math.abs(A.delta(a, b)) < tol, `${a} vs ${b}`)
      near(A.aim(0, 90, 0).az, 0); near(A.aim(270, 90, 0).az, 90); near(A.aim(90, 90, 0).az, 270)
      assert.ok(Math.abs(A.aim(0, 110, 0).up - 20) < 0.01)
      const g = P.VIEWS.find((v) => v.id === 'gornergrat'); assert.equal(A.viewNear({ lat: g.lat, lng: g.lng }).id, 'gornergrat'); assert.equal(A.viewNear({ lat: 46.95, lng: 7.44 }), undefined)
      const m = A.marksAt(g, g).find((x) => x.name === 'Matterhorn'); near(m.az, 265, 2); assert.ok(m.up > 7 && m.up < 9)
      assert.ok(A.marksAt({ lat: 46.6864, lng: 7.6801, m: 628 }).some((x) => x.name === 'Eiger'), 'works away from the five viewpoints')
    })
    const B = await load('lib/sbb')
    t('free search survives odd replies', () => {
      assert.equal(B.parseBoard(null), null); assert.equal(B.parseBoard({ stop: {} }), null)
      const r = B.parseBoard({ category: 'B', number: '103', to: 'Iseltwald', stop: { departureTimestamp: 1798000000, delay: 4, platform: '3', prognosis: { platform: '5' } } })
      assert.deepEqual([r.kind, r.line, r.delay, r.platform, r.changed, r.via], ['bus', 'B 103', 4, '5', true, ''])
    })
  }
  {
    const K = await load('lib/skyplan'), W = await load('lib/weather'), R = await load('data/regions'), F = await load('data/forecast')
    const { walkById } = await load('data/index'), Q = await load('lib/ask'), { WEBCAMS } = await load('data/places')
    const board = { source: 'bundled', at: 0, fx: F.FX_SAVED }
    t('every place can be rated on every date, in both orders of the plan', () => {
      for (const r of R.REGIONS) { assert.ok(F.FX_PLACES[r.fx], r.id); if (r.cam) assert.ok(WEBCAMS.some((c) => c.id === r.cam), r.cam); assert.ok(walkById(r.walk), r.walk) }
      for (const swap of [false, true]) for (const d of daysFor(swap)) {
        const list = K.optionsFor(board, d.date, swap)
        assert.equal(list.length, R.REGIONS.length)
        const plan = list.filter((o) => o.fit === 'plan'); assert.equal(plan.length, 1, d.date); assert.equal(plan[0].r.cid, d.cid)
        assert.equal(list.filter((o) => o.fit === 'swap').length, ['2026-12-27', '2026-12-28'].includes(d.date) ? 1 : 0)
        const near = list.filter((o) => o.fit !== 'far'); near.forEach((o, i) => i && assert.ok(near[i - 1].s.n >= o.s.n)); assert.ok(near.length >= 3, d.date)
        assert.ok(K.verdict(list).title); for (const o of list) assert.ok(!/undefined|NaN/.test(o.ride + o.effect.join()), o.r.id)
      }
    })
    t('asking where the weather is good answers for that date and names the source; fog is not a doctor', () => {
      const a = Q.offlineAnswer('วันที่ 28 ที่ไหนอากาศดี', Date.now()); assert.match(a, /28 ธ\.ค/); assert.match(a, /Gornergrat/); assert.match(a, /Open-Meteo/)
      assert.match(Q.offlineAnswer('วันที่ 28 หมอกลงที่ไหน', Date.now()), /Open-Meteo/)
    })
    t('a grey dry day is fine for a town and bad for a view; a wet one is bad for both', () => {
      const grey = { hi: 8, lo: 3, code: 3, rain: 10, wind: 8, snow: 0, sun: 0, cloud: 100 }
      assert.equal(W.rate('Colmar', grey).tone, 'go'); assert.equal(W.rate('Gornergrat', grey).tone, 'stop')
      assert.equal(W.rate('Colmar', { ...grey, rain: 95 }).tone, 'stop')
    })
    t('the headline follows the sky', () => {
      const clear = { hi: 2, lo: -3, code: 0, rain: 0, wind: 5, snow: 0, sun: 8, cloud: 5 }, shut = { ...clear, code: 73, rain: 90, sun: 0, cloud: 100, snow: 5 }
      const fx = Object.fromEntries(Object.keys(F.FX_PLACES).map((p) => [p, Object.fromEntries(F.FX_DATES.map((d) => [d, shut]))]))
      const say = (over, date, swap = false) => { const b = { ...board, fx: { ...fx, ...over } }; return K.verdict(K.optionsFor(b, date, swap), W.swapAdvice(b, swap)) }
      assert.equal(say({ Gornergrat: { '2026-12-28': clear } }, '2026-12-28').best.fit, 'swap')
      assert.match(say({ Gornergrat: { '2026-12-28': clear } }, '2026-12-27').title, /สลับ/, 'the bad day points at the swap too')
      assert.equal(say({ Gornergrat: { '2026-12-28': clear } }, '2026-12-28', true).tone, 'ok', 'nothing to swap once swapped')
      assert.equal(say({ 'Mürren': { '2026-12-30': clear } }, '2026-12-30').best.r.id, 'murren')
      assert.equal(say({ Bern: { '2026-12-29': { ...shut, rain: 5, snow: 0 } } }, '2026-12-29').best.r.id, 'bern')
      assert.equal(say({}, '2026-12-30').best, undefined)
      assert.equal(say({ Gornergrat: { '2026-12-29': clear } }, '2026-12-29').best, undefined, 'never sends us back to a place we have been')
      assert.equal(say({ 'Kleine Scheidegg': { '2026-12-30': clear } }, '2026-12-30').tone, 'ok')
    })
    const L = await load('lib/daylight'), DATE = '2026-12-28'
    /** 24 hours for one date; each value is a number or a function of the hour the row is stamped with */
    const raw = (o = {}) => { const v = { temperature_2m: 0, weather_code: 0, cloud_cover: 5, wind_speed_10m: 5, precipitation_probability: 0, snowfall: 0, sunshine_duration: (h) => (h >= 10 && h <= 16 ? 3600 : 0), cloud_cover_low: 0, cloud_cover_mid: 0, cloud_cover_high: 0, ...Object.fromEntries(L.LEVELS.map((l) => [`cloud_cover_${l}hPa`, 0])), ...o }
      return { time: Array.from({ length: 24 }, (_, h) => `${DATE}T${String(h).padStart(2, '0')}:00`), ...Object.fromEntries(Object.entries(v).map(([k, x]) => [k, Array.from({ length: 24 }, (_, h) => (typeof x === 'function' ? x(h) : x))])) } }
    const day = (place, o) => ({ hi: 0, lo: -5, ...L.daylight(place, raw(o), DATE).fx })
    const dark = (x, light = 0) => (h) => (h < 8 || h > 16 ? x : light)
    t('only the hours of light count: a night of snow and rain costs nothing', () => {
      const calm = day('Mürren'), night = day('Mürren', { snowfall: dark(3), precipitation_probability: dark(95), weather_code: dark(75), cloud_cover: dark(100), cloud_cover_800hPa: dark(100), wind_speed_10m: dark(80) })
      assert.equal(W.viewScore(calm), 100); assert.equal(W.viewScore(night), 100); assert.equal(night.snow, 0); assert.equal(night.code, 0)
      assert.equal(W.townScore(day('Colmar', { precipitation_probability: dark(95) })), 100)
      assert.ok(W.townScore(day('Colmar', { precipitation_probability: (h) => (h === 14 ? 90 : 0) })) < 40)
      // sums are stamped at the end of their hour: what fell 15–16 counts, what fell 16–17 does not
      assert.equal(day('Mürren', { snowfall: (h) => (h === 16 ? 2 : 0) }).snow, 2); assert.equal(day('Mürren', { snowfall: (h) => (h === 17 ? 2 : 0) }).snow, 0)
      // and daylight snow does hurt
      assert.equal(W.scoreTone(W.viewScore(day('Mürren', { snowfall: 1, weather_code: 73, cloud_cover: 100, sunshine_duration: 0, cloud_cover_800hPa: 100, cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, cloud_cover_high: 90 }))), 'stop')
    })
    t('cloud is judged by its height against the viewpoint and the peaks', () => {
      const word = (place, o, v) => L.skyWord(place, day(place, o), v)
      const high = { cloud_cover: 99, cloud_cover_high: 99 }
      assert.equal(word('Gornergrat', high), 'high'); assert.equal(W.scoreTone(W.viewScore(day('Gornergrat', high))), 'go', 'white sky, sun, open peaks')
      assert.equal(word('Gornergrat', { cloud_cover_700hPa: 90, cloud_cover_600hPa: 20 }), 'in'); assert.equal(word('Gornergrat', { cloud_cover_600hPa: 80 }), 'peaks')
      // cloud at 1,900 m wraps Mürren and lies far below Gornergrat
      const low = { cloud_cover_800hPa: 95, cloud_cover_low: 95, cloud_cover: 95 }
      assert.equal(word('Mürren', low), 'in'); assert.ok(W.viewScore(day('Gornergrat', low)) > 90); assert.ok(W.viewScore(day('Mürren', low)) < 45)
      const valley = day('Luzern', { weather_code: 45, cloud_cover: 100, cloud_cover_low: 100, sunshine_duration: 0 })
      assert.equal(word('Rigi Kulm', {}, valley), 'below'); assert.equal(word('Rigi Kulm', {}, day('Luzern')), 'clear')
      assert.equal(word('Kleine Scheidegg', { weather_code: 45, sunshine_duration: 0 }), 'in')
      assert.notEqual(word('Kleine Scheidegg', { weather_code: 45, sunshine_duration: 3600 }), 'in', 'fog code in full sunshine is not a white-out')
      assert.equal(L.skyWord('Colmar', day('Colmar')), null)
      for (const p of Object.keys(L.LAYERS)) { assert.ok(F.FX_PLACES[p], p); const v = L.LAYERS[p].valley; if (v) assert.ok(F.FX_PLACES[v][2] < F.FX_PLACES[p][2] - 400, v); for (const l of [L.LAYERS[p].at, ...L.LAYERS[p].up]) assert.ok(L.LEVELS.includes(l)) }
    })
    t('missing layers, sunshine or hours degrade quietly', () => {
      const none = Object.fromEntries([...L.LEVELS.map((l) => [`cloud_cover_${l}hPa`, null])])
      assert.equal(L.skyWord('Mürren', day('Mürren', { ...none, cloud_cover_low: 90, cloud_cover: 90 })), 'low'); assert.ok(W.viewScore(day('Gornergrat', { ...none, cloud_cover_low: 90, cloud_cover: 90 })) > 85)
      const r = raw(); delete r.sunshine_duration; for (const k of Object.keys(r)) if (/low|mid|high|hPa|snowfall/.test(k)) delete r[k]
      const got = W.readForecast([{ daily: { time: [DATE], temperature_2m_max: [1], temperature_2m_min: [-4], sunshine_duration: [27000] }, hourly: r }], ['Bern'])
      assert.equal(got.fx.Bern[DATE].sun, 7.5); assert.equal(W.isDaylight({ fx: got.fx }), true); assert.ok(!/NaN|null/.test(JSON.stringify(got)))
      const cut = raw(); cut.cloud_cover[12] = null; assert.equal(L.daylight('Bern', cut, DATE), null); assert.equal(L.daylight('Bern', raw(), '2027-01-05'), null)
    })
    t('the best part of the day is named', () => {
      const part = (o, town = false) => L.bestPart(L.daylight(town ? 'Colmar' : 'Mürren', raw(o), DATE).hours, town)
      assert.match(part({ cloud_cover_800hPa: (h) => (h < 12 ? 0 : 90) }).th, /เช้าดีกว่า ช่วง 08:00–11:00/); assert.match(part({ cloud_cover_800hPa: (h) => (h < 13 ? 90 : 0) }).th, /บ่ายดีกว่า ช่วง 13:00–16:00/)
      assert.equal(part({}).th, 'เปิดทั้งวัน'); assert.match(part({ cloud_cover_800hPa: 100 }).th, /ปิดทั้งวัน/); assert.equal(part({}, true).th, 'แห้งทั้งวัน'); assert.match(part({ precipitation_probability: (h) => (h > 12 ? 80 : 5) }, true).th, /เช้าดีกว่า/)
      assert.equal(L.bestPart(undefined, false), null)
    })
    t('arrows compare with a forecast at least three hours older, scored the same way', () => {
      const H = 3600000, b = (at, o) => ({ source: 'live', at, fx: { 'Mürren': { [DATE]: day('Mürren', o) } } }), snap = (at, n) => ({ at, n: { 'Mürren': { [DATE]: n } } })
      assert.equal(W.trend(b(10 * H), 'Mürren', DATE, []), null); assert.equal(W.trend(b(10 * H), 'Mürren', DATE, [snap(8 * H, 50)]), null, 'too recent')
      assert.deepEqual(W.trend(b(10 * H), 'Mürren', DATE, [snap(1 * H, 60), snap(5 * H, 90), snap(9 * H, 10)]), { by: 10, since: 5 * H, swing: 40 })
      assert.equal(W.trend(board, 'Mürren', DATE, [snap(-9 * H, 50)]), null, 'whole-day numbers are not comparable')
      assert.match(K.trendTh({ by: 10, since: Date.UTC(2026, 11, 22, 15, 58), swing: 40 }), /ดีขึ้น 10 จากพยากรณ์ 22 ธ\.ค\. 22:58.*แกว่ง/); assert.match(K.trendTh({ by: -2, since: 0, swing: 2 }), /ใกล้เคียง/); assert.equal(K.trendTh(null), '')
      let log = []; for (let h = 0; h < 90; h++) log = W.addSnap(log, snap(h * H, h)); assert.equal(log.length, 16); assert.ok(log.every((x, i) => !i || x.at - log[i - 1].at >= 3 * H))
    })
    t('the line between planning and trend sits after five days', () => {
      const from = (today) => F.FX_DATES.find((d) => K.isTrend(d, today)); assert.equal(from('2026-12-22'), '2026-12-28'); assert.equal(from('2026-12-25'), '2026-12-31'); assert.equal(from('2026-12-27'), undefined)
      assert.match(K.trust('2026-12-28', '2026-12-22'), /แนวโน้ม/); assert.match(K.trust('2026-12-27', '2026-12-22'), /วางแผนได้/); assert.match(K.trust('2026-12-27', '2026-12-26'), /ตัดสินใจ/)
    })
    t('whole-day numbers that came with the app: sun outweighs cloud, and the picture is not the worst hour', () => {
      const f = (p, d) => F.FX_SAVED[p][d]
      assert.ok(W.viewScore(f('Gornergrat', '2026-12-31')) >= 60, 'white but sunny'); assert.notEqual(f('Kleine Scheidegg', '2027-01-01').code, 45); assert.equal(W.scoreTone(W.viewScore(f('Mürren', '2026-12-31'))), 'stop')
      for (const p of Object.keys(F.FX_SAVED)) for (const d of F.FX_DATES) { const x = f(p, d); if (L.LAYERS[p] && W.scoreTone(W.viewScore(x)) === 'go') assert.ok(x.code < 45, `${p} ${d} code ${x.code} beside a good score`) }
    })
  }
  console.log(`logic: ${n} groups passed`)
} finally { await vite.close() }
process.exit(0)
