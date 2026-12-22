import { days, nightList } from './days'
import { stayById, STAYS, FLIGHTS } from '../data/places'
import { EMERGENCY } from '../data/reference'
import { guideSteps } from './guideSteps'
import { rideFor, servicesFor } from './days'
import { saveFile } from './download'

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)

/** The whole trip as one self-contained page: opens on any phone without the app, and prints well. */
export function guideHtml(): string {
  const list = days().map((d) => {
    const stay = stayById(d.stayId)
    return `<section><h2>วันที่ ${d.n} · ${esc(d.title)}</h2><p class="m">${esc(d.dow)} ${esc(d.dateTh)} · ออก ${esc(d.leave)} · กลับ ${esc(d.returnBy)}</p>
<p><b>${esc(d.notice.title)}</b> ${esc(d.notice.text)}</p>
<table>${d.events.map((e) => {
      const r = rideFor(e.id)
      const later = servicesFor(e.id).filter((s) => s[0] > e.start).slice(0, 3)
      return `<tr><th>${esc(e.start)}${e.end ? `<br><small>${esc(e.end)}</small>` : ''}</th><td><b>${esc(e.title)}</b><br>${esc(e.detail)}${e.leaveBy ? `<br><b>ออกไม่เกิน ${esc(e.leaveBy)}</b>` : ''}${r ? `<br><small>${r.map((x) => `${esc(x.line)}${x.pl ? ` ชานชาลา ${esc(x.pl)}` : ''}: ${x.stops.map((s) => `${esc(s[0])} ${s[1]}`).join(' → ')}`).join('<br>')}</small>` : ''}${later.length ? `<br><small>รอบถัดไป ${later.map((s) => s[0]).join(' · ')}</small>` : ''}${e.depart ? '' : `<br><small>${guideSteps(e, d).slice(0, 4).map(esc).join(' · ')}</small>`}</td></tr>`
    }).join('')}</table>
${d.walks.map((w) => `<h3>${esc(w.title)}</h3><ol>${w.stops.map((s) => `<li><b>${esc(s.name)}</b> ${esc(s.at)} · ${esc(s.note)} <small>${s.lat}, ${s.lng}</small></li>`).join('')}</ol>`).join('')}
<p><b>กิน</b> ${d.restaurants.map((r) => `${esc(r.name)} (${esc(r.price)}, ${esc(r.hours)})`).join(' · ')}</p>
<p><b>คุณแม่</b> ห้องน้ำ ${esc(d.mom.toilets)} · จุดอุ่น ${esc(d.mom.warm)} · นั่งรอ ${esc(d.mom.wait)}</p>
<p><b>จุดนัด</b> ${d.meetups.map(esc).join(' · ')}</p>
<p><b>คืนนี้</b> ${esc(stay.name)}, ${esc(stay.address)}, ${esc(stay.phone)}</p>
<p><b>ก่อนนอน</b> ${nightList(d.date).map(esc).join(' · ')}</p></section>`
  }).join('')
  return `<!doctype html><html lang="th"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ALPEN คู่มือออฟไลน์</title>
<style>body{font:16px/1.6 system-ui,"Noto Sans Thai",sans-serif;max-width:46rem;margin:0 auto;padding:1.25rem;color:#0b2225}h1{font-size:1.8rem;margin:0}h2{margin:2.5rem 0 0;font-size:1.35rem;border-top:3px solid #0b3a3d;padding-top:.8rem}h3{margin:1.4rem 0 .2rem}.m{color:#55686a;margin:.1rem 0}table{width:100%;border-collapse:collapse;margin:.8rem 0}th{width:4.2rem;text-align:left;vertical-align:top;font-variant-numeric:tabular-nums}td,th{padding:.55rem .2rem;border-top:1px solid #dfe5e4}small{color:#55686a}ol{padding-left:1.3rem;margin:.3rem 0}@media print{section{break-before:page}body{padding:0}}</style>
<h1>ALPEN · 26 ธ.ค. – 1 ม.ค.</h1><p class="m">แผนหลัก ใช้ได้โดยไม่ต้องมีเน็ต · เวลารถตรวจกับตารางเมื่อ 22 ธ.ค. 2026 ดูป้ายสถานีในวันจริงเสมอ</p>
<p><b>ฉุกเฉิน</b> ${EMERGENCY.map((e) => `${e.n} ${esc(e.label)} (${esc(e.where)})`).join(' · ')}</p>
<p><b>เที่ยวบิน</b> ${[...FLIGHTS.out.legs, ...FLIGHTS.back.legs].map((l) => `${l.no} ${esc(l.date)} ${l.from} ${l.dep} → ${l.to} ${l.arr}`).join(' · ')}</p>
<p><b>ที่พัก</b> ${STAYS.map((s) => `${esc(s.name)}, ${esc(s.address)}, ${esc(s.phone)}`).join(' · ')}</p>${list}</html>`
}

export const downloadTour = () => saveFile('ALPEN-guide.html', guideHtml(), 'text/html')
