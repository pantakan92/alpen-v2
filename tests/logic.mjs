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
const t = (name, f) => { if (process.env.ALL) { try { f(); n++ } catch (e) { console.log("FAIL", name, "|", String(e.message).slice(0, 300), "|", (e.stack.match(/logic.mjs:\d+:\d+/) ?? [])[0]) } return } f(); n++ }
try {
  const { daysFor, rideFor, servicesFor, nightList } = await load('lib/days')
  const { zEpoch, fmtClock } = await load('lib/time')
  const E = await load('lib/engine')
  const S = await load('lib/store')
  const { RIDES, RIDES_SWAPPED } = await load('data/timetable')
  t('Colmar is on the 27th on every phone, with the trains we hold tickets for', () => {
    assert.equal(S.getState().swap23, true)
    const c = daysFor(true)[1], o = daysFor(true)[2], z = daysFor(true)[3], ev = (id) => c.events.find((e) => e.id === id)
    assert.deepEqual([c.date, c.cid, o.date, o.cid, z.date, z.cid], ['2026-12-27', 3, '2026-12-28', 4, '2026-12-29', 2])
    assert.deepEqual([o.stayId, z.stayId], ['bern', 'interlaken']); assert.ok(!o.events.some((e) => e.kind === 'bags')); assert.deepEqual(z.events.filter((e) => e.kind === 'bags').map((e) => e.id), ['d4-checkout', 'd4-bags'])
    const oe = (id) => o.events.find((e) => e.id === id), ze = (id) => z.events.find((e) => e.id === id)
    assert.deepEqual([oe('d4-t0').start, oe('d4-t1').start, oe('d4-t1').to, oe('d4-lake').start, oe('d4-home').end, oe('d4-home').to, oe('d4-bern').walkId], ['08:34', '10:12', 'Kandersteg', '12:00', '15:22', 'Bern', 'bern-east']); assert.deepEqual([ze('d2-t1').start, ze('d2-t6').end, ze('d2-t6').to], ['07:07', '20:22', 'Interlaken West'])
    assert.deepEqual(['d3-t1', 'd3-t2', 'd3-t3'].map((id) => [ev(id).start, ev(id).end]), [['08:04', '09:00'], ['09:21', '10:04'], ['18:23', '20:26']])
    const k = daysFor(true)[4], ke = (id) => k.events.find((e) => e.id === id); assert.deepEqual([k.date, ...['d5-out', 'd5-t0', 'd5-t1', 'd5-t2', 'd5-t3', 'd5-t4'].map((id) => ke(id).start), ke('d5-t4').end, ke('d5-evening').walkId], ['2026-12-30', '08:35', '08:53', '09:04', '11:15', '13:14', '15:11', '15:54', 'interlaken'])
    for (const kw of k.walks) kw.stops.forEach((s, i) => { const mm = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3)); i && assert.ok(mm(s.at) >= mm(kw.stops[i - 1].at) + kw.stops[i - 1].stay + s.walk, kw.id + s.name) })
    const w = c.walks.find((x) => x.id === 'colmar'), m = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3))
    w.stops.forEach((s, i) => i && assert.ok(m(s.at) >= m(w.stops[i - 1].at) + w.stops[i - 1].stay + s.walk, s.name))
    assert.ok(m('18:23') - m(w.stops.at(-1).at) >= 20, 'time to spare at the station')
    const old = S.swapNow({ swap23: false, adjust: { 2: [1], 4: [2] }, planB: { 3: 'B1', 5: 'B8' }, notes: 'keep' })
    assert.deepEqual(old, { swap23: true, order: S.getState().order, adjust: {}, planB: { 5: 'B8' }, done: {}, board: {}, notes: 'keep' })
    const yest = S.swapNow({ swap23: true, adjust: { 2: [1], 3: [1] }, done: { 'd3-t1': 5, 'd2-prep': 6 } }); assert.deepEqual([yest.adjust, yest.done], [{ 2: [1] }, { 'd3-t1': 5 }], 'yesterday stays, the days that moved start clean')
    const mine = { swap23: true, order: S.getState().order, adjust: { 2: [1] } }; assert.equal(S.swapNow(mine), mine, 'a phone already in the new order keeps its corrections')
  })
  S.setState((s) => ({ ...s, swap23: false })) // the checks below start from the old order

  t('the final order keeps ids unique', () => {
    const [a, b] = [daysFor(false), daysFor(true)]
    assert.deepEqual(b.map((d) => d.cid), [1, 3, 4, 2, 5, 6, 7])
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
    assert.equal(e.start, '08:36'); assert.equal(e.shift.known, true); assert.equal(e.shift.est, undefined)
  })
  const WP = await load('lib/walkPlan')
  t('missing the 5-minute change at Visp gives back the calmer plan and leaves the afternoon alone', () => {
    const day = daysFor(false)[1], at = (evs, id) => { const x = evs.find((y) => y.id === id); return `${x.start}${x.end ? '–' + x.end : ''}` }
    const plan = E.timedEvents(day, { planB: {} }), after = ['d2-t4', 'd2-riffelberg', 'd2-t5', 'd2-village', 'd2-riedweg', 'd2-t6']
    assert.equal(at(plan, 'd2-t2'), '08:09–09:14'); assert.equal(at(plan, 'd2-t3'), '10:00–10:29'); assert.equal(at(plan, 'd2-gornergrat'), '10:29–12:29')
    const visp = zEpoch(day.date, '08:36'), next = E.timedEvents(day, { planB: {}, adjust: { 2: [{ from: 'd2-t2', at: 0, mode: 'dep', depAt: visp, arrAt: zEpoch(day.date, '09:47') }] } })
    assert.equal(at(next, 'd2-t2'), '08:36–09:47'); assert.equal(at(next, 'd2-t3'), '10:24–10:53'); assert.equal(at(next, 'd2-gornergrat'), '10:53–12:29')
    for (const id of after) assert.equal(at(next, id), at(plan, id), id)
    const walk = day.walks.find((w) => w.id === 'gornergrat'), ats = (evs) => WP.retime(walk, evs.find((e) => e.id === 'd2-gornergrat')).stops.map((x) => x.at)
    assert.deepEqual(ats(plan), ['10:29', '10:39', '11:09', '11:34', '12:19']); assert.equal(WP.retime(walk, plan.find((e) => e.id === 'd2-gornergrat')), walk)
    assert.deepEqual(ats(next), ['10:53', '11:01', '11:25', '11:45', '12:21'])
    // the IC being late does the same by itself, a few minutes do not
    const ic = (delay) => E.timedEvents(day, { planB: {}, adjust: { 2: [{ from: 'd2-t1', at: 0, mode: 'extend', delay }] } })
    assert.equal(at(ic(2), 'd2-t2'), '08:09–09:14'); assert.equal(at(ic(9), 'd2-t2'), '08:36–09:47'); assert.equal(at(ic(9), 'd2-gornergrat'), '10:53–12:29'); assert.equal(at(ic(9), 'd2-t4'), at(plan, 'd2-t4'))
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
    const a = W.swapAdvice(bd, false, '2026-12-25'); const b = W.swapAdvice(bd, true, '2026-12-25');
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
    const now = zEpoch('2026-12-27', '08:07')
    const a = (q, at = now) => offlineAnswer(q, at)
    assert.match(a('รถคันต่อไปกี่โมง'), /08:09[\s\S]*ชานชาลา 3[\s\S]*08:36/)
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
    assert.deepEqual(evil.plan, { done: {}, board: {}, planB: {}, adjust: {}, swap23: true, order: S.getState().order }); assert.equal(evil.more.rates, null); assert.equal(evil.from.length, 30); n++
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
      const date = '2026-12-29', legs = RIDES['d4-t0'], now = zEpoch(date, '09:00')
      const f = (lat, lng) => ({ lat, lng, acc: 30, ts: now })
      assert.equal(Math.round(W.drift(legs, date, f(46.7548, 7.6296), now) / 60000), 6)
      assert.equal(W.drift(legs, date, f(47.37, 8.54), now), null); assert.equal(W.drift(legs, date, null, now), null)
      assert.equal(W.drift(legs, date, { ...f(46.7548, 7.6296), ts: now - 600000 }, now), null)
    })
    t('stories sit on real stops and name a source; every train and bus has a briefing', () => {
      assert.ok(Object.keys(STORIES).length >= 65)
      for (const [k, s] of Object.entries(STORIES)) { const [w, i] = k.split(':'); assert.ok(walkById(w)?.walk.stops[+i], k); assert.ok(s.src.length && s.src.every(([a, u]) => a && new URL(u).pathname.length > 1), `${k} needs a page, not a home page`); assert.ok(!s.quick === !s.long && s.t.length > 80 && s.t.length < 420, k) }
      for (const d of daysFor(false)) for (const e of d.events) { if (rideFor(e.id, false)) assert.ok(BRIEFS[e.id], `brief ${e.id}`); H.lessonsFor(e).forEach((l) => assert.ok(l?.steps.length, e.id)) }
      const ids = daysFor(false).flatMap((d) => d.events.map((e) => e.id)); for (const [id, b] of Object.entries(BRIEFS)) { assert.ok(ids.includes(id), id); if (b.walk) assert.ok(walkById(b.walk), id) }
    })
    const { EXPLORE } = await load('data/index'), { GUIDE } = await load('data/guide'), GM = await load('lib/guideMode'), T = await load('lib/tour'), WP = await load('lib/walkPlan'), PH = await load('data/townPhoto')
    t('every town has a guide whose pointers lead to real stops', () => {
      const walks = [...daysFor(false).flatMap((d) => d.walks), ...EXPLORE.map((x) => x.walk)]
      assert.equal(new Set(walks.map((w) => w.id)).size, Object.keys(GUIDE).length)
      for (const w of walks) {
        const g = GUIDE[w.id]; assert.ok(g, w.id); assert.ok(PH.photoFor(w.id), w.id)
        assert.ok(g.hook.length > 20 && g.hook.length < 95, `${w.id} hook ${g.hook.length}`); assert.ok(g.talk.length > 120 && g.talk.length < 620, `${w.id} talk ${g.talk.length}`)
        assert.ok(g.find.length >= 2 && g.do.length >= 1, w.id)
        for (const x of [...g.find, ...g.do]) assert.ok(x.stop == null || w.stops[x.stop], `${w.id}: ${x.t}`)
        assert.ok(!/[—;]/.test(JSON.stringify(g)), `${w.id} dash or semicolon`)
      }
    })
    t('the guide tells the story, and the town only once', () => {
      const first = GM.arrivalText('luzern-town:0', { 'luzern-town:0': true }), later = GM.arrivalText('luzern-town:2', { 'luzern-town:0': true, 'luzern-town:2': true })
      assert.ok(first.includes(GUIDE['luzern-town'].talk) && first.includes('9:03')); assert.ok(!later.includes(GUIDE['luzern-town'].talk) && later.startsWith('ถึง') && later.includes('1758'))
      assert.ok(T.narration('luzern-town:7', walkById('luzern-town').walk.stops[7]).includes('14:09'), 'practical note stays')
      assert.deepEqual(GM.guideTitle('guide:stop:gimmelwald:1'), { t: 'ร้านที่ไม่มีคนขาย', to: 'walk/gimmelwald/walk/1' }); assert.equal(GM.guideTitle('r1'), null)
      assert.equal(GM.townIn('ที่ เซอร์แมท มีอะไร'), 'zermatt-village-pm'); assert.equal(GM.townIn('Mürren ดียังไง'), 'murren'); assert.equal(GM.townIn('ลูเซิร์นมีอะไร'), 'luzern-town'); assert.equal(GM.townIn('อิเซลท์วัลด์ สวยไหม'), 'iseltwald'); assert.equal(GM.townIn('ห้องน้ำ'), undefined)
    })
    const FO = await load('lib/follow'), HD = await load('lib/heading'), PA = await load('lib/path'), MP = await load('data/maps')
    t('the follow map knows where we are on the line, and when we are off it', () => {
      const w = walkById('colmar').walk, all = WP.walkPlan(w, 'explorer').list, legs = PA.legsOf(w, all), stops = all.map((x) => x.s)
      for (const [k, l] of legs.entries()) {
        const mid = PA.along(l.pts, 0.5), me = { lat: mid[0], lng: mid[1], acc: 8 }, c = FO.cut(l.pts, me), full = FO.cut(l.pts, { lat: l.pts[0][0], lng: l.pts[0][1] })
        assert.ok(c.off < 1, `leg ${k} off ${c.off}`); assert.ok(c.m <= full.m + 1, `leg ${k}`); assert.equal(FO.where(legs, stops, me).is, 'on')
      }
      const l = legs[3], m = PA.along(l.pts, 0.5), half = FO.cut(l.pts, { lat: m[0], lng: m[1] }).m, full = FO.cut(l.pts, { lat: l.pts[0][0], lng: l.pts[0][1] }).m
      assert.ok(Math.abs(half - full / 2) < full * 0.12, `${half} of ${full}`)
      const far = FO.where(legs, stops, { lat: 13.75, lng: 100.5, acc: 10 }); assert.equal(far.is, 'far'); assert.ok(far.m > 8e6)
      const lost = { lat: 48.0795, lng: 7.3525, acc: 10 }, o = FO.where(legs, stops, lost); assert.equal(o.is, 'off'); assert.ok(o.m > 45)
      assert.equal(FO.where(legs, stops, { ...lost, acc: 90 }).is, 'on', 'a vague position never raises the alarm')
      assert.equal(FO.where(legs, stops, { lat: stops[4].lat + 0.0003, lng: stops[4].lng + 0.0003, acc: 10 }).is, 'on', 'a shop beside a stop')
    })
    const NV = await load('lib/nav'), RO = await load('lib/route'), AG = await vite.ssrLoadModule('/src/components/ArrivalAgent.tsx'), TR = await load('data/trails')
    const xy = (...p) => p.map(([e, n]) => [47 + n / 111195, 8 + e / (111195 * Math.cos(47 * Math.PI / 180))])
    t('turns are read from the shape of the line, right and left, and a wobble is no turn', () => {
      const L = xy([0, 0], [0, 60], [80, 60], [80, 130], [83, 160], [80, 200]), T = NV.turnsOf(L)
      assert.deepEqual(T.map((x) => [Math.round(x.at / 5) * 5, NV.turnTh(x)]), [[60, 'เลี้ยวขวา'], [140, 'เลี้ยวซ้าย']])
      assert.equal(NV.turnTh({ a: 50 }), 'เบี่ยงขวา'); assert.equal(NV.turnTh({ a: -170 }), 'หักกลับทางซ้าย'); assert.equal(NV.turnTh({ a: 90 }, true), 'ตามทางโค้งขวา')
      assert.equal(NV.markOf(T[0], [[...L[1], 'Rue des Marchands'], [...L[3], 'X']])[2], 'Rue des Marchands'); assert.equal(NV.markOf(T[0], [[...L[4], 'far']]), undefined)
      assert.equal(NV.nextTurns(T, 100).length, 1); assert.equal(NV.near5(33), '35 ม.'); assert.equal(NV.near5(2), '5 ม.')
      for (const d of daysFor(false)) for (const w of d.walks) for (const l of PA.legsOf(w, WP.walkPlan(w, 'explorer').list)) { const T = NV.turnsOf(l.pts); assert.ok(T.every((x, i) => !i || x.at - T[i - 1].at >= 14) && T.length <= l.m / 30 + 3, `${w.id} ${l.from}-${l.to}`) }
    })
    t('going back along the line is noticed, standing around is not', () => {
      let d = NV.START; for (const m of [10, 60, 100, 92, 105, 90]) { d = NV.drift(d, m, 8); assert.equal(d.back, false, String(m)) }
      d = NV.drift(d, 66, 8); assert.equal(d.back, true); d = NV.drift(d, 50, 8); assert.equal(NV.drift(d, 55, 8).back, true); assert.equal(NV.drift(d, 64, 8).back, false)
      assert.equal(NV.drift({ peak: 100, low: 100, back: false }, 40, 60).back, false, 'a vague position accuses nobody')
    })
    t('a line that passes one spot twice is followed on the right pass', () => {
      const L = xy([0, 0], [0, 100], [6, 100], [6, 0]), me = { lat: L[0][0] + 50 / 111195, lng: (L[0][1] + L[2][1]) / 2 }
      assert.ok(Math.abs(FO.cut(L, me, 40).done - 50) < 2); assert.ok(Math.abs(FO.cut(L, me, 150).done - 156) < 2)
    })
    t('the walk page and the full screen agree on what is left', () => {
      for (const [id, mode] of [['murren', 'classic'], ['oeschinensee', 'classic'], ['luzern-town', 'easy'], ['colmar', 'explorer']]) { const w = walkById(id).walk; for (const l of PA.legsOf(w, WP.walkPlan(w, mode).list)) if (l.kind === 'path') for (let k = 0; k <= 10; k++) { const p = PA.along(l.pts, k / 10), me = { lat: p[0] + 0.00005, lng: p[1] }, c = FO.cut(l.pts, me); assert.ok(Math.abs(PA.remaining(l, me) - c.m - (c.off > 25 ? c.off : 0)) < 0.01, id) } }
    })
    t('the part behind us is no longer the way', () => {
      const w = walkById('luzern-town').walk, all = WP.walkPlan(w, 'classic').list, legs = PA.legsOf(w, all), st = all.map((x) => x.s), p = PA.along(legs[0].pts, 0.4), me = { lat: p[0], lng: p[1], acc: 8 }
      assert.equal(FO.where(legs, st, me).is, 'on'); assert.equal(FO.where(legs, st, me, 2).is, 'off')
    })
    t('check-in only takes the next stop, and never reaches over to a neighbour', () => {
      const w = walkById('colmar').walk, stops = w.stops.map((s, i) => ({ key: `colmar:${i}`, s })), keys = stops.map((x) => x.key), at = (i, acc = 8) => ({ lat: stops[i].s.lat, lng: stops[i].s.lng, acc, ts: 0 })
      assert.equal(AG.pickArrival(stops, at(0), {}, keys)?.key, 'colmar:0'); assert.equal(AG.pickArrival(stops, at(6), { 'colmar:0': true }, keys), null, 'far ahead')
      const near = { 'colmar:0': true, 'colmar:1': true }; assert.equal(AG.pickArrival(stops, at(2), near, keys)?.key, 'colmar:2'); assert.equal(AG.pickArrival(stops, at(3), near, keys)?.key, 'colmar:3', 'right on the one after'); assert.equal(AG.pickArrival(stops, at(3, 40), near, keys.filter((k) => k !== 'colmar:3'))?.key === 'colmar:3', false, 'not in this version of the walk')
      assert.ok(AG.radius({ acc: 60 }, 21) <= 15); assert.equal(AG.radius({ acc: 8 }), 35); assert.equal(AG.pickArrival(stops, at(6), { 'colmar:0': true }, keys, 6)?.key, 'colmar:6', 'after skipping on purpose')
    })
    t('a new way is taken only when it really starts and ends with us', () => {
      const a = { lat: 48.077, lng: 7.3585 }, b = { lat: 48.0755, lng: 7.36 }, j = (d) => ({ code: 'Ok', routes: [{ distance: 250.7, geometry: 'q`mdHqe|k@Ew@PSlAeBJQBIPDNHR@F?@Q\\\\J^ACWZKTAJANGNSDG', legs: [{ steps: [{ name: 'A', maneuver: { type: 'depart', location: [7.3585, 48.077] } }, { name: 'Rue de l\'Église', maneuver: { type: 'turn', location: [7.358769, 48.077075] } }] }] }], waypoints: [{ distance: 6 }, { distance: d }] })
      const w = RO.readWay(j(14), a, b); assert.equal(w.m, 251); assert.deepEqual(w.marks, [[48.077075, 7.358769, "Rue de l'Église"]]); assert.deepEqual([w.pts[0], w.pts.at(-1)], [[a.lat, a.lng], [b.lat, b.lng]]); assert.equal(RO.readWay(j(300), a, b), null); assert.equal(RO.readWay({ code: 'NoRoute' }, a, b), null)
      for (const id of Object.keys(TR.TRAILS)) assert.ok(walkById(id), id)
    })
    t('directions are said from where the phone points', () => {
      assert.ok(Math.abs(FO.bearing({ lat: 47, lng: 8 }, { lat: 48, lng: 8 })) < 0.1); assert.ok(Math.abs(FO.bearing({ lat: 47, lng: 8 }, { lat: 47, lng: 8.01 }) - 90) < 0.1)
      assert.deepEqual([FO.side(10, 0), FO.side(90, 0), FO.side(270, 0), FO.side(180, 0), FO.side(350, 80), FO.side(90, null)], ['ข้างหน้า', 'ทางขวา', 'ทางซ้าย', 'ข้างหลัง', 'ทางซ้าย', 'ทางทิศตะวันออก'])
      for (const [a, b, g] of [[0, 0, 0], [0, 45, 0], [0, 85, 0]]) assert.ok(Math.min(HD.pointing(a, b, g), 360 - HD.pointing(a, b, g)) < 1, `${b}`)
      for (const b of [0, 30, 60, 88]) assert.ok(Math.abs(HD.pointing(270, b, 0) - 90) < 1, `east at ${b}`)
    })
    t('each place has the map that suits it', () => {
      assert.equal(MP.baseOf('colmar'), 'ign'); assert.equal(MP.baseOf('bern'), 'town'); assert.equal(MP.baseOf('oeschinensee'), 'alps'); assert.equal(MP.baseOf(undefined), 'alps')
      for (const d of daysFor(false)) for (const w of d.walks) { const m = MP.MAPS[MP.WALK_MAP[w.id]], [[s0, w0], [n0, e0]] = m.bounds; for (const s of w.stops) assert.ok(s.lat > s0 && s.lat < n0 && s.lng > w0 && s.lng < e0, `${w.id} ${s.name} is on the saved map`) }
    })
    t('progress follows us past skipped stops, and a loop is not finished at its start', () => {
      const l = [0, 1, 2, 3, 4, 5].map((i) => ({ key: `x:${i}` })), on = (...k) => Object.fromEntries(k.map((i) => [`x:${i}`, true]))
      assert.deepEqual(WP.progress(l, {}), { last: -1, next: 0 }); assert.deepEqual(WP.progress(l, on(2)), { last: 2, next: 3 }); assert.deepEqual(WP.progress(l, on(0, 5)), { last: 0, next: 1 })
      assert.deepEqual(WP.progress(l, on(0, 1, 3, 5)), { last: 5, next: -1 }); assert.deepEqual(WP.progress(l, on(0, 1, 2, 3, 4, 5)), { last: 5, next: -1 })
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
    const PB = await load('data/planb'), { walkById } = await load('data/index'), Q = await load('lib/ask'), { WEBCAMS } = await load('data/places')
    const board = { source: 'bundled', at: 0, fx: F.FX_SAVED }
    Date.now = () => Date.parse('2026-12-23T03:00:00Z') // the advice depends on today's date
    t('every place can be rated on every date, in both orders of the plan', () => {
      for (const r of R.REGIONS) { assert.ok(F.FX_PLACES[r.fx], r.id); if (r.cam) assert.ok(WEBCAMS.some((c) => c.id === r.cam), r.cam); assert.ok(r.spare ? PB.PLAN_B.some((p) => p.id === r.spare) : walkById(r.walk), r.id); assert.ok(r.passNote, r.id) }
      for (const swap of [false, true]) for (const d of daysFor(swap)) {
        const list = K.optionsFor(board, d.date, swap)
        if (!F.FX_SAVED[R.REGIONS.find((r) => r.cid === d.cid).fx]) continue // a place added later has no saved forecast, only a live one
        assert.equal(list.length, R.REGIONS.filter((r) => F.FX_SAVED[r.fx]).length)
        const plan = list.filter((o) => o.fit === 'plan'); assert.equal(plan.length, 1, d.date); assert.equal(plan[0].r.cid, d.cid)
        assert.equal(list.filter((o) => o.fit === 'swap').length, !swap && ['2026-12-27', '2026-12-28'].includes(d.date) ? 1 : 0)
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
      assert.equal(say({ Oeschinensee: { '2026-12-28': clear } }, '2026-12-28', true).tone, 'ok', 'nothing to swap once swapped')
      assert.equal(say({ 'Sulwald': { '2026-12-30': clear } }, '2026-12-30').best.r.id, 'isenfluh')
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
      assert.equal(W.scoreTone(W.viewScore(day('Mürren', { snowfall: 1, precipitation_probability: 90, weather_code: 73, cloud_cover: 100, sunshine_duration: 0, cloud_cover_800hPa: 100, cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, cloud_cover_high: 90 }))), 'stop')
    })
    t('cloud is judged by its height against the viewpoint and the peaks', () => {
      const word = (place, o, v) => L.skyWord(place, day(place, o), v)
      const high = { cloud_cover: 99, cloud_cover_high: 99 }
      assert.equal(word('Gornergrat', high), 'high'); assert.equal(W.scoreTone(W.viewScore(day('Gornergrat', high))), 'go', 'white sky, sun, open peaks')
      assert.equal(word('Gornergrat', { cloud_cover_700hPa: 90, cloud_cover_600hPa: 20 }), 'in'); assert.equal(word('Gornergrat', { cloud_cover_600hPa: 80 }), 'peaks')
      // cloud at 1,900 m wraps Mürren and lies far below Gornergrat
      const low = { cloud_cover_800hPa: 95, cloud_cover_low: 95, cloud_cover: 95 }
      assert.equal(word('Mürren', low), 'in'); assert.ok(W.viewScore(day('Gornergrat', low)) > 90); assert.ok(W.viewScore(day('Mürren', low)) < 45)
      const valley = day('Interlaken', { weather_code: 45, cloud_cover: 100, cloud_cover_low: 100, sunshine_duration: 0 })
      assert.equal(word('Mürren', {}, valley), 'below'); assert.equal(word('Mürren', {}, day('Interlaken')), 'clear')
      assert.equal(word('Kleine Scheidegg', { weather_code: 45, sunshine_duration: 0 }), 'in')
      assert.notEqual(word('Kleine Scheidegg', { weather_code: 45, sunshine_duration: 3600 }), 'in', 'fog code in full sunshine is not a white-out')
      assert.equal(L.skyWord('Colmar', day('Colmar')), null)
      for (const p of Object.keys(L.LAYERS)) { assert.ok(F.FX_PLACES[p], p); const v = L.LAYERS[p].valley; if (v) assert.ok(F.FX_PLACES[v][2] < F.FX_PLACES[p][2] - 400, v); for (const l of [L.LAYERS[p].at, ...L.LAYERS[p].up]) assert.ok(L.LEVELS.includes(l)) }
    })
    t('snow painted by one run but unlikely in the ensemble does not close the view on its own', () => {
      const snow = { snowfall: 0.3, weather_code: 73, cloud_cover: 100, cloud_cover_700hPa: 44, cloud_cover_600hPa: 46, sunshine_duration: 0 }
      const maybe = day('Gornergrat', { ...snow, precipitation_probability: 18 }), sure = day('Gornergrat', { ...snow, precipitation_probability: 70 })
      assert.ok(W.viewScore(maybe) >= W.viewScore(sure) + 15); assert.equal(maybe.day.wet, 0); assert.ok(maybe.code < 45); assert.equal(sure.day.wet, 8); assert.equal(L.skyWord('Gornergrat', sure), 'snow'); assert.notEqual(L.skyWord('Gornergrat', maybe), 'snow')
    })
    t('missing layers, sunshine or hours degrade quietly', () => {
      const none = Object.fromEntries([...L.LEVELS.map((l) => [`cloud_cover_${l}hPa`, null])])
      assert.equal(L.skyWord('Mürren', day('Mürren', { ...none, cloud_cover_low: 90, cloud_cover: 90 })), 'low'); assert.ok(W.viewScore(day('Gornergrat', { ...none, cloud_cover_low: 90, cloud_cover: 90 })) > 85)
      const r = raw(); delete r.sunshine_duration; for (const k of Object.keys(r)) if (/low|mid|high|hPa|snowfall/.test(k)) delete r[k]
      const got = W.readForecast([{ daily: { time: [DATE], temperature_2m_max: [1], temperature_2m_min: [-4], sunshine_duration: [27000] }, hourly: r }], ['Bern'])
      assert.ok(got.fx.Bern[DATE].sun >= 6.8, 'the total of the day is spread over the hours with sun'); assert.equal(W.isDaylight({ fx: got.fx }), true); assert.ok(!/NaN|null/.test(JSON.stringify(got)))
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
      assert.equal(W.trend(b(10 * H), 'Mürren', DATE, [], 'day'), null); assert.equal(W.trend(b(10 * H), 'Mürren', DATE, [snap(8 * H, 50)], 'day'), null, 'too recent')
      assert.deepEqual(W.trend(b(10 * H), 'Mürren', DATE, [snap(1 * H, 60), snap(5 * H, 90), snap(9 * H, 10)], 'day'), { by: 10, since: 5 * H, swing: 40 })
      assert.equal(W.trend(board, 'Mürren', DATE, [snap(-9 * H, 50)], 'day'), null, 'whole-day numbers are not comparable')
      assert.match(K.trendTh({ by: 10, since: Date.UTC(2026, 11, 22, 15, 58), swing: 40 }), /ดีขึ้น 10 จากพยากรณ์ 22 ธ\.ค\. 22:58.*แกว่ง/); assert.match(K.trendTh({ by: -2, since: 0, swing: 2 }), /ใกล้เคียง/); assert.equal(K.trendTh(null), '')
      let log = []; for (let h = 0; h < 150; h++) log = W.addSnap(log, snap(h * H, h)); assert.equal(log.length, 40); assert.ok(log.every((x, i) => !i || x.at - log[i - 1].at >= 3 * H))
    })
    {
      const A = await load('lib/arrive'), P = await load('data/pass'), LP = await load('lib/pass'), G = await load('lib/geo'), E2 = await load('lib/engine'), Act = await load('data/activities')
      const days_ = daysFor(false), ev = (d) => E2.timedEvents(d, { planB: {}, adjust: {} })
      t('every walk says how we get to its first stop, and the last vehicle stops there or a hop fills the gap', () => {
        for (const swap of [false, true]) for (const d of daysFor(swap)) for (const w of d.walks) {
          const a = A.arrivalOf(ev(d), w.id); assert.ok(a, w.id); assert.ok(a.legs.length || a.before, w.id)
          const tags = A.arriveTags(a); assert.ok(tags.start, w.id); assert.ok(!/undefined/.test(JSON.stringify([a.legs, tags])), w.id)
          for (let i = 1; i < a.legs.length; i++) if (a.legs[i].dep) assert.ok(a.legs[i].dep >= a.legs[i - 1].arr, w.id)
          if (a.hop) { const [p, q] = [a.hop.pts[0], a.hop.pts.at(-1)]; assert.ok(G.distance({ lat: p[0], lng: p[1] }, a.hop.at) < 5); assert.ok(G.distance({ lat: q[0], lng: q[1] }, w.stops[0]) < 5, w.id) }
        }
      })
      t('Mürren starts at the cable car, Lauterbrunnen at the way down, Bern in the evening at the train', () => {
        const m = A.arrivalOf(ev(days_[0]), 'murren'); assert.deepEqual(m.legs.map((l) => l.arr).at(-1), '12:24')
        const l = A.arrivalOf(ev(days_[0]), 'lauterbrunnen'); assert.equal(l.legs.at(-1).arr, '15:17')
        const n = A.arrivalOf(ev(days_[0]), 'bern-night'); assert.equal(n.legs.at(-1).arr, '17:56'); assert.ok(n.hop && n.hop.by === 'walk')
        const i = A.arrivalOf(ev(days_[5]), 'iseltwald'); assert.deepEqual(i.legs.map((l) => [l.kind, l.dep, l.arr]), [['bus', '08:57', '09:21']])
        const up = A.arrivalOf(ev(days_[0]), 'allmendhubel'); assert.equal(up.legs.length, 1); assert.equal(up.legs[0].kind, 'lift'); assert.equal(up.before.id, 'murren')
        assert.equal(A.arrivalOf(ev(days_[1]), 'riedweg').legs.length, 0); assert.ok(A.arrivalOf(ev(days_[1]), 'riedweg').before.m < 5)
      })
      t('the pass has a sign on every ride, place and activity', () => {
        const all = days_.flatMap(ev), by = (id) => LP.eventPass(all.find((e) => e.id === id))
        for (const e of all) if (e.depart && e.kind !== 'flight') { const k = LP.eventPass(e); assert.ok(P.PASS_TH[k], e.id); assert.ok(LP.passNote(e.id, k), e.id) }
        assert.deepEqual(['d1-ti', 'd2-t3', 'd3-t1', 'd3-t2', 'd3-t3', 'd3-taxi1', 'd4-lift', 'd5-t2', 'd5-t3', 'd5-t4', 'd1-blm', 'd1-allmendhubel', 'd6-t3', 'd7-air'].map(by), ['free', 'half', 'free', 'none', 'part', 'none', 'half', 'quarter', 'quarter', 'free', 'free', 'half', 'free', 'free'])
        for (const d of days_) for (const w of d.walks) assert.ok(P.PLACE_PASS[w.id], w.id)
        for (const a of Object.values(Act.ACTIVITIES).flat()) assert.ok(P.ACTIVITY_PASS[a.name], a.name)
        for (const k of Object.keys(P.STOP_PASS)) { const [id, i] = k.split(':'); assert.ok(walkById(id).walk.stops[+i], k) }
        for (const d of days_) assert.equal(!!P.DAY_PAY[d.cid], ev(d).some((e) => { const k = LP.eventPass(e); return k && k !== 'free' }) || d.walks.some((w) => ['blausee', 'iseltwald'].includes(w.id)), 'day ' + d.n)
      })
      t('the towns in reserve are rated like the others and belong to a backup plan', () => {
        const spare = R.REGIONS.filter((r) => r.spare); assert.deepEqual(spare.map((r) => r.name), ['Thun', 'Spiez', 'Niederhorn', 'Isenfluh · Sulwald', 'Männlichen', 'Grindelwald First', 'Schilthorn · Birg', 'Brienz'])
        for (const r of spare.filter((x) => x.kind === 'town')) { assert.equal(r.kind, 'town'); assert.equal(W.rate(r.fx, { hi: 5, lo: 1, code: 3, rain: 5, wind: 5, snow: 0, sun: 0, cloud: 100 }).tone, 'go'); assert.equal(K.fitOf(r, '2026-12-30', false, '2026-12-26'), 'easy') }
      })
    }
    t('the line between planning and trend sits after five days', () => {
      const from = (today) => F.FX_DATES.find((d) => K.isTrend(d, today)); assert.equal(from('2026-12-22'), '2026-12-28'); assert.equal(from('2026-12-25'), '2026-12-31'); assert.equal(from('2026-12-27'), undefined)
      assert.match(K.trust('2026-12-28', '2026-12-22'), /แนวโน้ม/); assert.match(K.trust('2026-12-27', '2026-12-22'), /คร่าว/); assert.match(K.trust('2026-12-27', '2026-12-25'), /เลือกวันได้/); assert.match(K.trust('2026-12-27', '2026-12-26'), /ตัดสินใจ/)
    })
    t('whole-day numbers that came with the app: sun outweighs cloud, and the picture is not the worst hour', () => {
      const f = (p, d) => F.FX_SAVED[p][d]
      assert.ok(W.viewScore({ hi: -11, lo: -17, code: 71, rain: 67, wind: 2, snow: 2, sun: 6.8, cloud: 99 }) >= 60, 'white but sunny'); assert.equal(F.usual(45, 0, 7.5, 19), 0); assert.equal(F.usual(45, 0, 1, 100), 45); assert.equal(W.scoreTone(W.viewScore(f('Mürren', '2026-12-31'))), 'stop')
      for (const p of Object.keys(F.FX_SAVED)) for (const d of F.FX_DATES) { const x = f(p, d); if (L.LAYERS[p] && W.scoreTone(W.viewScore(x)) === 'go') assert.ok(x.code < 45, `${p} ${d} code ${x.code} beside a good score`) }
    })
    const S = await load('lib/stay'), Store = await load('lib/store'), B = await load('lib/skybrief')
    /** a board from raw hours: everything clear except what is given per place and date */
    const boardOf = (over = {}, at = 0) => {
      const dates = F.FX_DATES, fx = {}, hours = {}
      for (const p of Object.keys(F.FX_PLACES)) { fx[p] = {}; hours[p] = {}; for (const d of dates) { const r = raw({ apparent_temperature: -6, wind_gusts_10m: 20, ...over[`${p}|${d}`] }); const x = L.daylight(p, r, DATE); fx[p][d] = { hi: 2, lo: -5, ...x.fx }; hours[p][d] = x.hours } }
      return { source: 'live', at, fx, hours }
    }
    t('our own hours come from the plan, or from the earliest arrival', () => {
      const is = (id, d, from, to, plan) => assert.deepEqual(S.stayOf(id, d), { from, to, plan })
      is('gornergrat', '2026-12-29', '10:29', '12:29', true); is('colmar', '2026-12-27', '10:30', '17:35', true)
      is('oeschinen', '2026-12-28', '12:00', '12:45', true); is('jungfrau', '2026-12-30', '11:47', '13:05', true); is('murren', '2026-12-26', '12:24', '14:50', true); is('iseltwald', '2026-12-31', '09:21', '10:43', true); is('isenfluh', '2026-12-31', '12:35', '14:38', true); is('luzern', '2027-01-01', '11:05', '13:55', true)
      is('jungfrau', '2026-12-28', '09:35', '16:00', false); is('interlaken', '2026-12-26', '11:00', '16:00', false); is('niederhorn', '2027-01-01', '09:00', '16:00', false)
      assert.deepEqual(S.stayHours({ from: '10:53', to: '13:15' }), [11, 12]); assert.deepEqual(S.stayHours({ from: '10:05', to: '13:15' }), [10, 11, 12]); assert.deepEqual(S.stayHours({ from: '10:34', to: '11:35' }), [10, 11]); assert.deepEqual(S.stayHours({ from: '10:30', to: '18:40' }), [10, 11, 12, 13, 14, 15, 16, 17, 18])
      for (const r of R.REGIONS) for (const d of F.FX_DATES) { const x = S.stayOf(r.id, d); if (x) { assert.ok(x.from < x.to, r.id + d); assert.ok(S.stayHours(x).every((h) => h >= 7 && h <= 20)) } if (K.fitOf(r, d, true) === 'plan') assert.equal(x.plan, true, r.id + d) }
    })
    const Hx = await load('lib/heights'), HD = await load('data/heights'), Sk = await load('data/skill'), St = await load('lib/stations'), { DAYS: ALLDAYS } = await load('data/index'), PLC = await load('data/places')
    t('cloud is read at the true height, not at the nearest level', () => {
      const cl = { 925: 100, 900: 100, 850: 100, 800: 0, 700: 0, 600: 0 }, hi = { 925: 780, 900: 1010, 850: 1500, 800: 2000, 700: 3050, 600: 4250 }
      const at = (m) => L.cloudAt(m, (l) => cl[l], (l) => hi[l])
      assert.equal(at(800), 100); assert.equal(at(1750), 50); assert.equal(at(2061), 0); assert.equal(at(300), 100); assert.equal(at(4478), 0)
      assert.equal(L.cloudAt(2000, (l) => (l === 700 ? 5 : undefined), () => undefined), null, 'one level is not enough')
      assert.equal(Math.round(L.cloudAt(1705, (l) => ({ 850: 0, 800: 100 })[l], () => undefined)), 50, 'usual heights stand in')
      assert.ok(L.sight(3089, 4478).every((z) => z > 3089 && z <= 4478)); assert.equal(L.damp(100), 100); assert.equal(L.damp(60), 0)
    })
    t('the figure for standing in cloud follows what the stations saw', () => {
      let last = -1; for (let n = 0; n <= 100; n += 5) { const p = L.cloudChance(n); assert.ok(p >= last && p % 5 === 0 && p <= 90, String(n)); last = p }
      assert.ok(L.cloudChance(10) <= 5); assert.ok(L.cloudChance(80) >= 80); assert.ok(L.cloudChance(0, 5) > L.cloudChance(0)); assert.ok(L.cloudChance(100, 5) < L.cloudChance(100))
    })
    /** one service: 24 hours of one date */
    const svc = (o = {}) => raw({ relative_humidity_2m: 40, precipitation: 0, cloud_cover: 0, sunshine_duration: 3600, ...Object.fromEntries(L.LEVELS.map((l) => [`cloud_cover_${l}hPa`, 0])), ...o })
    const HT = { 925: 780, 900: 1010, 850: 1500, 800: 2000, 700: 3050, 600: 4250 }
    const mainOf = (o = {}) => svc({ ...Object.fromEntries(Object.entries(HT).map(([l, m]) => [`geopotential_height_${l}hPa`, m])), ...o })
    const gray = { cloud_cover: 100, sunshine_duration: 0, relative_humidity_2m: 98 }
    t('the services are weighed by their record, and the ones that do not reach that far are left out', () => {
      const all = (o) => ({ ch: svc(o), de: svc(o), eu: svc(o), us: svc(o) })
      for (const ahead of [0, 1, 2, 3, 4, 6]) { assert.ok(L.openShare(all(), DATE, 11, ahead) >= 85, 'clear ' + ahead); assert.ok(L.openShare(all(gray), DATE, 11, ahead) <= 8, 'grey ' + ahead) }
      for (const m of ['ch', 'de', 'eu', 'us']) { assert.ok(L.openShare(all(), DATE, 11, 2, m) >= 75, m); assert.ok(L.openShare(all(gray), DATE, 11, 2, m) <= 10, m) }
      assert.ok(L.openShare({ ch: svc(gray), de: svc(), eu: svc() }, DATE, 11, 0) < L.openShare({ ch: svc(), de: svc(gray), eu: svc(gray) }, DATE, 11, 0), 'on the day the Swiss sunshine counts most')
      assert.ok(L.openShare({ de: svc(), eu: svc() }, DATE, 11, 5) > 80); assert.ok(L.openShare({ eu: svc() }, DATE, 11, 5) > 75); assert.equal(L.openShare({ us: svc() }, DATE, 11, 2), null, 'the weakest one never decides alone'); assert.equal(L.openShare({}, DATE, 11, 2), null)
      assert.equal(L.openShare(all(), '2027-01-01', 11, 2), null)
      for (const set of Sk.MIX) for (const [, x] of set.by) { const top = x.b + Object.values(x.w).reduce((a, w) => a + w, 0); assert.ok(top > 0.8 && top < 1.12, JSON.stringify(set.need) + top); for (const k of Object.keys(x.w)) assert.ok(set.need.includes(k.split('.')[0])) }
    })
    t('the same place, three heights: the valley can be white while the terrace is in the sun', () => {
      const base = (o) => L.hoursOf('Mürren', mainOf(o), DATE)
      const sea = { cloud_cover_925hPa: 100, cloud_cover_900hPa: 100, cloud_cover_850hPa: 0 }
      const dry = { ch: svc(sea), de: svc(sea), eu: svc(sea), us: svc(sea) }, wet = { ch: svc({ ...sea, relative_humidity_2m: 100 }) }
      const h = L.blend('Mürren', base(sea), DATE, { main: mainOf(sea), ...dry }, 2, { lauterbrunnen: wet, gimmelwald: dry, allmendhubel: dry, murren: dry })
      const noon = h.find((x) => x.t === '11:00'), [allm, mur, lau] = noon.r
      assert.ok(allm < 10 && mur < 10, `${allm} ${mur}`); assert.ok(lau > 90, String(lau)); assert.ok(noon.at < 10 && noon.up < 10 && noon.open > 80); assert.equal(noon.z.length, L.GRID.length); assert.ok(noon.z[0] > 90 && noon.z[4] < 10)
      // a lid at 1,900 m: the village sees out below it, the terrace is in it
      const lid = { cloud_cover_800hPa: 100, cloud_cover_850hPa: 0, cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, cloud_cover: 100, sunshine_duration: 0 }, damp = { ...lid, relative_humidity_2m: 99 }, ok = { ...lid, relative_humidity_2m: 70 }
      const four = (o) => ({ ch: svc(o), de: svc(o), eu: svc(o), us: svc(o) })
      const k = L.blend('Mürren', base(lid), DATE, { main: mainOf(lid), ...four(ok) }, 2, { allmendhubel: four(damp), murren: four(ok), lauterbrunnen: four(ok) }).find((x) => x.t === '11:00')
      assert.ok(k.r[0] > 80 && k.r[1] < 45 && k.r[2] < 20, k.r.join()); assert.ok(k.up > 90); assert.ok(W.viewScore({ hi: 0, lo: 0, ...L.condense([{ ...k, open: 90 }], [11]) }) <= 64, 'sun without summits is not a view')
      assert.ok(W.viewScore({ hi: 0, lo: 0, ...L.condense([{ ...k, open: 90, at: 80 }], [11]) }) <= 39)
      // snow that only one of four services sees does not count
      const one = L.blend('Mürren', L.hoursOf('Mürren', mainOf({ weather_code: 73, snowfall: 1, precipitation: 1, precipitation_probability: 80 }), DATE), DATE, { main: mainOf(), ...four({}), de: svc({ precipitation: 1 }) }, 2).find((x) => x.t === '11:00')
      assert.ok(!one.wet && one.code < 45 && one.shut < 20); const most = L.blend('Mürren', base({}), DATE, { main: mainOf(), ...four({ precipitation: 1 }) }, 2).find((x) => x.t === '11:00'); assert.ok(most.wet && most.code === 73 && most.shut >= 85)
      // a town keeps its hours and only learns about the sun
      const town = L.blend('Colmar', L.hoursOf('Colmar', mainOf(), DATE), DATE, { main: mainOf(), ...four({}) }, 2); assert.ok(town[4].open > 80); assert.equal(town[4].z, undefined)
    })
    t('cloud high above the summits takes the sun, not the view', () => {
      const four = (o) => ({ ch: svc(o), de: svc(o), eu: svc(o), us: svc(o) }), veil = { cloud_cover: 100, sunshine_duration: 0, weather_code: 3 }
      const score = (o, only) => W.viewScore({ hi: 0, lo: 0, wind: 10, ...L.condense(L.blend('Gornergrat', L.hoursOf('Gornergrat', mainOf(o), DATE), DATE, { main: mainOf(o), ...four(o) }, 2, {}, only), [10, 11, 12]) })
      const wrapped = { ...veil, ...Object.fromEntries(L.LEVELS.map((l) => [`cloud_cover_${l}hPa`, 100])) }
      const [high, shut, clear] = [score(veil), score(wrapped), score({})]
      assert.ok(high >= 40 && high <= 64, 'worth a trip, never a promise: ' + high); assert.ok(shut < 20, String(shut)); assert.ok(clear >= 90, String(clear))
      for (const m of ['ch', 'de', 'eu', 'us']) assert.ok(score({}, m) > score(veil, m) && score({ ...veil, cloud_cover_low: 0, cloud_cover_mid: 0 }, m) > score({ ...wrapped, cloud_cover_low: 100, cloud_cover_mid: 100 }, m), m)
      const fx = { hi: 0, lo: 0, wind: 10, ...L.condense(L.blend('Gornergrat', L.hoursOf('Gornergrat', mainOf(veil), DATE), DATE, { main: mainOf(veil), ...four(veil) }, 2), [10, 11, 12]) }; assert.equal(L.skyWord('Gornergrat', fx), 'high')
    })
    const Vz = await load('lib/visibility'), Pk = await load('data/peaks'), Gg = await load('lib/geo')
    t('how far one can see: snow, haze and rain, and whether the summit is within reach', () => {
      const r = (o) => Vz.reach({ rh: 50, mm: 0, snow: false, m: 2000, ...o })
      assert.equal(r(), Vz.FAR); assert.ok(r({ rh: 98 }) < 25 && r({ rh: 98 }) > 5); assert.ok(r({ rh: 97, m: 500 }) < 8); assert.ok(r({ rh: 60, m: 500 }) >= 20)
      const snow = [0.1, 0.3, 1, 2, 4].map((mm) => r({ mm, snow: true })); assert.ok(snow[0] < 8 && snow[0] > 3, String(snow)); assert.ok(snow[2] >= 0.8 && snow[2] <= 1.3, String(snow)); assert.ok(snow[4] < 0.5, String(snow))
      snow.forEach((v, i) => i && assert.ok(v < snow[i - 1])); assert.ok(r({ mm: 1 }) > 5 * r({ mm: 1, snow: true }), 'a millimetre of rain hides far less than a millimetre of snow')
      for (let h = 1; h <= 100; h++) assert.ok(r({ rh: h }) <= r({ rh: h - 1 }))
      for (const [p, x] of Object.entries(Vz.LOOK)) { const [a, b] = F.FX_PLACES[p], [c, d] = Pk.PEAKS[x.name]; assert.ok(Math.abs(Gg.distance({ lat: a, lng: b }, { lat: c, lng: d }) / 1000 - x.km) < 0.6, p) }
      assert.equal(Vz.shows(5, 5), 0); assert.equal(Vz.shows(12, 5), 100); assert.equal(Vz.shows(60, 24), 100); for (const v of [0.1, 0.6, 2, 7, 20, 60]) { assert.ok(Vz.farTh(v)); assert.ok(Vz.farShort(v)) }
      const four = (o) => ({ ch: svc(o), de: svc(o), eu: svc(o), us: svc({ ...o, visibility: 24140 }) })
      const day = (o) => { const h = L.blend('Gornergrat', L.hoursOf('Gornergrat', mainOf(o), DATE), DATE, { main: mainOf(o), ...four(o) }, 2); return { hi: 0, lo: 0, wind: 10, ...L.condense(h, [10, 11, 12]) } }
      const fine = day({}), snowy = day({ precipitation: 1, snowfall: 1, weather_code: 73, relative_humidity_2m: 92 })
      assert.equal(fine.day.vis, Vz.FAR); assert.equal(fine.day.see, 100); assert.equal(fine.day.us, 24.1); assert.ok(snowy.day.vis < 1.3 && snowy.day.see === 0)
      assert.ok(W.viewScore({ ...fine, day: { ...fine.day, see: 0 } }) <= 25, 'sun means nothing when snow hides the summit'); assert.equal(W.viewScore({ ...fine, day: { ...fine.day, see: undefined } }), W.viewScore(fine), 'never lifts a score, and old numbers still work')
      const town = L.condense(L.blend('Colmar', L.hoursOf('Colmar', mainOf(), DATE), DATE, { main: mainOf(), ...four({}) }, 2), [10, 11, 12]).day; assert.ok(town.vis > 10); assert.equal(town.see, undefined)
    })
    t('the score has no steps: one point of forecast never moves it by a colour', () => {
      const base = { open: 90, veil: 0, at: 0, up: 0, see: 100 }, sc = (o) => W.viewScore({ hi: 0, lo: 0, wind: 10, day: { ...base, ...o } })
      for (const v of [0, 8, 15, 25]) for (let i = 1; i <= 100; i++) assert.ok(Math.abs(sc({ open: i, veil: v }) - sc({ open: i - 1, veil: v })) <= 3, `open ${i} veil ${v}`)
      for (const k of ['at', 'up', 'see']) for (const open of [50, 75, 100]) for (let i = 1; i <= 100; i++) assert.ok(Math.abs(sc({ [k]: i, open }) - sc({ [k]: i - 1, open })) <= 3, `${k} ${i}`)
      // the old limits still hold where they were set
      assert.equal(sc({ at: 70, open: 100 }), 39); assert.ok(sc({ up: 80, open: 100 }) <= 64); assert.ok(sc({ open: 64, veil: 30 }) <= 64); assert.equal(sc({ open: 65 }), 65)
      for (let i = 1; i <= 100; i++) { assert.ok(sc({ open: i }) >= sc({ open: i - 1 })); assert.ok(sc({ at: i }) <= sc({ at: i - 1 })) }
    })
    {
      // the service, with one model or another not answering
      const all = (o) => { const parts = F.FX_DATES.map((d) => { const r = o(); return { ...r, time: r.time.map((x) => x.replace(DATE, d)) } }); return Object.fromEntries(Object.keys(parts[0]).map((k) => [k, parts.flatMap((p) => p[k])])) }
      const hourly = all(() => mainOf()), daily = { time: F.FX_DATES, temperature_2m_max: F.FX_DATES.map(() => 1), temperature_2m_min: F.FX_DATES.map(() => -4) }
      const real = globalThis.fetch, asked = []; let down = {}
      globalThis.fetch = async (u) => { const q = new URL(u).searchParams, m = q.get('models') ?? 'main', k = m.startsWith('meteoswiss') ? 'ch' : m.startsWith('icon') || m.startsWith('dwd') ? 'de' : m.startsWith('ecmwf') ? 'eu' : m === 'main' ? 'main' : 'us'; asked.push([k, q.get('hourly')]); if (down[k]-- > 0) throw new Error('lost'); return new Response(JSON.stringify(q.get('latitude').split(',').map(() => ({ daily, hourly })))) }
      const first = await W.loadForecast(true), calls1 = asked.map((x) => x[0]).sort().join()
      down = { de: 1 }; asked.length = 0; const again = await W.loadForecast(true), calls2 = asked.map((x) => x[0])
      down = { de: 9 }; const kept = await W.loadForecast(true), before = again.at
      const bare = { ...again, lost: undefined }
      globalThis.fetch = real
      t('a weather service that does not answer never changes the score in silence', () => {
        assert.equal(calls1, 'ch,de,eu,main,us'); assert.equal(first.source, 'live'); assert.equal(first.v, W.VERSION); assert.ok(!first.lost && !first.error); assert.deepEqual(Object.keys(first.models.by).sort(), ['ch', 'de', 'eu', 'us'])
        assert.equal(calls2.filter((x) => x === 'de').length, 2, 'asked once more'); assert.equal(calls2.filter((x) => x === 'eu').length, 1); assert.ok(!again.lost)
        assert.equal(kept.at, before, 'the complete set stays'); assert.match(kept.error, /เยอรมนี/)
        assert.equal(W.keepsOld(bare, ['de'], before + 3600_000), true); assert.equal(W.keepsOld(bare, [], before), false); assert.equal(W.keepsOld(bare, ['de'], before + 20 * 3600_000), false); assert.equal(W.keepsOld({ ...bare, v: 5 }, ['de'], before), false); assert.equal(W.keepsOld({ ...bare, lost: ['ch'] }, ['de'], before), false)
      })
    }
    const En = await load('lib/ensemble'), Sp = await load('lib/skyplan')
    t('old numbers are marked, and temperatures are those of our own hours', () => {
      const now = Date.UTC(2026, 11, 25, 6), b = (o) => ({ source: 'saved', v: W.VERSION, at: now - 3600_000, fx: {}, ...o })
      assert.equal(W.isOld(b({}), now), false); assert.equal(W.isOld(b({ at: now - 13 * 3600_000 }), now), true); assert.equal(W.isOld(b({ v: 5 }), now), true); assert.equal(W.isOld(b({ source: 'bundled' }), now), true)
      assert.equal(W.ageTh(b({ at: now - 50 * 3600_000 }), now), '2 วัน')
      const h = (t, temp, feel) => ({ t, temp, feel, code: 0, cloud: 0, wind: 5, sun: 60, pop: 0 })
      const d = { hi: 9, lo: -20, ...L.condense([h('09:00', -12, -20), h('10:00', -9, -17), h('11:00', -8, -15), h('12:00', 1, 0)], [10, 11]) }
      assert.deepEqual(W.temps(d), { lo: -9, hi: -8, feel: -17, own: true }); assert.equal(W.tempTh(d), '-9° ถึง -8°'); assert.equal(W.tempTh({ ...d, day: undefined }), '-20° ถึง 9°')
    })
    t('the Swiss view stands on its own, and agreement counts who has a say', () => {
      const of = (levels) => { const raws = { main: mainOf(), ch: svc({}), de: svc({ cloud_cover_800hPa: levels, cloud_cover_700hPa: levels, cloud_cover_600hPa: levels }), eu: svc({ cloud_cover_800hPa: levels, cloud_cover_700hPa: levels, cloud_cover_600hPa: levels }) }; return L.blend('Gornergrat', L.hoursOf('Gornergrat', raws.ch, DATE, true), DATE, raws, 1, {}, 'ch').map((x) => [x.at, x.up]) }
      assert.deepEqual(of(0), of(100), 'other services change nothing')
      const v = (ns, agree) => ({ list: ['ch', 'de', 'eu', 'us'].map((id, i) => ({ id, n: ns[i], vote: id !== 'us' })), agree, spread: 0, range: [0, 0] })
      assert.equal(W.agreeTh(v([90, 90, 90, 90], 'same')), 'ทั้ง 3 เจ้าเห็นตรงกัน'); assert.match(W.agreeTh(v([null, 90, 90, 90], 'same')), /2 เจ้าที่ทำนายถึงเห็นตรงกัน อีก 1/)
      assert.equal(Sp.sureness(v([90, 90, 90, 90], 'same'), '2026-12-27', '2026-12-26', null, 90), 'high'); assert.equal(Sp.sureness(v([null, 90, 90, 90], 'same'), '2026-12-27', '2026-12-26', null, 90), 'mid')
    })
    t('51 runs are counted for our own hours', () => {
      const time = Array.from({ length: 24 }, (_, i) => `2026-12-28T${String(i).padStart(2, '0')}:00`), hourly = { time }
      for (let i = 0; i <= 50; i++) { const k = i ? `_member${String(i).padStart(2, '0')}` : ''; hourly[`cloud_cover${k}`] = time.map((_, j) => (i < 30 ? (j < 9 ? 100 : 20) : 90)); hourly[`precipitation${k}`] = time.map((_, j) => (i >= 45 && j >= 11 ? 0.4 : 0)) }
      const r = En.readRuns(hourly, 0); assert.equal(r.cloud.length, 51); assert.equal(r.rain.length, 51)
      assert.deepEqual(En.spreadOf(r, '2026-12-28', [10, 11, 12], false), { n: 51, good: 30, wet: 6, mid: 15 }); assert.deepEqual(En.spreadOf(r, '2026-12-28', [10, 11, 12], true), { n: 51, good: 45, wet: 6, mid: 0 })
      assert.equal(En.spreadOf(r, '2026-12-29', [10], false), null, 'no data is not a clear sky')
    })
    t('every stop is judged at the time we are there', () => {
      const sea = { cloud_cover_925hPa: 100, cloud_cover_900hPa: 100, cloud_cover_850hPa: 20 }, D31 = '2026-12-26'
      const sh = (r) => ({ ...r, time: r.time.map((x) => x.replace(DATE, D31)) }), s4 = (o) => sh(svc(o))
      const daily = { time: [D31], temperature_2m_max: [1], temperature_2m_min: [-4] }
      const names = Object.keys(F.FX_PLACES), pts = [...names, ...HD.RUNGS.map((g) => g.id)]
      const model = (o, val) => Object.fromEntries(pts.map((p) => [p, s4({ ...o, ...(p === 'Lauterbrunnen' ? { relative_humidity_2m: 100 } : {}), ...val })]))
      const others = { ch: model(sea), de: model(sea), eu: model(sea), us: model(sea) }
      const got = W.readForecast(names.map(() => ({ daily, hourly: sh(mainOf(sea)) })), names, others, '2026-12-24')
      const b = { source: 'live', at: 0, v: 5, ...got }, c = Hx.climbOf(b, 'Mürren', D31, '2026-12-24')
      assert.deepEqual(c.steps.map((x) => x.g.id), ['allmendhubel', 'murren', 'lauterbrunnen']); assert.equal(c.steps[2].time, '15:17–16:20'); assert.ok(c.steps[0].p <= 10 && c.steps[2].p >= 60, c.steps.map((x) => x.p).join()); assert.match(Hx.climbLine(c), /^ข้างล่างหมอก ข้างบนโปร่ง Allmendhubel กับ Mürren/)
      assert.equal(Hx.climbOf({ ...b, hours: undefined }, 'Mürren', D31, D31), null); assert.equal(Hx.climbOf(b, 'Colmar', D31, D31), null)
      assert.ok(W.viewScore(got.fx['Mürren'][D31]) >= 65); assert.ok(!/NaN|null,null/.test(JSON.stringify(got.fx)))
      assert.deepEqual(Hx.hoursIn('10:55', '13:00'), [11, 12]); assert.deepEqual(Hx.hoursIn('12:34', '13:15'), [12, 13]); assert.deepEqual(Hx.hoursIn('10:15', '10:20'), [10])
      const evs = ALLDAYS.flatMap((d) => d.events.map((e) => e.id)); for (const g of HD.RUNGS) assert.ok(evs.includes(g.ev), g.ev)
      for (const [p, lad] of Object.entries(HD.LADDER)) { assert.ok(F.FX_PLACES[p] && L.LAYERS[p], p); assert.ok(lad.top.m > lad.stand); assert.deepEqual([...lad.rungs].sort((x, y) => y.m - x.m), lad.rungs, p + ' highest first') }
      for (const r of R.REGIONS) { for (const s of HD.STATIONS_OF[r.id] ?? []) assert.ok(HD.STATIONS[s], s); assert.ok(r.cams?.length, r.id + ' has a camera') }
    })
    t('a mountain station tells cloud from dry air, also in the cold', () => {
      const head = 'station_abbr;reference_timestamp;tre200s0;ure200s0;fu3010z1;sre000z0', st = HD.STATIONS.gor
      const r = St.parseNow(st, [head, 'GOR;24.12.2026 10:00;-5.8;78;41.4;10', 'GOR;24.12.2026 10:10;-5.9;77;40;9', 'GOR;24.12.2026 10:20;;;;'].join('\n'))
      assert.equal(r.at, Date.UTC(2026, 11, 24, 10, 10)); assert.equal(r.sunHour, 19); assert.equal(St.nowOf(r), 'sun')
      assert.equal(St.nowOf({ ...r, sun: 0 }), 'clear'); assert.equal(St.nowOf({ ...r, sun: 0, rh: 100 }), 'cloud'); assert.equal(St.nowOf({ ...r, sun: 0, temp: -15, rh: 85 }), 'cloud', 'ice cloud reads below 90%'); assert.equal(St.nowOf({ ...r, sun: 0, temp: 2, rh: 85 }), 'clear')
      assert.equal(St.nowOf({ ...r, st: HD.STATIONS.int, sun: 0, temp: 3, rh: 98 }), 'maybe', 'damp valley air is not always fog'); assert.equal(St.parseNow(st, 'nonsense'), null); assert.equal(St.parseNow(st, head), null)
    })
    t('every camera link is https, and heights are known where we stand', () => {
      const P = PLC, ids = new Set(P.WEBCAMS.map((w) => w.id)); assert.equal(ids.size, P.WEBCAMS.length)
      for (const w of P.WEBCAMS) { assert.match(w.url, /^https:\/\//); if (w.tag) assert.match(w.tag, /^[a-z]+$/) }
      for (const d of ALLDAYS) for (const c of d.webcams) assert.ok(ids.has(c), c); for (const r of R.REGIONS) for (const c of r.cams ?? []) assert.ok(ids.has(c), c)
      assert.ok(ids.has('lauterbrunnen'))
    })
    t('the two ways of scoring differ exactly when the good hours are not ours', () => {
      const shut = (from, to) => ({ cloud_cover_700hPa: (h) => (h >= from && h < to ? 95 : 0), cloud_cover_600hPa: (h) => (h >= from && h < to ? 95 : 0), sunshine_duration: (h) => (h > from && h <= to ? 0 : h >= 9 && h <= 16 ? 3600 : 0) })
      const b = boardOf({ [`Gornergrat|2026-12-29`]: shut(10, 13) }), late = boardOf({ [`Gornergrat|2026-12-29`]: shut(13, 21) })
      const n = (d, basis) => W.rate('Gornergrat', W.fxFor(b, 'Gornergrat', d, basis)).n
      const m = (basis) => W.rate('Gornergrat', W.fxFor(late, 'Gornergrat', '2026-12-29', basis)).n
      assert.ok(m('stay') > 95); assert.ok(m('day') < 75, 'afternoon cloud after we have left')
      assert.ok(n('2026-12-29', 'stay') < 20); assert.ok(n('2026-12-29', 'day') > 65, 'cloud just while we are there')
      const o = K.optionsFor(b, '2026-12-29', true).find((x) => x.r.id === 'gornergrat'); assert.match(o.timing, /ช่วงดีสุด/); assert.equal(o.sky.id, 'in')
      assert.match(K.optionsFor(late, '2026-12-29', true).find((x) => x.r.id === 'gornergrat').timing, /ดีแล้ว/)
      Store.setSetting('skyBy', 'day'); assert.equal(W.basisNow(), 'day'); assert.equal(W.fxFor(b, 'Gornergrat', '2026-12-29').day.n, 8); assert.equal(K.optionsFor(b, '2026-12-29', true)[0].timing, null)
      Store.setSetting('skyBy', 'stay'); assert.equal(W.fxFor(b, 'Gornergrat', '2026-12-29').day.n, 3)
      assert.ok(W.hourScore('Gornergrat', b.hours.Gornergrat['2026-12-29'][5]) < 40); assert.ok(W.hourScore('Gornergrat', b.hours.Gornergrat['2026-12-29'][2]) > 90)
    })
    t('swap advice doubts Colmar too, and says so', () => {
      const pts = (g27, g28, c27, c28) => { const by = {}; ['ch', 'de', 'eu', 'us'].forEach((m, i) => { by[m] = { Gornergrat: { '2026-12-27': { stay: g27[i], day: g27[i] }, '2026-12-28': { stay: g28[i], day: g28[i] } }, Colmar: { '2026-12-27': { stay: c27[i], day: c27[i] }, '2026-12-28': { stay: c28[i], day: c28[i] } } } }); return { ...boardOf({ 'Gornergrat|2026-12-27': { cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, sunshine_duration: 0, weather_code: 73 } }), models: { at: 0, by } } }
      const [no, yes, dry] = [[20, 15, 20, 25], [85, 70, 85, 86], [96, 95, 96, 95]]
      const torn = W.swapAdvice(pts(no, yes, [96, 65, 29, 54], dry), false); assert.equal(torn.better, true); assert.equal(torn.sure, false); assert.match(torn.risk, /Colmar วันที่ 27 .*29–96.*ร่ม/)
      const calm = W.swapAdvice(pts(no, yes, dry, dry), false); assert.equal(calm.better, true); assert.equal(calm.sure, true); assert.equal(calm.risk, null)
      assert.match(K.verdict(K.optionsFor(pts(no, yes, [96, 65, 29, 54], dry), '2026-12-27', false), torn).text, /เตรียมร่ม/)
    })
    t('two sources that disagree about the summit lower the confidence, a gap that changes nothing does not', () => {
      assert.equal(Vz.clash('Gornergrat', { vis: 60, us: 0.6 }), true); assert.equal(Vz.clash('Gornergrat', { vis: 60, us: 24.1 }), false); assert.equal(Vz.clash('Gornergrat', { vis: 4.6, us: 0.2 }), false); assert.equal(Vz.clash('Bern', { vis: 60, us: 0.1 }), false)
      const v = { list: ['ch', 'de', 'eu', 'us'].map((id) => ({ id, n: 90, vote: id !== 'us' })), agree: 'same', spread: 0, range: [90, 90] }
      assert.equal(K.sureness(v, DATE, '2026-12-27', null, 90, false), 'high'); assert.equal(K.sureness(v, DATE, '2026-12-27', null, 90, true), 'mid')
    })
    t('a round made of other services gives no arrow', () => {
      const H = 3600000, by = (ids) => ({ at: 0, by: Object.fromEntries(ids.map((i) => [i, {}])) }), b = { ...boardOf({}, 10 * H), models: by(['ch', 'de', 'eu', 'us']) }, snap = (m) => ({ at: H, m, n: { 'Mürren': { [DATE]: 10 } }, s: { 'Mürren': { [DATE]: 10 } } })
      assert.equal(W.trend(b, 'Mürren', DATE, [snap('ch,de,eu')], 'day'), null); assert.ok(W.trend(b, 'Mürren', DATE, [snap('ch,de,eu,us')], 'day').by > 6); assert.ok(W.trend(b, 'Mürren', DATE, [snap(undefined)], 'day').by > 6)
    })
    t('a town says how grey it is, a village says what a cloudy summit does not', () => {
      assert.match(K.townSky({ day: { open: 5 } }), /ฟ้าครึ้ม แดดราว 5%/); assert.equal(K.townSky({}), null)
      const b = boardOf({ 'Mürren|2026-12-31': { weather_code: 73, snowfall: 1, precipitation_probability: 90, cloud_cover_800hPa: 100, sunshine_duration: 0 } }); assert.match(K.villageTh(b, 'murren', '2026-12-31'), /^Mürren และ Lauterbrunnen: หิมะตก/); assert.match(K.villageTh(b, 'murren', '2026-12-30'), /สบาย/); assert.equal(K.villageTh(b, 'colmar', '2026-12-30'), null)
    })
    t('the mountains in reserve have a plan, cameras and a way back in time for the flight', () => {
      for (const id of ['isenfluh', 'maennlichen', 'first', 'schilthorn']) { const r = R.REGIONS.find((x) => x.id === id); assert.ok(r.cams.every((c) => WEBCAMS.some((w) => w.id === c)), id); assert.ok(PB.PLAN_B.find((p) => p.id === r.spare).applies.includes(5), id); assert.notEqual(K.fitOf(r, '2026-12-30', false), 'far'); assert.equal(K.fitOf(r, '2026-12-26', false), 'far') }
      for (const id of ['B7', 'B11']) { const st = PB.planStepsForDay(PB.PLAN_B.find((p) => p.id === id), 7); assert.equal(st.at(-1)[0], '14:04'); assert.ok(st.every((x, i) => !i || x[0] > st[i - 1][0]), id) }
    })
    t('fog over a town is said beside the score and never moves it', () => {
      const F_ = { weather_code: 45, sunshine_duration: 0, cloud_cover_low: 100, wind_speed_10m: 3 }
      const mk = (own, each, place = 'Colmar', up = -7) => ({ ...boardOf({ 'Mürren|2026-12-28': { temperature_2m: up }, [`${place}|2026-12-28`]: own }), models: { at: 0, by: Object.fromEntries(Object.entries(each).map(([id, o]) => [id, { [place]: W.readModel([{ hourly: { ...raw(o), time: raw(o).time.map((x) => x.replace(DATE, '2026-12-28')) } }], [place])[place] }])) } })
      const at = (b, place = 'Colmar') => { const f = W.fxFor(b, place, '2026-12-28', 'day'); return { f, r: W.rate(place, f) } }
      const dry = at(mk({}, { ch: {}, de: {}, eu: {} })), one = at(mk({}, { ch: {}, de: F_, eu: {} }))
      assert.equal(dry.r.mist, undefined); assert.equal(dry.r.th, 'เดินเมืองสบาย')
      assert.equal(one.r.mist, 'risk', 'one model is enough to warn'); assert.equal(one.r.th, 'เสี่ยงหมอก เช็กกล้องสด'); assert.equal(at(mk({}, { ch: F_, de: F_, eu: {} })).r.mist, 'fog'); assert.equal(one.r.n, dry.r.n, 'same number')
      assert.equal(at(mk({}, { eu: { cloud_cover_low: 95, sunshine_duration: 0, wind_speed_10m: 4 } })).r.mist, 'risk')
      assert.equal(at(mk({}, { eu: { cloud_cover_low: 95, sunshine_duration: 0, wind_speed_10m: 25 } })).r.mist, undefined, 'wind clears it')
      assert.equal(at(mk({}, { eu: { weather_code: 45, sunshine_duration: 3600 } })).r.mist, undefined, 'fog code in full sun')
      assert.equal(W.fxFor(mk(F_, { ch: F_ }, 'Gornergrat'), 'Gornergrat', '2026-12-28', 'day').mist, undefined, 'summits keep their own way')
      assert.equal(at(mk({}, {}, 'Colmar', 2)).r.mist, 'risk', 'warmer up at 1,600 m than in town, still air')
      assert.equal(W.townMist({ source: 'live', at: 0, fx: {} }, 'Colmar', '2026-12-28', [10, 11]), null)
    })
    t('models are read alike and compared in words', () => {
      const rows = (o) => W.readModel([{ hourly: { ...raw(o), precipitation: raw(o).snowfall } }], ['Gornergrat'])
      const one = { hourly: raw({ cloud_cover_mid: 100, cloud_cover_low: 100, sunshine_duration: 0 }) }; delete one.hourly.temperature_2m; delete one.hourly.cloud_cover; delete one.hourly.precipitation_probability
      const bad = W.readModel([one], ['Gornergrat']).Gornergrat[DATE], good = rows({}).Gornergrat[DATE]; assert.ok(bad.stay < 20 && bad.day < 20); assert.ok(good.stay > 90)
      const lowOnly = rows({ cloud_cover_low: 100 }).Gornergrat[DATE]; assert.ok(lowOnly.stay > 90, 'low cloud is below a 3,000 m viewpoint')
      const wet = W.readModel([{ hourly: { ...raw(), precipitation_probability: undefined, precipitation: Array.from({ length: 24 }, () => 0.5) } }], ['Colmar']).Colmar[DATE], dry = W.readModel([{ hourly: raw() }], ['Colmar']).Colmar[DATE]; assert.ok(wet.stay < 40 && dry.stay > 90)
      assert.deepEqual(rows({}).Gornergrat['2027-01-01'], undefined, 'past the reach of a model there is no number')
      const views = (...n) => W.modelViews({ ...board, models: { at: 0, by: Object.fromEntries(W.MODELS.map((m, i) => [m.id, n[i] == null ? {} : { Gornergrat: { [DATE]: { stay: n[i] } } }])) } }, 'Gornergrat', DATE, 'stay')
      assert.equal(views(90, 80, 70, 95).agree, 'same'); assert.equal(views(82, 76, 54, 28).agree, 'near', 'the American model has no vote on a summit'); assert.equal(views(90, 88, 85, 5).agree, 'same'); assert.deepEqual(views(90, 88, 85, 5).range, [85, 90]); assert.equal(views(82, 76, 28, 54).agree, 'split'); assert.equal(views(82, 50, 45, 60).agree, 'near'); assert.equal(views(null, 70, 60, null).agree, 'same'); assert.equal(views(null, null, 60, null), null); assert.equal(views(null, null, 60, 80).agree, 'one'); assert.equal(K.sureness(views(null, null, 90, 80), DATE, '2026-12-27', null), 'low'); assert.equal(W.modelViews(board, 'Gornergrat', DATE), null)
      const same = views(90, 90, 90, 90), split = views(90, 10, 90, 90)
      assert.equal(K.sureness(same, DATE, '2026-12-27', null), 'high'); assert.equal(K.sureness(same, DATE, '2026-12-23', null), 'mid'); assert.equal(K.sureness(same, DATE, '2026-12-20', null), 'low'); assert.equal(K.sureness(split, DATE, '2026-12-27', null), 'low'); assert.equal(K.sureness(same, DATE, '2026-12-27', { by: 0, since: 0, swing: 40 }), 'mid'); assert.equal(K.sureness(null, DATE, '2026-12-27', null), null)
    })
    t('a swap has to pay off on both days together', () => {
      const fog = { cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, sunshine_duration: 0, cloud_cover: 100 }, rain = { precipitation_probability: 95 }
      const good = W.swapAdvice(boardOf({ 'Gornergrat|2026-12-27': fog }), false); assert.equal(good.better, true); assert.ok(good.traded > good.plain)
      const costly = W.swapAdvice(boardOf({ 'Gornergrat|2026-12-27': { ...fog, cloud_cover_700hPa: 60, cloud_cover_600hPa: 60, sunshine_duration: 3600 }, 'Colmar|2026-12-27': rain }), false); assert.equal(costly.better, false, 'the summit gains less than Colmar loses')
      assert.equal(W.swapAdvice(boardOf({ 'Gornergrat|2026-12-27': fog }), true).better, false); assert.equal(W.swapAdvice(boardOf({ 'Gornergrat|2026-12-28': fog }), true).better, true)
      const b = boardOf({ 'Gornergrat|2026-12-27': fog }); b.models = { at: 0, by: { ch: { Gornergrat: { '2026-12-27': { stay: 10 } } }, eu: { Gornergrat: { '2026-12-27': { stay: 90 } } } } }
      const both = (n27, n28) => ({ ...boardOf({ 'Gornergrat|2026-12-27': fog }), models: { at: 0, by: Object.fromEntries(W.MODELS.map((m, i) => [m.id, { Gornergrat: { '2026-12-27': { stay: n27[i] }, '2026-12-28': { stay: n28[i] } } }])) } })
      const safe = both([95, 10, 87, 30], [92, 90, 88, 75]), sa = W.swapAdvice(safe, false), sv = K.verdict(K.optionsFor(safe, '2026-12-27', false), sa)
      assert.equal(sa.safer, true); assert.equal(sa.split, false); assert.match(sv.title, /วันที่ 28 ปลอดภัยกว่า/); assert.match(sv.text, /วันที่ 28 เปิด แต่วันที่ 27 ยังขัดกัน/); assert.match(K.verdict(K.optionsFor(safe, '2026-12-28', false), sa).title, /วันที่ 28 ปลอดภัยกว่า/)
      assert.match(sv.text, /^ทั้ง 3 โมเดลที่ใช้คิดคะแนนว่า/); const three = both([95, 10, 87, 30], [null, 100, 98, 97]); assert.match(K.verdict(K.optionsFor(three, '2026-12-27', false), W.swapAdvice(three, false)).text, /^2 โมเดลที่ทำนายไปถึงแล้วว่าวันที่ 28 เปิด/)
      assert.equal(W.swapAdvice(both([95, 10, 87, 30], [92, 20, 88, 75]), false).safer, false)
      assert.equal(W.sides(W.modelViews(safe, 'Gornergrat', '2026-12-27')), 'สวิส ยุโรป ว่าเปิด · เยอรมนี ว่าปิด')
      const v = K.verdict(K.optionsFor(b, '2026-12-27', false), W.swapAdvice(b, false)); assert.equal(v.tone, 'info'); assert.match(v.title, /ขัดกัน/); assert.equal(W.swapAdvice(b, false).sure, false)
    })
    t('no mountain within reach is not the same as clouded mountains', () => { const x = K.verdict(K.optionsFor(boardOf(), '2026-12-26', false)); assert.equal(x.tone, 'ok'); assert.doesNotMatch(x.text, /ปิด/) })
    t('once the 27th has begun nobody is told to swap', () => {
      const b = boardOf({ 'Gornergrat|2026-12-27': { cloud_cover_700hPa: 100, cloud_cover_600hPa: 100, sunshine_duration: 0 } })
      assert.equal(W.swapAdvice(b, false, '2026-12-26').better, true); assert.equal(W.swapAdvice(b, false, '2026-12-27').better, false); assert.equal(W.swapAdvice(b, false, '2026-12-28').better, false)
      const z = R.REGIONS[0]; assert.equal(K.fitOf(z, '2026-12-28', false, '2026-12-26'), 'swap'); assert.notEqual(K.fitOf(z, '2026-12-28', false, '2026-12-28'), 'swap'); assert.equal(K.fitOf(z, '2026-12-27', false, '2026-12-27'), 'plan')
    })
    t('history keeps every round for the way of scoring in use', () => {
      const H = 3600000, b = boardOf({}, 20 * H), g = (at, n, s) => ({ at, n: { 'Mürren': { [DATE]: n } }, ...(s != null && { s: { 'Mürren': { [DATE]: s } } }) })
      const list = [g(1 * H, 40), g(5 * H, 50, 60), g(10 * H, 70, 80)]
      assert.deepEqual(W.history(b, 'Mürren', DATE, list, 'day').map((x) => x.n), [40, 50, 70, 100]); assert.deepEqual(W.history(b, 'Mürren', DATE, list, 'stay').map((x) => x.n), [60, 80, 100]); assert.equal(W.trend(b, 'Mürren', DATE, list, 'stay').by, 20)
      assert.equal(K.streak([{ n: 40 }, { n: 50 }, { n: 70 }, { n: 100 }]), 'ดีขึ้นต่อเนื่อง 3 รอบ'); assert.equal(K.streak([{ n: 90 }, { n: 95 }, { n: 60 }, { n: 20 }]), 'แย่ลงต่อเนื่อง 2 รอบ'); assert.equal(K.streak([{ n: 1 }, { n: 2 }]), ''); assert.equal(K.streak([]), '')
    })
    t('a download with holes keeps the older numbers in them', () => {
      const old = boardOf({}, 1), got = { fx: { Bern: {} }, hours: { Bern: {} } }; W.keepOld(got, old)
      assert.deepEqual(got.fx.Bern, old.fx.Bern); assert.equal(Object.keys(got.fx).length, Object.keys(F.FX_PLACES).length); assert.ok(got.hours.Colmar[DATE].length > 10)
    })
    t('the briefing says something true and complete for every day in both orders', () => {
      const bad = Object.fromEntries(Object.keys(F.FX_PLACES).flatMap((p) => F.FX_DATES.map((d) => [`${p}|${d}`, { snowfall: 1, weather_code: 73, cloud_cover: 100, cloud_cover_700hPa: 100, cloud_cover_800hPa: 100, cloud_cover_600hPa: 100, cloud_cover_900hPa: 100, precipitation_probability: 95, sunshine_duration: 0, apparent_temperature: -19, wind_gusts_10m: 72 }])))
      for (const b of [boardOf(), boardOf(bad), board]) for (const swap of [false, true]) for (const d of daysFor(swap)) {
        if (b === board && !F.FX_SAVED[R.REGIONS.find((r) => r.cid === d.cid).fx]) { assert.equal(B.skyBrief(b, d, swap, '2026-12-25'), null); continue }
        const x = B.skyBrief(b, d, swap, '2026-12-25'); assert.ok(x && x.title && x.sky && x.wear && x.photo && x.say, d.date)
        assert.ok(!/undefined|NaN|null|Infinity/.test(JSON.stringify(x)), JSON.stringify(x)); assert.ok(!/[°–]/.test(x.say))
      }
      const now_ = (b) => ({ ...b, v: W.VERSION, at: Date.now() }), calm = B.skyBrief(now_(boardOf()), daysFor(true)[3], true, '2026-12-29'), storm = B.skyBrief(now_(boardOf(bad)), daysFor(true)[3], true, '2026-12-29')
      assert.equal(calm.tone, 'ok'); assert.match(B.skyBrief(boardOf(), daysFor(false)[1], false, '2026-12-27').title, /เก่า/); assert.match(calm.sky, /10:29–12:29/); assert.match(calm.photo, /70–200/); assert.match(calm.photo, /Riedweg/); assert.doesNotMatch(calm.wear, /ลมกระโชก/)
      assert.match(storm.wear, /4 ชั้น.*ลมกระโชกถึง 72.*คุณแม่/); assert.match(storm.photo, /หิมะ/); assert.doesNotMatch(storm.photo, /Riedweg/)
    })
  }
  {
    const { NEAR, TOWNS } = await load('data/near'); const { DAY_RIDES, LAST_RIDES } = await load('data/lastrides')
    const N = await load('lib/near'); const Ho = await load('lib/home'); const He = await load('lib/here'); const A = await load('lib/ask'); const G = await load('lib/geo'); const St = await load('lib/store'); const { daysFor } = await load('lib/days'); const { stayById } = await load('data/places')
    const clean = { done: {}, board: {}, planB: {}, adjust: {}, luggage: [], swap23: false, settings: { gps: false } }
    t('saved places: real towns, unique, close to their town', () => {
      assert.equal(new Set(NEAR.map((x) => x.id)).size, NEAR.length)
      for (const x of NEAR) { const w = TOWNS.find((y) => y.id === x.town); assert(w, x.id); assert(G.distance(x, w) < 2600, `${x.id} ${Math.round(G.distance(x, w))}`); assert(x.kinds.length && x.note, x.id); assert(!/·\s*$|undefined/.test(x.note)) }
      for (const w of TOWNS) if (w.id !== 'iseltwald') assert(NEAR.some((x) => x.town === w.id && x.kinds.includes('wc')), `no toilet in ${w.id}`)
      for (const x of NEAR) if (x.open) assert(x.open[0] < x.open[1], x.id)
    })
    t('saved rides: forward in time, in order, to where we sleep', () => {
      for (const [date, m] of Object.entries(DAY_RIDES)) for (const [stop, rows] of Object.entries(m)) for (const [to, , , times] of rows) {
        const list = times.split(' ').map((x) => x.split('-')); assert(to && list.every(([a, b]) => /^\d\d:\d\d$/.test(a) && /^\d\d:\d\d$/.test(b) && a < b), `${date} ${stop}`)
        assert.deepEqual(list.map((x) => x[0]), list.map((x) => x[0]).slice().sort(), `${date} ${stop}`)
      }
      for (const [date, m] of Object.entries(LAST_RIDES)) for (const stop of Object.keys(m)) { const r = Ho.lastRides(date, stop); assert(r.length && r.every((x, i) => x.arr > x.dep && x.arr - x.dep < 5 * 3600000 && (!i || x.dep > r[i - 1].dep)), `${date} ${stop}`) }
    })
    t('the way home: every hour of every day gives a way', () => {
      for (const swap of [true]) for (const d of daysFor(swap)) for (let h = 8; h <= 23; h++) {
        const now = zEpoch(d.date, `${String(h).padStart(2, '0')}:10`), here = He.resolveHere({ day: d, now, fix: null, pick: null, st: clean })
        assert(here, `${d.date} ${h}`); const p = Ho.homePlan(d, here.at, now, clean)
        assert(p.goal === ((d.cid ?? d.n) === 7 ? 'airport' : 'stay')); assert(p.saved.every((r) => r.dep >= p.ready))
        if (h >= 10 && h <= 20 && !p.walk?.best && p.from !== p.first && !(p.goal === 'airport' && h > 14)) assert(p.saved.length || ['Bern', 'Spiez', 'Arth-Goldau', 'Basel SBB', 'Blausee BE', 'Interlaken Ost'].includes(p.from), `${d.date} ${h} ${p.from}>${p.first}`)
      }
    })
    const LL = await load('lib/liftlive')
    t('the cable car: open, shut, and never open by guess', () => {
      const sec = (cls, boxes) => `<div class="elementor-element elementor-element-1 ${cls} e-flex e-con e-parent" data-id="1">` + boxes.map(([f, n]) => `<figure class="elementor-image-box-img"><img decoding="async" class="x wp-image-1" height="6" src="https://isenfluh.ch/wp-content/uploads/2025/08/${f}-scaled-e17-768x631.jpg" srcset="a"/></figure><div class="elementor-image-box-content"><h3 class="elementor-image-box-title">${n}</h3></div>`).join('') + '</div>'
      const old = sec('elementor-hidden-desktop elementor-hidden-tablet elementor-hidden-mobile', [['6', 'Luftseilbahn Isenfluh-Sulwald']])
      const page = (c, x = '') => old + x + sec('', [[c, 'Luftseilbahn Isenfluh-Sulwald'], ['1', 'Sulwald Stübli '], ['8', 'Sulwald - Isenfluh'], ['4', 'Sulwald - Isenfluh']])
      const now = LL.readLift(page('6'), '2026-12-22T10:06:37', 5); assert.deepEqual([now.cable, now.stubli, now.sledge, now.notice, now.edited], ['open', 'open', 'closed', undefined, Date.UTC(2026, 11, 22, 10, 6, 37)])
      assert.equal(LL.readLift(page('5'), undefined, 0).cable, 'closed', 'a hidden section does not count'); assert.equal(LL.readLift(page('9'), undefined, 0).cable, 'unknown'); assert.equal(LL.readLift('', undefined, 0).cable, 'unknown')
      const info = (cls) => `<div class="elementor-element elementor-element-2 ${cls} e-con e-parent"><h2 class="elementor-heading-title x">Betriebsinformation</h2><h2 class="elementor-heading-title x">Bahn wegen Sturm eingestellt</h2></div>`
      assert.equal(LL.readLift(page('6', info('')), undefined, 0).notice, 'Bahn wegen Sturm eingestellt'); assert.equal(LL.readLift(page('6', info('elementor-hidden-mobile')), undefined, 0).notice, undefined)
      const bd = { source: 'live', at: 0, fx: {}, hours: { Sulwald: { '2026-12-31': [{ h: 14, gust: 71 }].map((x) => ({ ...x, t: '14:00' })) } } }; assert.equal(LL.gustAt(bd, '2026-12-31', 13 * 3600_000), null, 'old wind is no wind'); assert.equal(LL.gustAt({ ...bd, source: 'bundled' }, '2026-12-31', 0), null)
      const say = (c, g, n) => LL.sayLift({ cable: c, sledge: 'closed', stubli: 'open', edited: null, at: 0, ...(n && { notice: n }) }, g).tone
      assert.deepEqual([say('open', 30), say('open', 75), say('closed', 10), say('unknown', 10), say('open', 10, 'x'), LL.sayLift(null, null).tone], ['ok', 'warn', 'stop', 'none', 'warn', 'none'])
    })
    t('the way home: bags, lockers and the last ride', () => {
      const d6 = daysFor(false)[5], d1 = daysFor(false)[0], d7 = daysFor(false)[6], town = (id) => TOWNS.find((x) => x.id === id), at = (hm, d = d6) => zEpoch(d.date, hm)
      // New Year's Eve: the bags stay in the room, so it is straight home
      let p = Ho.homePlan(d6, town('thun'), at('15:30'), clean); assert(!p.bag); assert.equal(p.to, 'Interlaken West'); assert.equal(p.saved[0].depHM, '16:24')
      // day 1: the bags wait at the flat in Bern, where we are going anyway
      p = Ho.homePlan(d1, town('murren'), at('13:00', d1), clean); assert.equal(p.to, 'Bern'); assert.equal(p.last.at(-1).depHM, '22:39')
      p = Ho.homePlan(d1, town('lauterbrunnen'), at('15:30', d1), clean); assert.equal(p.bag.town.id, 'bern'); assert(p.bag.sure)
      // last day: from the lake to the bags, then the airport
      p = Ho.homePlan(d7, town('luzern'), at('13:00', d7), clean); assert.equal(p.goal, 'airport'); assert(p.bag.sure); assert.equal(p.bag.town.id, 'luzern')
      p = Ho.homePlan(d6, town('isenfluh'), at('15:55'), clean); assert.equal(p.to, 'Interlaken West'); assert.equal(p.saved[0].depHM, '16:13')
      p = Ho.homePlan(d7, town('luzern'), at('15:22', d7), clean); assert.equal(p.to, 'Zürich Flughafen'); assert.equal(p.saved.find((r) => !r.to)?.depHM ?? '', '15:35')
      p = Ho.homePlan(d7, town('west'), at('13:35', d7), { ...clean, planB: { 7: 'B14' } }); assert.equal(p.saved.find((r) => !r.to).depHM, '14:04'); assert.equal(p.to, 'Zürich Flughafen')
      const mine = { ...clean, luggage: [{ id: 'a', ts: 1, place: 'Bern ที่พัก', locker: '1', code: '', until: '', note: '', collected: true }] }
      assert(!Ho.homePlan(d1, town('murren'), at('13:00', d1), mine).bag)
      const d2 = daysFor(true)[3]; const zp = Ho.homePlan(d2, town('gornergrat'), zEpoch(d2.date, '12:40'), clean); assert.equal(zp.to, 'Interlaken West'); assert.equal(zp.bag.town.id, 'zermatt')
      const o3 = daysFor(true)[2], op = Ho.homePlan(o3, town('blausee'), zEpoch(o3.date, '17:30'), clean); assert.equal(op.to, 'Bern'); assert(!op.bag); assert.equal(op.saved[0].arrHM, '19:22')
      assert.equal(Ho.homePlan(daysFor(true)[1], town('colmar'), zEpoch('2026-12-27', '17:00'), clean).last.at(-1).depHM, '20:53')
    })
    t('near me: closest first, public before guests only, and nothing from Bangkok', () => {
      const z = { lat: 46.94805, lng: 7.44749 }, l = N.nearby('wc', z, zEpoch('2026-12-26', '19:00')); assert.equal(l[0].s.id, 'bern-zytglogge'); assert(l.every((x, i) => !i || x.m >= l[i - 1].m))
      const lu = N.nearby('wc', { lat: 47.0517, lng: 8.3077 }, zEpoch('2026-12-31', '19:00')); assert(!N.guests(N.pick(lu, 'wc').s))
      assert.equal(N.nearby('food', TOWNS.find((x) => x.id === 'colmar'), zEpoch('2026-12-28', '14:00')).at(-1).s.id, 'colmar-marche')
      assert.equal(N.nearby('wc', { lat: 13.75, lng: 100.5 }, 0).length, 0); assert(!He.onRoute({ lat: 13.75, lng: 100.5 })); assert(He.onRoute({ lat: 46.6, lng: 7.9 }))
      const d1 = daysFor(false)[0]; const far = He.resolveHere({ day: d1, now: zEpoch(d1.date, '19:00'), fix: { lat: 13.75, lng: 100.5, acc: 10, ts: Date.now() }, pick: null, st: clean }); assert.equal(far.via, 'plan')
      assert.equal(N.direction({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }), 'เหนือ'); assert.equal(N.direction({ lat: 0, lng: 0 }, { lat: 0, lng: -1 }), 'ตะวันตก')
    })
    t('questions follow the day page that is open', () => {
      St.setState((x) => ({ ...x, swap23: false, planB: {}, done: {}, board: {}, adjust: {}, luggage: [] }))
      const pre = zEpoch('2026-12-23', '06:00')
      assert.match(A.offlineAnswer('คุณแม่เหนื่อย ทำไงดี', pre, 2), /วันที่ 2 Zermatt/); assert.match(A.offlineAnswer('คุณแม่เหนื่อย ทำไงดี', pre), /วันที่ 1/); assert.match(A.offlineAnswer('วันที่ 28 คุณแม่เหนื่อย', pre, 2), /วันที่ 3/)
      assert.match(A.offlineAnswer('ห้องน้ำใกล้สุด', pre, 2), /ยังไม่ถึงวันเดินทาง/); assert.match(A.offlineAnswer('ห้องน้ำใกล้สุด', zEpoch('2026-12-27', '13:05')), /Riffelberg เดินราว 2 นาที/)
      assert.match(A.offlineAnswer('ห้องน้ำที่ Colmar', pre, 2), /นับจาก Colmar/); assert.match(A.offlineAnswer('รอบสุดท้ายกลับที่พัก', zEpoch('2026-12-30', '12:00')), /18:31/)
      assert.equal(A.actFor('ห้องน้ำใกล้สุด'), 'wc'); assert.equal(A.actFor('กลับที่พัก'), 'home'); assert.equal(A.actFor('รถคันต่อไป'), undefined); assert.equal(A.actFor('แม่น้ำ Aare'), undefined)
      assert.equal(He.viewedDay(['day', '5']), 5); assert.equal(He.viewedDay(['walk', 'gornergrat']), 2); assert.equal(He.viewedDay(['guide', 'money']), null); assert.equal(He.viewedDay(['day', '9']), null)
      for (const q of ['ห้องน้ำ', 'กลับที่พัก', 'ซูเปอร์', 'ที่อุ่น', 'ตู้ฝากใกล้ฉัน', 'หิว ร้านใกล้ ๆ']) for (const d of daysFor(false)) for (let h = 0; h < 24; h += 2) assert(!/undefined|NaN|null|Invalid/.test(A.offlineAnswer(q, zEpoch(d.date, `${String(h).padStart(2, '0')}:05`))), `${q} ${d.date} ${h}`)
    })
  }
  {
    const [O, D, G, P, { MAPS }, E2] = await Promise.all(['lib/onward', 'data/onward', 'lib/geo', 'lib/path', 'data/maps', 'lib/engine'].map(load))
    const { existsSync } = await import('node:fs')
    const plan = (d) => E2.timedEvents(d, { planB: {}, adjust: {} })
    t('every walk hands over to something, and ends where that ride leaves', () => {
      for (const swap of [false, true]) for (const d of daysFor(swap)) for (const w of d.walks) {
        const o = O.afterWalk(plan(d), w.id); assert.ok(o, w.id)
        const at = O.stopAt(o), end = w.stops.at(-1)
        if (o.is === 'ride') { assert.ok(at, `${w.id} has no stop`); assert.ok(G.distance(at, end) < 80, `${w.id} ends ${Math.round(G.distance(at, end))} m from ${o.ev.title}`); assert.ok(O.bySoon(o) < o.ev.s) }
        if (o.is === 'walk') assert.ok(w.id !== o.walkId)
      }
    })
    {
      const FG = await load('lib/flightguard'), d7 = daysFor(false)[6], at = (hm) => zEpoch(d7.date, hm), clean = { done: {}, board: {}, planB: {}, adjust: {} }
      t('flight guard counts back from the plane', () => {
        assert.equal(FG.guardFrom(d7, at('08:50'), clean), 'Interlaken Ost'); assert.equal(FG.guardFrom(d7, at('13:30'), clean), 'Luzern'); assert.equal(FG.guardFrom(d7, at('14:30'), clean), 'Zürich HB'); { const z = FG.flightGuard(d7, at('15:50'), 'Zürich HB', '17:04'); assert.deepEqual([z.plan.arrHM, z.next.depHM, z.safe.depHM, z.tone], ['17:14', '16:02', '17:16', 'ok']) }; assert.equal(FG.guardFrom(d7, at('10:00'), { ...clean, planB: { 7: 'B14' } }), 'Interlaken West')
        let g = FG.flightGuard(d7, at('14:20'), 'Luzern', '15:35'); assert.equal(g.plan.arrHM, '16:44'); assert.equal(g.safe.depHM, '16:09'); assert.equal(g.next.depHM, '14:35'); assert.equal(g.tone, 'ok'); assert.equal(g.plan.spare, 51)
        g = FG.flightGuard(d7, at('15:40'), 'Luzern', '15:35'); assert.equal(g.plan, undefined); assert.equal(g.next.depHM, '16:09'); assert.equal(g.tone, 'warn')
        g = FG.flightGuard(d7, at('16:20'), 'Luzern', '15:35'); assert.equal(g.next, undefined, '16:35 gets there after check-in closes'); assert.equal(g.tone, 'stop')
        g = FG.flightGuard(d7, at('12:10'), 'Interlaken Ost', '12:04'); assert.equal(g.bern[0].depHM, '12:29'); assert.equal(g.safe.depHM, '14:59')
      })
      const Fit = await load('lib/fit'), FXP = (await load('data/forecast')).FX_PLACES
      t('suitability says nothing without numbers, and never says a sledge run is open', () => {
        for (const p of Fit.FIT_PLACES) assert.ok(FXP[p], p)
        for (const d of daysFor(false)) for (const r of Fit.fitRows({ fx: {}, source: 'bundled', at: 0 }, d)) assert.equal(r.tone, 'none')
        const h = (o) => [{ t: 'x', temp: -3, code: 0, cloud: 0, wind: 5, shut: 10, ...o }]
        assert.equal(Fit.judge('pano', h({})).tone, 'ok'); assert.equal(Fit.judge('pano', h({ shut: 90 })).tone, 'stop'); assert.equal(Fit.judge('sledge', h({ snow: 5, wet: true })).tone, 'warn'); assert.match(Fit.judge('sledge', h({})).why, /ถามว่าทางเปิด/); assert.equal(Fit.judge('sledge', h({ gust: 60 })).tone, 'stop'); assert.equal(Fit.judge('village', h({ wet: true })).tone, 'ok')
      })
    }
    t('every ride has a place to board and something to do after it', () => {
      for (const d of daysFor(false)) { const ev = plan(d); for (const e of ev) { if (!e.depart) continue; if (e.kind !== 'taxi') assert.ok(G.boardAt(e), e.id); const line = O.offThen(d, ev, e, { checks: {} }); assert.ok(line && !/undefined/.test(line), e.id) } }
    })
    t('the way to each bed starts at the station and ends at its door, on a map we carry', () => {
      const ids = daysFor(false).flatMap((d) => d.events.map((e) => e.id))
      for (const id of Object.keys(D.WAY_OF)) {
        assert.ok(ids.includes(id), id)
        const w = O.wayWalk(id), l = w.legs[0], m = MAPS[w.way.sheet]
        assert.ok(m && existsSync(`public/maps/${m.file}.webp`), id)
        let sum = 0; for (let i = 1; i < l.pts.length; i++) sum += G.distance({ lat: l.pts[i - 1][0], lng: l.pts[i - 1][1] }, { lat: l.pts[i][0], lng: l.pts[i][1] })
        assert.ok(Math.abs(sum - l.m) < 40, `${id} ${sum} ${l.m}`)
        for (const [a, b] of l.pts) assert.ok(a >= m.bounds[0][0] && a <= m.bounds[1][0] && b >= m.bounds[0][1] && b <= m.bounds[1][1], `${id} leaves its map`)
        assert.ok(G.distance(w.list[w.out ? 0 : 1].s, w.way.b) < 1 && G.distance(w.list[w.out ? 1 : 0].s, w.way.a) < 1)
      }
      for (const d of daysFor(false)) if (d.n < 7) assert.ok(d.events.some((e) => D.WAY_OF[e.id] && !D.WAY_OF[e.id].out) || d.walks.some((w) => O.afterWalk(plan(d), w.id).is === 'stay'), `day ${d.n} never reaches the bed`)
    })
    t('lifts and the taxi know their place, and the last moment down leaves time for the bus', () => {
      const d4 = daysFor(false)[3], down = O.downBy(plan(d4), 'd4-down'); assert.equal(down.for.id, 'd4-home'); assert.equal(Math.round((down.for.s - down.at) / 60000), 40)
      for (const [id, l] of Object.entries(D.LIFTS)) { assert.ok(daysFor(false).some((d) => d.events.some((e) => e.id === id)), id); assert.equal(new URL(l.url).protocol, 'https:') }
      for (const c of D.TAXI_CALL) assert.match(c.tel, /^\+33 \d( \d\d){4}$/)
      for (const id of Object.keys(D.TAXI)) assert.ok(daysFor(false)[2].events.some((e) => e.id === id && e.kind === 'taxi'))
      const h = WPath(P)
      assert.equal(h, 'lift,path')
      function WPath(Q) { const w = daysFor(false)[0].walks.find((x) => x.id === 'allmendhubel'); return [Q.leg(w, 3, 4).kind, Q.leg(w, 4, 5).kind].join() }
    })
  }
  {
    const A = await load('lib/ask'), R = await load('lib/reply'), W = await load('lib/whatif'), G = await load('lib/suggest'), X = await load('lib/tools'), St = await load('lib/store'), { daysFor } = await load('lib/days')
    const top = zEpoch('2026-12-27', '10:40'), say = (q, at = top, about = 2) => A.offlineReply(q, at, about)
    t('answers are cards: headline, timed lines, next questions', () => {
      const c = R.parseCard('**ทัน**\n# ใช่ ทัน\n@ 13:07 | ลงเขา\n- เผื่อเวลา\n---\n> ถ้าช้ากว่านี้'); assert.equal(c.head, ''); assert.deepEqual(c.follow, ['ถ้าช้ากว่านี้'])
      const d = R.parseCard('# ใช่ **ทัน**\n@ 13:07 | ลงเขา\n- เผื่อเวลา'); assert.equal(d.head, 'ใช่ ทัน'); assert.deepEqual(R.timeRow(d.body[0]), { k: '13:07', v: 'ลงเขา' }); assert.equal(d.body[1], '• เผื่อเวลา')
      assert.equal(R.parseCard('รถคันต่อไป:\nสิบโมง', true).head, 'รถคันต่อไป'); assert.ok(!/[#@>]/.test(R.plain('# ก\n@ 1 | ข\n> ค')))
    })
    t('being late is worked out by the re-planning rules, and changes nothing by itself', () => {
      const r = say('ถ้าลงจาก Gornergrat ช้าไป 40 นาที ยังทันรถกลับไหม'); assert.match(r.text, /^# ทัน แต่ต้องเปลี่ยนรถ/); assert.match(r.text, /13:31/); assert.match(r.text, /18:03 \| Zermatt.*เหมือนเดิม/); assert.match(r.text, /ถึง Zermatt 14:15/)
      assert.ok(r.acts[0].adj); assert.deepEqual(St.getState().adjust, {}); assert.ok(!say('ถ้าลงจาก Gornergrat ช้าไป 40 นาที', zEpoch('2026-12-24', '10:00')).acts.some((a) => a.adj), 'no change of plan before the day')
      assert.match(say('อยู่ต่ออีก 30 นาทีได้ไหม', zEpoch('2026-12-26', '14:20')).text, /เฉียด|เปลี่ยนรถ/); assert.doesNotMatch(say('ถ้าช้าไป 40 นาที ยังทันไหม', zEpoch('2026-12-27', '17:50')).text, /เหมือนเดิม/, 'late for the meeting point is late for the train')
      for (const [q, n] of [['ช้า 40 นาที', 40], ['อีกครึ่งชั่วโมง', 30], ['ช้าชั่วโมงครึ่ง', 90], ['ช้า 2 ชม.', 120], ['ช้าหน่อย', null]]) assert.equal(W.minutesIn(q), n, q)
    })
    t('everyday questions are answered, and what is not known is said', () => {
      const ok = { 'กระเป๋าสตางค์หาย': /อายัดบัตร/, 'พาสปอร์ตหาย': /สถานทูตไทย/, 'แม่หาย': /อยู่กับที่/, 'น้ำประปากินได้ไหม': /ดื่มได้/, 'ปลั๊กไฟใช้แบบไหน': /Type C/, 'ทิปต้องให้ไหม': /ไม่ต้อง/, 'พรุ่งนี้ต้องตื่นกี่โมง': /06:00/, 'ใส่เสื้อกี่ชั้นดีวันนี้': /ชั้น/, 'Colmar ต้องใช้พาสปอร์ตไหม': /ต้องพก/, 'บนยอดเห็น Matterhorn ไหม': /คะแนน/, 'ร้านเปิดไหมวันปีใหม่': /ปิด/, 'จาก Zermatt ไป Interlaken ใช้เวลากี่ชั่วโมง': /2 ชม\. 19/, 'ลื่นไหมทางเดินที่ Oeschinensee': /วันที่ 4/, 'เปลี่ยนไป Brienz แทนได้ไหม': /Brienz/, 'คืนนี้พักที่ไหน': /Happy Inn/, 'วันที่ 1 ต้องไปสนามบินกี่โมง': /17:00/, 'ต้องจองที่นั่งรถไฟไหม': /ไม่ต้องจอง/ }
      for (const [q, re] of Object.entries(ok)) assert.match(say(q).text, re, q)
      assert.match(say('ขอไอเดียแคปชั่น').text, /ไม่มีคำตอบในเครื่อง/); assert.match(say('ตำรวจเบอร์อะไร').text, /117/)
    })
    t('every suggested question has an answer in the app, at any hour of the trip', () => {
      for (const at of ['2026-12-24 08:00', ...daysFor(false).flatMap((d) => ['07:30', '10:40', '13:30', '16:30', '20:30'].map((h) => `${d.date} ${h}`))]) for (const q of G.suggestions(zEpoch(...at.split(' ')), 1)) { const r = say(q, zEpoch(...at.split(' ')), 1); assert.ok(!/ไม่มีคำตอบ|undefined|NaN|null/.test(r.text), `${at} ${q}`) }
    })
    // the assistant calls the app: a fake service asks for two tools, then answers from their results
    const sent = [], sse = (...d) => new Response(d.map((x) => `data: ${JSON.stringify({ choices: [{ delta: x }] })}\n\n`).join('') + 'data: [DONE]\n\n')
    const real = globalThis.fetch; globalThis.location ??= { origin: 'http://localhost' }
    globalThis.fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return sent.length === 1 ? sse({ reasoning_details: [{ type: 'reasoning.text', text: 'x' }] }, { tool_calls: [{ index: 0, id: 'a', function: { name: 'if_late', arguments: '{"minutes":' } }] }, { tool_calls: [{ index: 0, function: { arguments: '40,"stop":"Gornergrat"}' } }, { index: 1, id: 'b', function: { name: 'sky', arguments: '{}' } }] }) : sse({ content: '# ทัน\n' }, { content: '@ 13:07 | ลงเขา' }) }
    const steps = [], pics = new Map([[5, 'data:image/jpeg;base64,AAAA']])
    const r = await A.askOpenRouter([{ role: 'user', text: 'ช้า 40 นาทีทันไหม', ts: 5 }], 'k', 'm', top, { web: true, onText() {}, onStep: (x) => steps.push(x), photos: pics })
    // a service without function calling
    const seen = []; globalThis.fetch = async (u, o) => { const b = JSON.parse(o.body); seen.push(!!b.tools); return b.tools ? new Response(JSON.stringify({ error: { message: 'No endpoints found that support tool use' } }), { status: 404 }) : sse({ content: 'ได้' }) }
    const p = await A.askOpenRouter([{ role: 'user', text: 'ก', ts: 6 }], 'k', 'm', top, { web: false, onText() {} })
    globalThis.fetch = real
    const odd = await X.runTool('if_late', { minutes: 'x' }, { now: top }, X.newTrail()), none = await X.runTool('nope', null, { now: top }, X.newTrail())
    t('the assistant reads the app through tools and cannot change the plan', () => {
      assert.equal(r.text, '# ทัน\n@ 13:07 | ลงเขา'); assert.deepEqual(r.used, ['แผนและตารางรถที่บันทึกไว้', 'พยากรณ์']); assert.ok(r.acts[0].adj); assert.equal(r.acts.length, 3); assert.equal(steps.length, 1); assert.deepEqual(St.getState().adjust, {})
      const m = sent[1].messages.slice(-3); assert.equal(m[0].tool_calls.length, 2); assert.equal(m[0].reasoning_details.length, 1); assert.match(m[1].content, /13:31/); assert.equal(m[2].tool_call_id, 'b')
      assert.equal(sent[0].messages.at(-1).content[1].image_url.url, pics.get(5)); assert.ok(sent[0].tools.some((x) => x.function.name === 'search_web')); assert.ok(!sent[0].plugins)
      assert.equal(p.text, 'ได้'); assert.deepEqual(seen, [true, false]); assert.match(odd, /positive/); assert.match(none, /Unknown/)
    })
  }
  console.log(`logic: ${n} groups passed`)
} finally { await vite.close() }
process.exit(0)
