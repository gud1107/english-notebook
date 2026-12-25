import { isStarred, toggleStar } from '../lib/progress'
import { update, useProgress } from '../lib/store'

/** Puts a word or sentence into the learner's own list, or takes it out. */
export function Bookmark({ word, name = word, label }: {
  /** Key of a word or sentence. */
  word: string
  name?: string
  label?: boolean
}) {
  const on = isStarred(useProgress(), word)
  return (
    <button
      type="button"
      className={`bookmark ${on ? 'is-on' : ''} ${label ? 'with-label' : ''}`}
      aria-pressed={on}
      aria-label={`${name} 내 단어장에 담기`}
      onClick={() => update((p) => toggleStar(p, word))}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6.500 4h11v16L12 15.800 6.500 20V4Z" strokeWidth="1.800" strokeLinejoin="round" />
      </svg>
      {label && (on ? '내 단어장에 담았어요' : '내 단어장에 담기')}
    </button>
  )
}
