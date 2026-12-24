import { FREE_NOTE, legPass, LIFT_PASS, RIDE_NOTE, type PassKind } from '../data/pass'
import { rideFor } from './days'

/** The pass on one step of the plan: every vehicle of the ride counts. Null when no ticket is involved. */
export function eventPass(ev: { id: string; kind: string; planB?: boolean }): PassKind | null {
  if (ev.planB) return null
  if (LIFT_PASS[ev.id]) return LIFT_PASS[ev.id]
  if (ev.kind === 'taxi') return 'none'
  const legs = rideFor(ev.id)
  if (!legs) return null
  const all = [...new Set(legs.map(legPass))]
  return all.length === 1 ? all[0] : 'part'
}
export const passNote = (id: string, k: PassKind) => RIDE_NOTE[id] ?? (k === 'free' ? FREE_NOTE : '')
