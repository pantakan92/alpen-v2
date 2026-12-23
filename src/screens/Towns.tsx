import { GUIDE } from '../data/guide'
import { GuideSwitch, TownCard } from '../components/TownGuide'
import { Page, Sec } from '../components/ui'
import { useDays } from '../lib/days'

/** Every town of the trip with its guide, day by day. */
export default function TownsView() {
  return (
    <Page title="ไกด์ทุกเมือง" sub="รู้จักก่อนไป แล้วให้เล่าตอนถึง" fallback="guide">
      <GuideSwitch className="mt-2" />
      {useDays().map((d) => { const list = d.walks.filter((w) => GUIDE[w.id] && w.id !== 'zermatt-transfer'); return list.length > 0 && <Sec key={d.n} title={`${d.dowShort} ${d.dateTh}`} note={d.title}><div className="card rows">{list.map((w) => <TownCard key={w.id} id={w.id} />)}</div></Sec> })}
    </Page>
  )
}
