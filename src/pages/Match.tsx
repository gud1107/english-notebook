import { useEffect, useState } from 'react'
import { LevelTag } from '../components/Level'
import { MatchBoard } from '../components/MatchBoard'
import { StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { levelByNumber } from '../data/levels'
import { unitUse } from '../data/uses'
import type { Unit } from '../data/words'
import { addMatch } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { update, useProgress } from '../lib/store'

const PAIRS = 6
const deal = (unit: Unit) => shuffle(unit.words).slice(0, PAIRS)

export function Match({ unit }: { unit: Unit }) {
  const best = useProgress().match[unit.id]
  const [words, setWords] = useState(() => deal(unit))
  const [found, setFound] = useState(0)
  const [start, setStart] = useState(() => Date.now())
  const [now, setNow] = useState(start)
  const [final, setFinal] = useState<number | null>(null)
  const back = `#/unit/${unit.id}`

  useEffect(() => {
    if (final !== null) return
    const t = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(t)
  }, [final])

  const finish = () => {
    const ms = Date.now() - start
    setFinal(ms)
    update((p) => addMatch(p, unit.id, ms))
  }

  const again = () => {
    const t = Date.now()
    setWords(deal(unit))
    setFound(0)
    setFinal(null)
    setStart(t)
    setNow(t)
  }

  return (
    <StudyShell back={back} title={`${unit.title} 짝 맞추기`} done={found} total={PAIRS}>
      {final === null ? (
        <section className="question">
          <h2 className="ask">
            영어와 뜻을 짝지어 보세요
            <span className="timer">{(Math.max(0, now - start) / 1000).toFixed(1)}초</span>
          </h2>
          <LevelTag level={levelByNumber(unit.level)} />
          <UseNote use={unitUse(unit)} />
          <MatchBoard key={start} words={words} onPair={setFound} onDone={finish} />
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
