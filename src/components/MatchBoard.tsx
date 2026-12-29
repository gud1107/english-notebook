import { useEffect, useState } from 'react'
import type { Word } from '../data/words'
import { answerWord } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { update } from '../lib/store'

interface Tile {
  id: string
  side: 'en' | 'ko'
  text: string
}

/** English and Korean tiles to pair up. Remount with a new `key` for a new round. */
export function MatchBoard({ words, onPair, onDone }: { words: readonly Word[]; onPair?: (found: number) => void; onDone: () => void }) {
  const [tiles] = useState(() =>
    shuffle(
      words.flatMap((w): Tile[] => [
        { id: w.en, side: 'en', text: w.en },
        { id: w.en, side: 'ko', text: w.ko },
      ]),
    ),
  )
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number[]>([])
  const [gone, setGone] = useState<string[]>([])

  useEffect(() => {
    if (!wrong.length) return
    const t = setTimeout(() => setWrong([]), 500)
    return () => clearTimeout(t)
  }, [wrong])

  const tap = (i: number) => {
    if (wrong.length) return
    if (picked === null) return setPicked(i)
    setPicked(null)
    if (picked === i) return
    if (tiles[picked].id !== tiles[i].id) return setWrong([picked, i])
    const id = tiles[i].id
    const done = [...gone, id]
    setGone(done)
    update((p) => answerWord(p, id, true, 'card'))
    onPair?.(done.length)
    if (done.length === words.length) onDone()
  }

  return (
    <div className="match">
      {tiles.map((t, i) => (
        <button
          key={`${t.id}-${t.side}`}
          type="button"
          lang={t.side}
          className={`match-tile ${picked === i ? 'picked' : ''} ${wrong.includes(i) ? 'wrong' : ''}`}
          aria-pressed={picked === i}
          disabled={gone.includes(t.id)}
          onClick={() => tap(i)}
        >
          {t.text}
        </button>
      ))}
    </div>
  )
}
