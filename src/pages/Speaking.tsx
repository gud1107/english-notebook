import { Bookmark } from '../components/Bookmark'
import { Row } from '../components/UnitList'
import { Ruled, Speaker } from '../components/ui'
import { WordRun, type Step } from '../components/WordRun'
import type { Kind } from '../components/WordQuestion'
import { PATTERNS, type Pattern } from '../data/patterns'
import { patternSentences } from '../data/sentences'
import { SOUNDS } from '../data/sounds'
import { TALKS } from '../data/talks'
import { patternDone, talkDone } from '../lib/goals'
import { shuffle } from '../lib/quiz'
import { useProgress } from '../lib/store'

/** Tab with everything that is about sentences and speaking. */
export function Speaking() {
  const p = useProgress()
  const { level, purposes } = p.settings
  const wanted = (t: { purposes: string[] }) => t.purposes.some((x) => purposes.includes(x))
  const near = (x: { level: number }) => Math.abs(x.level - level)
  const talks = [...TALKS].sort((a, b) => Number(wanted(b)) - Number(wanted(a)) || near(a) - near(b))
  const patterns = [...PATTERNS].sort((a, b) => near(a) - near(b))
  const checked = SOUNDS.filter((s) => p.sounds[s.id]).length

  return (
    <>
      <h1>회화</h1>
      <p className="lead">문장으로 말하는 연습이에요. 마이크가 없으면 글자로 써도 돼요.</p>

      <h2 className="first">실전 회화</h2>
      <p className="sub">상황 속에서 직접 대답하면 빠진 내용과 더 좋은 표현을 알려 줘요.</p>
      <ol className="list">
        {talks.map((t, i) => {
          const done = talkDone(p, t)
          return (
            <Row
              key={t.id} href={`#/talk/${t.id}`} no={i + 1} title={t.title} sub={t.turns[0].them[0]}
              note={wanted(t) ? '내 목적' : `레벨 ${t.level}`} done={done} total={t.turns.length} pct={(done / t.turns.length) * 100}
            />
          )
        })}
      </ol>

      <h2>발음 진단</h2>
      <a className="due" href="#/sounds">
        <span>
          <b>R과 L, F와 P를 구별할 수 있나요?</b>
        </span>
        <span className="go">{checked ? '내 발음 보기' : '진단하기'}</span>
      </a>

      <h2>표현 패턴</h2>
      <p className="sub">틀 하나로 여러 문장을 만들어 입에 붙여요. 내 레벨과 가까운 것부터 보여요.</p>
      <ol className="list">
        {patterns.map((x, i) => {
          const done = patternDone(p, x)
          return (
            <Row
              key={x.id} href={`#/pattern/${x.id}`} no={i + 1} title={x.ko} sub={x.frame} note={`레벨 ${x.level}`}
              done={done} total={x.items.length} pct={(done / x.items.length) * 100}
            />
          )
        })}
      </ol>
    </>
  )
}

export function PatternPage({ pattern: x }: { pattern: Pattern }) {
  return (
    <>
      <a className="back" href="#/talk">
        회화 전체
      </a>
      <h1 className="sr-only">{x.frame}</h1>
      <section className="hero panel frame" style={{ '--letters': x.frame.length } as React.CSSProperties}>
        <p className="sub">표현 패턴</p>
        <Ruled>{x.frame}</Ruled>
        <p className="hero-ko">{x.ko}</p>
        <p>{x.tip}</p>
        <a className="btn primary" href={`#/pattern/${x.id}/go`}>
          이 패턴 연습하기
        </a>
      </section>
      <h2>이 패턴으로 만든 문장</h2>
      <ul className="words compact">
        {patternSentences(x).map((s) => (
          <li key={s.en}>
            <Speaker text={s.ex} />
            <div className="word">
              <span lang="en">{s.ex}</span>
              <span className="ko sub">{s.exKo}</span>
            </div>
            <Bookmark word={s.en} name={s.ex} />
          </li>
        ))}
      </ul>
    </>
  )
}

/** Put every sentence together first, then hear or say it. */
const patternSteps = (x: Pattern) => (): Step[] => {
  const s = patternSentences(x)
  const as = (kind: Kind) => (word: (typeof s)[number]) => ({ word, kind })
  return [...s.map(as('order')), ...shuffle(s).slice(0, 2).map(as('hear')), ...shuffle(s).slice(0, 3).map(as('speak'))]
}

export const PatternSession = ({ pattern: x }: { pattern: Pattern }) => (
  <WordRun title={x.frame} back={`#/pattern/${x.id}`} makeSteps={patternSteps(x)} pool={() => []} />
)
