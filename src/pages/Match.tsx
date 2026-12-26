import { useEffect, useState } from 'react'
import { StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { unitUse } from '../data/uses'
import type { Unit } from '../data/words'
import { addMatch, answerWord } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { update, useProgress } from '../lib/store'

const PAIRS = 6
interface Tile {
  id: string
  side: 'en' | 'ko'
  text: string
}

const deal = (unit: Unit): Tile[] =>
  shuffle(
    shuffle(unit.words)
      .slice(0, PAIRS)
      .flatMap((w): Tile[] => [
        { id: w.en, side: 'en', text: w.en },
        { id: w.en, side: 'ko', text: w.ko },
      ]),
  )

export function Match({ unit }: { unit: Unit }) {
  const best = useProgress().match[unit.id]
  const [tiles, setTiles] = useState(() => deal(unit))
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<number[]>([])
  const [gone, setGone] = useState<string[]>([])
  const [start, setStart] = useState(() => Date.now())
  const [now, setNow] = useState(start)
  const [final, setFinal] = useState<number | null>(null)
  const back = `#/unit/${unit.id}`

  useEffect(() => {
    if (final !== null) return
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [final])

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
    if (done.length === PAIRS) {
      const ms = Date.now() - start
      setFinal(ms)
      update((p) => addMatch(p, unit.id, ms))
    }
  }

  const again = () => {
    const t = Date.now()
    setTiles(deal(unit))
    setPicked(null)
    setGone([])
    setFinal(null)
    setStart(t)
    setNow(t)
  }

  return (
    <StudyShell back={back} title={`${unit.title} 짝 맞추기`} done={gone.length} total={PAIRS}>
      {final === null ? (
        <section className="question">
          <h2 className="ask">
            영어와 뜻을 짝지어 보세요
            <span className="timer">{(Math.max(0, now - start) / 1000).toFixed(1)}초</span>
          </h2>
          <UseNote use={unitUse(unit)} />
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
        </section>
      ) : (
        <section className="done">
          <p className="big">{(final / 1000).toFixed(1)}초 만에 모두 맞췄어요.</p>
          {best !== undefined && <p>최고 기록 {(best / 1000).toFixed(1)}초</p>}
          <button type="button" className="btn primary" onClick={again}>
            한 번 더 하기
          </button>
          <a className="btn" href={back}>
            묶음으로 돌아가기
          </a>
        </section>
      )}
    </StudyShell>
  )
}
