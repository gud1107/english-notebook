import { useEffect, type ReactNode } from 'react'
import { resetCombo } from '../lib/fx'
import type { Mark } from '../lib/grade'
import { canSpeak, speak } from '../lib/speech'

export function Speaker({ text, big }: { text: string; big?: boolean }) {
  if (!canSpeak) return null
  return (
    <button type="button" className={big ? 'speaker big' : 'speaker'} aria-label={`${text} 발음 듣기`} onClick={() => speak(text)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500H4Z" fill="currentColor" />
        <path d="M15 9a4.200 4.200 0 0 1 0 6M17.500 6.500a7.800 7.800 0 0 1 0 11" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" />
      </svg>
    </button>
  )
}

/** English handwriting paper: four guide lines with a red baseline. */
export const Ruled = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <p className={`ruled ${className}`} lang="en">
    {children}
  </p>
)

export function Bar({ value, label }: { value: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}>
      <span style={{ width: `${Math.min(100, value)}%` }} />
    </div>
  )
}

/** Round progress with something in the middle. */
export function Ring({ value, size, label, children }: { value: number; size: number; label: string; children?: ReactNode }) {
  const pct = Math.min(100, Math.max(0, value))
  return (
    <span className="ring" style={{ width: size, height: size }} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <circle cx="20" cy="20" r="17.500" />
        {pct > 0 && <circle className={pct === 100 ? 'fill full' : 'fill'} cx="20" cy="20" r="17.500" pathLength="100" strokeDasharray={`${pct} 100`} />}
      </svg>
      <span className="ring-in">{children}</span>
    </span>
  )
}

export const Letters = ({ marks, bad }: { marks: Mark[]; bad: 'extra' | 'missing' }) => (
  <span lang="en">
    {marks.map((m, i) => (
      <span key={i} className={m.ok ? undefined : bad}>
        {m.ch === ' ' ? '\u00a0' : m.ch}
      </span>
    ))}
  </span>
)

export function StudyShell({ back, title, done, total, pct = total ? (done / total) * 100 : 0, children }: {
  back: string
  title: string
  done: number
  total: number
  /** Bar position when it moves in finer steps than done / total. */
  pct?: number
  children: ReactNode
}) {
  useEffect(() => {
    // Braces matter: newer browsers return a promise here, which React would treat as a cleanup.
    window.scrollTo(0, 0)
    resetCombo()
  }, [])
  return (
    <div className="study">
      <header className="study-top">
        <a className="close" href={back} aria-label="그만하고 나가기">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </a>
        <Bar value={pct} label={`${title} 진행`} />
        <span className="count">
          {done} / {total}
        </span>
      </header>
      <main className="study-main">
        <h1 className="sr-only">{title}</h1>
        {children}
      </main>
    </div>
  )
}

/** Primary button that appears after an answer. Takes focus so Enter continues. */
export function NextButton({ onClick, children = '다음' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button
      type="button"
      className="btn primary wide"
      autoFocus
      // A held-down Enter key must not skip the explanation.
      onKeyDown={(e) => e.repeat && e.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
