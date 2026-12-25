import type { ReactNode } from 'react'
import type { Item } from '../lib/goals'

/** What each item adds to the drawing. Backgrounds go behind the character, the rest in front. */
const ART: Record<string, ReactNode> = {
  sky: (
    <>
      <circle cx="70" cy="76" r="68" fill="#bfe0fa" />
      <circle cx="112" cy="38" r="11" fill="#ffd34d" />
      <path d="M16 62a8 8 0 0 1 14-5 7 7 0 0 1 11 5ZM100 92a8 8 0 0 1 14-5 7 7 0 0 1 11 5Z" fill="#fff" />
    </>
  ),
  night: (
    <>
      <circle cx="70" cy="76" r="68" fill="#26335f" />
      <path d="M114 28a13 13 0 1 0 9 20 11 11 0 0 1-9-20Z" fill="#ffe38a" />
      {[[24, 58], [34, 34], [18, 92], [118, 76], [108, 104], [92, 20]].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="1.800" fill="#fff" />
      ))}
    </>
  ),
  ribbon: <path d="m70 17-15-8v17l15-7 15 7V9l-15 8Z" fill="#e2574c" stroke="#a83830" strokeWidth="1.500" strokeLinejoin="round" />,
  cap: <path d="M45 25a25 20 0 0 1 50 0h13c3 0 3 5 0 5H45Z" fill="#2f6fd0" stroke="#1d4a94" strokeWidth="1.500" strokeLinejoin="round" />,
  grad: (
    <>
      <path d="M52 20v11c10 5 26 5 36 0V20Z" fill="#26324d" />
      <path d="m70 5 36 13-36 13-36-13Z" fill="#34435f" />
      <path d="M100 20v15" stroke="#f2b61f" strokeWidth="2.500" strokeLinecap="round" />
      <circle cx="100" cy="37" r="3" fill="#f2b61f" />
    </>
  ),
  crown: <path d="M47 29 44 7l14 10L70 3l12 14L96 7l-3 22Z" fill="#ffcf3f" stroke="#b98508" strokeWidth="1.500" strokeLinejoin="round" />,
  glasses: (
    <g fill="#ffffff66" stroke="#26324d" strokeWidth="2.500">
      <circle cx="59" cy="63" r="9" />
      <circle cx="81" cy="63" r="9" />
      <path d="M68 62h4" />
    </g>
  ),
  shades: <path d="M46 56h48v7a9 9 0 0 1-9 9h-4a8 8 0 0 1-8-7h-6a8 8 0 0 1-8 7h-4a9 9 0 0 1-9-9Z" fill="#1b2433" />,
  scarf: (
    <>
      <path d="M43 86h54v12H43z" fill="#e2574c" />
      <path d="M80 94h13v24H80z" fill="#c9443a" />
      <path d="M52 86v12M64 86v12M76 86v12" stroke="#ffffff99" strokeWidth="3" />
    </>
  ),
  tie: <path d="M64 86h12l-3 8 5 18-8 8-8-8 5-18Z" fill="#2f6fd0" stroke="#1d4a94" strokeWidth="1.500" strokeLinejoin="round" />,
  book: (
    <>
      <path d="M106 82h24v28h-24z" fill="#2c8a5b" />
      <path d="M110 82v28M116 90h9M116 96h9" stroke="#fff" strokeWidth="2" />
    </>
  ),
  coffee: (
    <>
      <path d="m108 86 3 24h14l3-24Z" fill="#fff" stroke="#8a6a4a" strokeWidth="1.500" />
      <path d="M106 82h24v5h-24z" fill="#8a6a4a" />
      <path d="m109 93 1.300 9h15.400l1.300-9Z" fill="#c79a6b" />
    </>
  ),
  balloon: (
    <>
      <path d="M112 97c4-14 2-22 8-34" fill="none" stroke="#8793a8" strokeWidth="1.500" />
      <path d="M120 64c-9-3-15-11-15-20a14 14 0 0 1 28 0c0 9-5 17-13 20Z" fill="#e2574c" />
      <path d="M113 37c1-3 3-5 6-6" fill="none" stroke="#ffffffaa" strokeWidth="2.500" strokeLinecap="round" />
    </>
  ),
}

/** Ttobagi, the pencil that lives in this notebook. */
export function Mascot({ items, size, sad }: { items: readonly Item[]; size: number; sad?: boolean }) {
  const back = items.find((x) => x.slot === 'back')
  return (
    <svg className="mascot" viewBox="0 0 140 150" width={size} height={(size * 150) / 140} role="img" aria-label="또박이">
      {back && ART[back.id]}
      <path d="M46 92c-12 2-19 8-22 16M94 92c8 0 14 2 18 7" fill="none" stroke="#e09a12" strokeWidth="6" strokeLinecap="round" />
      <path d="M46 26a24 16 0 0 1 48 0v10H46Z" fill="#f08f98" />
      <path d="M44 34h52v11H44z" fill="#c3ccd9" />
      <path d="M44 38h52M44 41.500h52" stroke="#94a1b5" strokeWidth="1.200" />
      <path d="M44 45h52v66H44z" fill="#ffc83d" />
      <path d="M44 45h11v66H44z" fill="#ffd970" />
      <path d="M85 45h11v66H85z" fill="#f0b021" />
      <path d="M44 111q8.700 6 17.300 0 8.700 6 17.400 0 8.600 6 17.300 0L74 143q-4 5-8 0Z" fill="#f3d3a4" />
      <path d="m62.500 137.800 3.500 5.200q4 5 8 0l3.500-5.200q-7.500-4-15 0Z" fill="#26324d" />
      <g fill="#26324d">
        <circle cx="59" cy="63" r="3.800" />
        <circle cx="81" cy="63" r="3.800" />
      </g>
      <circle cx="60.300" cy="61.700" r="1.200" fill="#fff" />
      <circle cx="82.300" cy="61.700" r="1.200" fill="#fff" />
      <path d={sad ? 'M63 79q7-6 14 0' : 'M62 73q8 9 16 0'} fill="none" stroke="#26324d" strokeWidth="2.800" strokeLinecap="round" />
      <circle cx="51.500" cy="72" r="4" fill="#f08f98" opacity=".75" />
      <circle cx="88.500" cy="72" r="4" fill="#f08f98" opacity=".75" />
      {items.filter((x) => x.slot !== 'back').map((x) => <g key={x.id}>{ART[x.id]}</g>)}
    </svg>
  )
}

export const Gem = () => (
  <svg className="gem" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7 4h10l5 6.500L12 21 2 10.500Z" fill="#3aa7e0" />
    <path d="M7 4h10l-1.500 6.500h-7Z" fill="#8bd3f7" />
    <path d="m8.500 10.500 3.500 10.500 3.500-10.500Z" fill="#62bdee" />
  </svg>
)
