import { SPOTS } from '../data/spots'
import type { Walk, Day } from '../data'
import { zEpoch } from './time'
import { walkPreviews } from './links'

export function previews(w: Walk, points: {i:number;s:Walk['stops'][number]}[]) {
  const at=(p:{i:number;s:Walk['stops'][number]})=>({lat:p.s.lat,lng:p.s.lng,q:SPOTS[`${w.id}:${p.i}`]?.q})
  if(w.id!=='oeschinensee') return walkPreviews(points.map(at))
  return [[1,4],[5,6]].flatMap(([lo,hi])=>walkPreviews(points.filter(p=>p.i>=lo && p.i<=hi).map(at)))
}
export function photoWindow(day:Day, now:number) {
  const set=zEpoch(day.date,day.sun.set)
  const minutes=Math.ceil((set-60*60000-now)/60000)
  return minutes>1440 ? 'เริ่มเผื่อแสงเย็น 1 ชม. ก่อนอาทิตย์ตก' : minutes>0 ? 'อีก '+minutes+' นาทีถึงช่วงแสงเย็นโดยประมาณ' : now<set ? 'เหลือประมาณ '+Math.ceil((set-now)/60000)+' นาทีถึงอาทิตย์ตก' : 'ผ่านช่วงแสงเย็นแล้ว'
}
export function spare(deadline:number, now:number, reserve:number) {
  return Math.max(0,Math.floor((deadline-now)/60000)-reserve)
}
export const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim()
