import { useMemo, type ReactNode } from 'react'

const PRAISE = ['Great!', 'Perfect!', 'Nice!', 'Excellent!', 'Well done!']
const COLORS = ['var(--red)', 'var(--blue)', 'var(--sun)', 'var(--green)']

/** The red circle a Korean teacher draws around a right answer, with a burst of paper bits. */
function Celebration({ combo }: { combo: number }) {
  const big = combo > 0 && combo % 5 === 0
  const bits = useMemo(
    () =>
      Array.from({ length: big ? 64 : 34 }, (_, i) => {
        const angle = Math.random() * Math.PI * 2
        const far = (big ? 190 : 140) * (0.55 + Math.random() * 0.75)
        return {
          '--x': `${Math.cos(angle) * far}px`,
          '--y': `${Math.sin(angle) * far}px`,
          '--turn': `${Math.random() * 720 - 360}deg`,
          background: COLORS[i % COLORS.length],
          animationDelay: `${120 + Math.random() * 120}ms`,
          borderRadius: i % 3 ? '2px' : '50%',
        } as React.CSSProperties
      }),
    [big],
  )
  return (
    <div className={big ? 'cheer big' : 'cheer'} aria-hidden="true">
      <svg viewBox="0 0 100 100">
        <path pathLength="1" d="M63 9C34 1 8 22 8 51c0 26 20 42 44 41 26-1 42-21 40-45C90 23 72 8 46 10" />
      </svg>
      <p>
        <b lang="en">{PRAISE[combo % PRAISE.length]}</b>
        {combo > 1 && <span>{combo}연속 정답</span>}
      </p>
      {bits.map((style, i) => (
        <i key={i} style={style} />
      ))}
    </div>
  )
}

/** Result of an answer. Sits at the bottom of the screen, within thumb reach. */
export function Feedback({ ok, combo, retry, mark = true, children, action }: {
  ok: boolean
  combo: number
  /** Asked again right after a mistake. */
  retry?: boolean
  /** Say that a mistake was marked for later. */
  mark?: boolean
  children?: ReactNode
  action: ReactNode
}) {
  return (
    <div className={`feedback ${ok ? 'is-good' : 'is-bad'}`}>
      {ok && <Celebration combo={combo} />}
      <div role="status">
        <p className="verdict">{ok ? '정답이에요!' : '아쉬워요. 정답을 확인해 보세요.'}</p>
        {!ok && mark && (
          <p className="again">
            <Star /> 다음에 다시 연습하도록 표시했어요
          </p>
        )}
        {ok && retry && <p className="again">잘 고쳤어요. 기억하는지 복습에서 한 번 더 물어볼게요.</p>}
        {children}
      </div>
      {action}
    </div>
  )
}

/** Marks questions to practise again, like the star students put next to a missed question. */
export const Star = () => (
  <svg className="star" viewBox="0 0 24 24" aria-hidden="true">
    <path d="m12 2.800 2.800 5.900 6.400.8-4.700 4.500 1.200 6.400L12 17.300l-5.700 3.100 1.200-6.400L2.800 9.500l6.400-.8L12 2.800Z" />
  </svg>
)
