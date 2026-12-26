import { memo, type ReactNode } from 'react'

/**
 * Seven landscapes, one paper-cut style: far range, near range, a landmark, snow in front.
 * Drawn here from scratch on a 400 × 300 board and coloured by the hour, so the same picture can be
 * dawn, noon, alpenglow or night.
 */
export type Mood = 'night' | 'dusk' | 'glow' | 'day' | 'grey'
interface Pal { sky: [string, string, string]; far: string; mid: string; near: string; rock: string; snow: string; shade: string; lit: string; ground: string; tree: string; win: string; water: string; roof: string; wall: string; sun: string }
export const PAL: Record<Mood, Pal> = {
  day: { sky: ['#8fcbe0', '#c4e4ec', '#eef7f5'], far: '#b4d3dd', mid: '#7fa9b8', near: '#2f6b74', rock: '#4f7f8d', snow: '#ffffff', shade: '#c9e0e8', lit: '#ffffff', ground: '#f6fbfb', tree: '#0f4a4e', win: '#ffd98a', water: '#5fb6c4', roof: '#a8492f', wall: '#f3dcb4', sun: '#fff3cf' },
  glow: { sky: ['#5f7fae', '#f0a78f', '#ffdcb0'], far: '#d5a3a5', mid: '#a4788f', near: '#3b4f6e', rock: '#8a5f78', snow: '#ffd8c4', shade: '#c08fa0', lit: '#ffb08f', ground: '#f7dcd6', tree: '#1f3a50', win: '#ffd27a', water: '#c68c9c', roof: '#8d3b34', wall: '#f0c39d', sun: '#ffe2ae' },
  dusk: { sky: ['#16324f', '#3d5f8c', '#a78fa6'], far: '#5d7499', mid: '#3e567c', near: '#1c3553', rock: '#34507a', snow: '#c3d2ea', shade: '#7f97bf', lit: '#d9c7dc', ground: '#a9bcdb', tree: '#0d2338', win: '#ffcf70', water: '#3d5a86', roof: '#4a3550', wall: '#9d93a8', sun: '#e8d8e6' },
  night: { sky: ['#06151d', '#0d2a3c', '#1d4256'], far: '#1f4256', mid: '#173447', near: '#0d2534', rock: '#1b3d52', snow: '#8fb0c2', shade: '#456b80', lit: '#a9c6d4', ground: '#54788b', tree: '#061a26', win: '#ffcc66', water: '#12344a', roof: '#25313f', wall: '#4a5f6c', sun: '#f4efd8' },
  grey: { sky: ['#a9bac0', '#c6d2d5', '#e3eaea'], far: '#b9c7cb', mid: '#90a5ab', near: '#4f6c72', rock: '#6f8a91', snow: '#f4f8f8', shade: '#cbd8db', lit: '#f4f8f8', ground: '#eef3f3', tree: '#28494e', win: '#ffd68a', water: '#8db0b6', roof: '#8a5a4c', wall: '#e0d3bd', sun: '#f3f3ea' },
}

const P = ({ d, f, o }: { d: string; f: string; o?: number }) => <path d={d} fill={f} opacity={o} />
const Fir = ({ x, y, s = 1, c, snow }: { x: number; y: number; s?: number; c: string; snow?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M0-34 7-22H3.5L11-11H5L14 0H-14L-5-11H-11L-3.5-22H-7Z" fill={c} />{snow && <path d="M0-34 4.5-26 0-23-4.5-26ZM-8-13.500-2-19 0-16 3-19 8-13.500 2-12-3-13Z" fill={snow} opacity=".85" />}</g>
)
/** Timber-framed Alsatian house with its gable to us. */
const Gable = ({ x, y, w, h, wall, p, seed = 0 }: { x: number; y: number; w: number; h: number; wall: string; p: Pal; seed?: number }) => {
  const top = y - h
  const beam = '#5a3527'
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={wall} />
      <path d={`M${x} ${top}L${x + w / 2} ${top - w * 0.72}L${x + w} ${top}Z`} fill={wall} />
      <g stroke={beam} strokeWidth="1.7" fill="none"><path d={`M${x} ${top}H${x + w}M${x} ${top + h * 0.5}H${x + w}M${x + w * 0.22} ${top - w * 0.3}H${x + w * 0.78}M${x + w / 2} ${top - w * 0.68}V${top}`} /><path d={seed % 2 ? `M${x} ${top + h * 0.5}L${x + w * 0.3} ${top}M${x + w} ${top + h * 0.5}L${x + w * 0.7} ${top}` : `M${x + w * 0.33} ${top}V${top + h * 0.5}M${x + w * 0.67} ${top}V${top + h * 0.5}`} /></g>
      <path d={`M${x - 4} ${top + 3}L${x + w / 2} ${top - w * 0.76}L${x + w + 4} ${top + 3}L${x + w + 1} ${top + 5}L${x + w / 2} ${top - w * 0.6}L${x - 1} ${top + 5}Z`} fill={p.snow} />
      {[0.14, 0.42, 0.7].map((k, i) => <g key={k}><rect x={x + w * k} y={top + h * 0.13} width={w * 0.16} height={h * 0.25} fill={(i + seed) % 3 ? p.win : p.near} /><rect x={x + w * k} y={top + h * 0.62} width={w * 0.16} height={h * 0.25} fill={(i + seed) % 3 === 1 ? p.near : p.win} /></g>)}
      <rect x={x + w * 0.42} y={top - w * 0.28} width={w * 0.16} height={w * 0.17} fill={p.win} />
    </g>
  )
}
const Chalet = ({ x, y, s = 1, p }: { x: number; y: number; s?: number; p: Pal }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-15 0V-13L0-23 15-13V0Z" fill="#6b4130" /><path d="M-20-11 0-26 20-11 18-8 0-21.500-18-8Z" fill={p.snow} /><rect x="-10" y="-11" width="5" height="5" fill={p.win} /><rect x="-2.500" y="-11" width="5" height="5" fill={p.win} /><rect x="5" y="-11" width="5" height="5" fill={p.win} /><path d="M-15-4.500H15" stroke="#3f251b" strokeWidth="1.500" /></g>
)
/** Two-car mountain train; moves along its line when `run` is set. */
const Train = ({ path, a, b, run, dur = 26 }: { path: string; a: string; b: string; run?: boolean; dur?: number }) => {
  const cars = (
    <g>{[-13, 13].map((x) => <g key={x} transform={`translate(${x} -6)`}><rect x="-12" y="-7" width="24" height="11" rx="2.500" fill={a} /><rect x="-12" y="0" width="24" height="4" rx="1.500" fill={b} /><path d="M-9-4.500h5v3h-5zM-2.500-4.500h5v3h-5zM4-4.500h5v3H4z" fill="#ffe9b0" /></g>)}</g>
  )
  return <g>{run ? <g>{cars}<animateMotion dur={`${dur}s`} repeatCount="indefinite" rotate="auto" keyPoints="0;1;1;0;0" keyTimes="0;.42;.5;.92;1" calcMode="linear" path={path} /></g> : <g><g>{cars}<animateMotion dur="0.01s" fill="freeze" rotate="auto" keyPoints="0.55;0.55" keyTimes="0;1" calcMode="linear" path={path} /></g></g>}</g>
}

type Scene = (p: Pal, run: boolean, night: boolean) => ReactNode
/** Days whose places moved borrow the drawing of what they really show. */
const ART: Record<number, number> = { 1: 6, 6: 5 }
const SCENES: Record<number, Scene> = {
  // Luzern: the covered bridge and the water tower
  1: (p) => (
    <>
      <P d="M0 170 40 138 72 152 112 104 142 132 178 116 214 146 262 96 304 140 340 118 400 150V220H0Z" f={p.far} />
      <P d="M112 104 128 120 116 118 104 126 98 120ZM262 96 280 116 264 112 252 122 244 116ZM340 118 354 128 340 130 330 126Z" f={p.lit} />
      <P d="M0 196C60 182 120 190 180 186 250 182 330 188 400 178V214H0Z" f={p.mid} />
      {[[4, 30, 34, 0], [36, 28, 40, 1], [66, 32, 30, 2], [100, 26, 38, 3], [306, 28, 36, 1], [336, 32, 30, 0], [370, 30, 40, 2]].map(([x, w, h, i]) => <g key={x}><rect x={x} y={216 - h} width={w} height={h} fill={i % 2 ? p.wall : p.shade} /><path d={`M${x - 3} ${218 - h}L${x + w / 2} ${200 - h}L${x + w + 3} ${218 - h}Z`} fill={i % 2 ? p.roof : p.snow} /><path d={`M${x + 5} ${222 - h}h5v7h-5zM${x + w - 10} ${222 - h}h5v7h-5zM${x + 5} ${235 - h}h5v7h-5zM${x + w - 10} ${235 - h}h5v7h-5z`} fill={p.win} /></g>)}
      <P d="M0 214H400V300H0Z" f={p.water} />
      <g>
        <P d="M196 232V146H234V232Z" f={p.rock} /><P d="M222 146H234V232H222Z" f={p.near} o={0.45} />
        <P d="M188 148 215 98 242 148Z" f={p.roof} /><P d="M188 148 215 98 219 106 200 148Z" f={p.snow} /><path d="M215 98V88" stroke={p.near} strokeWidth="2" />
        <path d="M203 164h5v9h-5zM214 164h5v9h-5zM203 190h5v9h-5zM214 190h5v9h-5z" fill={p.win} />
      </g>
      <g>
        <P d="M0 236 400 206V222L0 254Z" f="#6b4130" /><P d="M0 226 400 196V207L0 238Z" f={p.roof} /><P d="M0 224 400 194V199L0 230Z" f={p.snow} />
        <path d="M14 238v13M44 235.500v13M74 233v13M104 231v13M134 228.500v13M164 226v13M254 219v12M284 217v12M314 214.500v12M344 212v12M374 210v12" stroke="#3f251b" strokeWidth="2" />
        <path d="M30 252V276M90 247V274M150 243V270M268 232V260M328 227V254M386 222V248" stroke={p.near} strokeWidth="5" />
      </g>
      <g stroke={p.lit} strokeWidth="2" strokeLinecap="round" opacity=".55"><path d="M40 284h46M120 276h30M190 286h58M286 272h40M340 286h34M206 262h22" /></g>
      <P d="M0 300V288C40 280 70 284 104 300Z" f={p.ground} /><Fir x={26} y={294} s={0.9} c={p.tree} snow={p.snow} />
    </>
  ),
  // Matterhorn above the Gornergrat line
  2: (p, run) => (
    <>
      <P d="M0 188 50 150 92 170 130 140 160 158 280 152 318 126 352 150 400 118V300H0Z" f={p.far} />
      <P d="M88 212 150 150 178 104 196 62 214 34 224 32 232 48 246 92 276 146 334 212Z" f={p.rock} />
      <P d="M214 34 224 32 232 48 246 92 276 146 334 212H262L250 176 238 150 236 110 224 74Z" f={p.lit} />
      <P d="M214 34 224 74 212 96 218 122 200 140 206 170 176 190 186 212H88L150 150 178 104 196 62Z" f={p.shade} o={0.75} />
      <P d="M196 62 206 80 194 98 200 118 180 134 178 104ZM150 150 168 158 158 176 132 184Z" f={p.snow} o={0.9} />
      <P d="M0 226 60 194 128 214 200 186 270 210 340 184 400 204V300H0Z" f={p.mid} />
      <P d="M60 194 84 201 66 206 48 203ZM200 186 226 195 206 200 188 197ZM340 184 366 192 344 198 326 193Z" f={p.lit} />
      <P d="M0 262C80 236 170 250 236 236 300 222 350 226 400 214V300H0Z" f={p.ground} />
      <path d="M-20 268C80 246 176 258 240 244 304 230 356 232 420 220" fill="none" stroke={p.near} strokeWidth="2.500" strokeDasharray="1.500 5" /><path d="M-20 266C80 244 176 256 240 242 304 228 356 230 420 218" fill="none" stroke={p.near} strokeWidth="1.600" />
      <Train path="M-40 270C80 244 176 256 240 242 304 228 356 230 440 214" a="#7a4a33" b="#f0e2c8" run={run} />
      <Fir x={34} y={292} s={1.1} c={p.tree} snow={p.snow} /><Fir x={66} y={298} s={0.8} c={p.tree} snow={p.snow} /><Fir x={368} y={284} s={1.1} c={p.tree} snow={p.snow} /><Fir x={340} y={292} s={0.75} c={p.tree} snow={p.snow} />
    </>
  ),
  // Colmar: gables and their lights in the canal
  3: (p, _r, night) => {
    const row = [[4, 58, 70, '#e8a87c'], [62, 50, 88, '#8fb7b0'], [112, 62, 76, '#f2d29a'], [226, 60, 84, '#d98d78'], [286, 52, 70, '#f0e0c0'], [338, 60, 90, '#86a9c4']] as const
    const houses = row.map(([x, w, h, c], i) => <Gable key={x} x={x} y={204} w={w} h={h} wall={night ? p.wall : c} p={p} seed={i} />)
    return (
      <>
        <P d="M0 150 70 132 160 146 240 128 330 144 400 130V210H0Z" f={p.far} />
        <g><rect x="182" y="84" width="26" height="120" fill={p.shade} /><P d="M178 86 195 34 212 86Z" f={p.roof} /><P d="M178 86 195 34 199 46 186 88Z" f={p.snow} /><path d="M190 100h10v16h-10z" fill={p.win} /></g>
        {houses}
        <P d="M0 204H400V300H0Z" f={p.water} />
        <g opacity=".38" transform="matrix(1 0 0 -.8 0 367.200)">{houses}</g>
        <g fill={p.win} opacity=".55">{[20, 82, 134, 246, 306, 362].map((x, i) => <path key={x} d={`M${x} 222h${10 + (i % 3) * 5}v2.500h-${10 + (i % 3) * 5}zM${x - 4} 236h${18 - (i % 3) * 3}v2h-${18 - (i % 3) * 3}zM${x + 3} 250h9v1.800h-9z`} />)}</g>
        <P d="M0 200H400V207H0Z" f={p.snow} />
        <path d="M0 176Q50 192 100 178T200 178 300 178 400 176" fill="none" stroke={p.near} strokeWidth="1" />
        <g>{Array.from({ length: 21 }, (_, i) => <circle key={i} cx={i * 20} cy={178 + (i % 5 === 0 ? 0 : i % 5 === 2 || i % 5 === 3 ? 7 : 5)} r="2.600" fill={i % 3 ? '#ffd27a' : '#ff8a6b'} />)}</g>
        <P d="M0 288C100 270 300 270 400 288V300H0Z" f={p.near} /><P d="M0 284C100 266 300 266 400 284V289C300 271 100 271 0 289Z" f={p.snow} />
      </>
    )
  },
  // Oeschinensee: cliffs around frozen water
  4: (p) => (
    <>
      <P d="M0 90 40 60 84 84 128 38 168 74 206 30 244 66 288 26 330 70 372 46 400 66V300H0Z" f={p.rock} />
      <P d="M128 38 168 74 158 92 142 78 128 96 114 80 100 74ZM206 30 244 66 232 84 218 68 204 92 190 70 182 60ZM288 26 330 70 316 86 300 66 286 92 272 68 262 48ZM40 60 84 84 66 92 48 78 30 90 0 90Z" f={p.lit} />
      <P d="M0 130 60 112 110 150 150 128 200 160 262 122 310 152 356 118 400 138V300H0Z" f={p.mid} />
      <P d="M60 112 78 126 62 134 46 124ZM262 122 280 134 262 144 246 134ZM356 118 372 128 354 138 340 130Z" f={p.lit} o={0.8} />
      <g stroke={p.lit} strokeWidth="2" opacity=".75"><path d="M118 150v34M206 158v30M300 148v36" /></g>
      <P d="M0 186C100 172 300 172 400 186V300H0Z" f={p.water} />
      <P d="M0 190C100 178 300 178 400 190V214C280 202 120 202 0 222Z" f={p.lit} o={0.28} />
      <g stroke={p.snow} strokeWidth="1.300" opacity=".65" fill="none"><path d="M60 210 120 218 150 206 220 216 268 206M120 218 132 236M220 216 214 240 260 248M300 222 340 214 380 224" /></g>
      <P d="M0 300V240C40 232 74 250 120 258 200 272 300 262 400 236V300Z" f={p.ground} />
      <Chalet x={318} y={262} s={1.15} p={p} />
      {[[22, 258, 1.3], [54, 268, 1], [84, 276, 0.8], [366, 262, 1.2], [390, 272, 1.4], [272, 274, 0.75]].map(([x, y, s]) => <Fir key={x} x={x} y={y} s={s} c={p.tree} snow={p.snow} />)}
    </>
  ),
  // Eiger, Mönch, Jungfrau over the pass
  5: (p, run) => (
    <>
      <P d="M0 176 36 150 78 60 96 44 112 72 134 128 160 104 196 58 214 50 232 78 258 124 290 86 322 44 340 38 362 66 400 132V300H0Z" f={p.rock} />
      <P d="M96 44 112 72 134 128 156 214H122L104 132 98 92Z" f={p.lit} />
      <P d="M78 60 96 44 98 92 90 116 80 104 70 128 56 140 48 122Z" f={p.shade} o={0.85} />
      <P d="M196 58 214 50 232 78 258 124 252 150 228 130 216 146 200 118 184 138 172 118Z" f={p.lit} />
      <P d="M322 44 340 38 362 66 400 132V158L366 138 350 154 334 122 316 150 300 128 290 86Z" f={p.lit} />
      <P d="M0 206C60 176 128 194 200 180 280 166 340 184 400 170V300H0Z" f={p.mid} /><P d="M0 214C60 186 128 202 200 188 280 174 340 192 400 178V206C300 206 200 208 0 240Z" f={p.lit} o={0.6} />
      <P d="M0 252C90 226 180 246 260 228 320 214 360 220 400 214V300H0Z" f={p.ground} />
      <path d="M-20 262C90 232 180 252 260 234 320 220 360 226 420 218" fill="none" stroke={p.near} strokeWidth="1.700" />
      <Train path="M-40 268C90 232 180 252 260 234 320 220 360 226 440 214" a="#e3b83c" b="#2d7a4c" run={run} dur={30} />
      <Chalet x={316} y={262} s={1.05} p={p} /><Chalet x={356} y={272} s={0.8} p={p} />
      <Fir x={28} y={290} s={1.1} c={p.tree} snow={p.snow} /><Fir x={60} y={296} s={0.8} c={p.tree} snow={p.snow} /><Fir x={386} y={292} s={1} c={p.tree} snow={p.snow} />
    </>
  ),
  // Lauterbrunnen: the trough valley, church and falls
  6: (p) => (
    <>
      <P d="M110 240 158 112 184 132 206 84 228 124 250 104 300 240Z" f={p.far} /><P d="M206 84 228 124 216 128 206 114 196 126 190 116ZM158 112 176 126 160 132 148 128Z" f={p.lit} />
      <P d="M0 300V34L40 46 70 40 104 66 122 128 136 176 160 214 176 300Z" f={p.rock} /><P d="M0 34 40 46 70 40 104 66 98 76 66 54 40 62 0 50Z" f={p.snow} />
      <P d="M400 300V20L362 38 330 32 300 62 284 128 268 178 246 214 230 300Z" f={p.mid} /><P d="M400 20 362 38 330 32 300 62 306 74 334 48 362 54 400 38Z" f={p.snow} />
      <g stroke={p.shade} strokeWidth="1.500" opacity=".5"><path d="M20 70V210M52 72V220M84 84V226M116 140V230M376 66V214M346 64V220M318 76V226M292 130V230" /></g>
      <path d="M88 62C90 100 86 150 90 214" fill="none" stroke={p.lit} strokeWidth="5" opacity=".95" /><path d="M94 66C97 110 94 160 98 214" fill="none" stroke={p.lit} strokeWidth="2" opacity=".6" /><ellipse cx="94" cy="216" rx="26" ry="8" fill={p.lit} opacity=".5" />
      <P d="M0 236C80 208 140 214 200 212 260 210 330 210 400 232V300H0Z" f={p.ground} />
      <g><rect x="196" y="190" width="42" height="36" fill={p.snow} /><P d="M192 192 217 174 242 192Z" f={p.near} /><P d="M192 192 217 174 226 180 200 194Z" f={p.snow} /><rect x="182" y="164" width="17" height="62" fill={p.snow} /><P d="M179 166 190.500 126 202 166Z" f={p.roof} /><circle cx="190.500" cy="176" r="4" fill={p.near} /><path d="M206 200h5v11h-5zM217 200h5v11h-5zM228 200h5v11h-5z" fill={p.win} /></g>
      <Chalet x={282} y={246} s={1.1} p={p} /><Chalet x={128} y={250} s={1.15} p={p} /><Chalet x={330} y={256} s={0.95} p={p} />
      <Fir x={28} y={272} s={1.300} c={p.tree} snow={p.snow} /><Fir x={64} y={280} s={0.95} c={p.tree} snow={p.snow} /><Fir x={374} y={276} s={1.200} c={p.tree} snow={p.snow} /><Fir x={248} y={262} s={0.65} c={p.tree} snow={p.snow} />
    </>
  ),
  // Iseltwald: a jetty on the green lake, the white house on its point
  7: (p) => (
    <>
      <P d="M0 128 44 92 80 112 126 62 168 104 206 78 246 116 292 70 336 108 372 88 400 104V230H0Z" f={p.far} />
      <P d="M126 62 146 86 130 82 118 92 108 82ZM206 78 224 96 208 94 196 98ZM292 70 312 90 294 88 282 96 276 86ZM44 92 60 102 44 104 34 100Z" f={p.lit} />
      <P d="M0 176C40 150 96 146 148 164 206 182 240 160 300 142 340 130 372 134 400 142V220H0Z" f={p.mid} />
      <P d="M0 206H400V300H0Z" f={p.water} />
      <g>
        <P d="M250 212C270 192 300 184 340 184 368 184 388 188 400 192V218C350 214 300 214 250 212Z" f={p.near} /><P d="M268 200C296 186 350 182 400 190V194C350 188 300 192 268 204Z" f={p.snow} />
        <rect x="306" y="142" width="46" height="46" fill={p.wall} /><P d="M302 144 310 122H348L356 144Z" f={p.roof} /><P d="M302 144 310 122H318L312 144Z" f={p.snow} /><path d="M329 122V98" stroke={p.near} strokeWidth="2.500" /><P d="M324 122 329 100 334 122Z" f={p.near} />
        <path d="M312 150h5v8h-5zM322 150h5v8h-5zM332 150h5v8h-5zM342 150h5v8h-5zM312 167h5v8h-5zM322 167h5v8h-5zM332 167h5v8h-5zM342 167h5v8h-5z" fill={p.win} />
        <Fir x={286} y={204} s={1} c={p.tree} snow={p.snow} /><Fir x={370} y={204} s={1.150} c={p.tree} snow={p.snow} /><Fir x={390} y={208} s={0.9} c={p.tree} snow={p.snow} />
      </g>
      <g stroke={p.lit} strokeWidth="2" strokeLinecap="round" opacity=".5"><path d="M30 226h40M96 218h26M160 232h44M300 230h50M250 246h34M330 262h40M40 252h28" /></g>
      <g>
        <P d="M118 300 152 226H166L196 300Z" f="#8a5a3c" /><P d="M118 300 152 226H156L128 300Z" f={p.snow} o={0.9} />
        <path d="M148 236H170M143 248H175M137 262H181M130 278H187" stroke="#5a3527" strokeWidth="2" />
        <path d="M152 226V214M166 226V214M141 254V238M179 254V238M128 284V262M190 284V262" stroke="#5a3527" strokeWidth="3" strokeLinecap="round" /><path d="M152 216 141 240 128 264M166 216 179 240 190 264" fill="none" stroke="#5a3527" strokeWidth="1.500" />
        <g fill={p.near}>{[[155, 0.8], [163, 0.72]].map(([x, k], i) => <g key={x} transform={`translate(${x} 229) scale(${k})`}><circle cy="-18" r="3.600" fill={['#ff6b4a', '#ffd27a'][i]} /><path d="M-4.500 0V-9A4.500 4.500 0 0 1 4.500-9V0Z" /></g>)}</g>
      </g>
      <P d="M0 300V276C30 266 70 270 110 300Z" f={p.ground} /><P d="M214 300C260 280 320 276 400 280V300Z" f={p.ground} /><Fir x={24} y={288} s={1.1} c={p.tree} snow={p.snow} /><Fir x={378} y={292} s={1} c={p.tree} snow={p.snow} />
    </>
  ),
}

const STARS = Array.from({ length: 46 }, (_, i) => [(i * 137.5) % 400, ((i * 61.8) % 130) + 4, 0.5 + ((i * 7) % 10) / 12] as const)

/** `sun` is the light's place on the board (x 0–400, y 0–300); below the ridge it is not drawn. */
function DayArt({ cid, mood, sun, run = false, wide, id = 'a', className }: { cid: number; mood: Mood; sun?: [number, number] | null; run?: boolean; wide?: boolean; id?: string; className?: string }) {
  const p = PAL[mood]
  const night = mood === 'night'
  const g = `sky-${id}-${cid}-${mood}`
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio={wide ? 'xMidYMid slice' : 'xMidYMax slice'} className={className} data-art={cid} aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
      <defs><linearGradient id={g} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={p.sky[0]} /><stop offset=".45" stopColor={p.sky[1]} /><stop offset=".8" stopColor={p.sky[2]} /></linearGradient></defs>
      <rect x="-200" y="-300" width="800" height="600" fill={p.sky[0]} /><rect x="-200" width="800" height="300" fill={`url(#${g})`} />
      {(night || mood === 'dusk') && <g fill="#fff" opacity={night ? 1 : 0.45}>{STARS.map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} opacity={0.35 + r / 2.2} />)}</g>}
      {sun && mood !== 'grey' && <g><circle cx={sun[0]} cy={sun[1]} r={night ? 26 : 46} fill={p.sun} opacity=".22" /><circle cx={sun[0]} cy={sun[1]} r={night ? 11 : 19} fill={p.sun} /></g>}
      {(SCENES[ART[cid] ?? cid] ?? SCENES[2])(p, run, night)}
    </svg>
  )
}
export default memo(DayArt)
