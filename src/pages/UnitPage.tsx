import { Bookmark } from '../components/Bookmark'
import { LevelTag } from '../components/Level'
import { ModePicker } from '../components/ModePicker'
import { Bar, Speaker } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { levelByNumber } from '../data/levels'
import { unitUse } from '../data/uses'
import type { Unit } from '../data/words'
import { LEARNED, unitStats, wordState } from '../lib/progress'
import { useProgress } from '../lib/store'

const LEVELS = ['아직', '낯익음', '뜻을 앎', '익힘']

export function UnitPage({ unit }: { unit: Unit }) {
  const p = useProgress()
  const s = unitStats(p, unit)
  const best = p.match[unit.id]
  const tests = p.tests.filter((t) => t.unit === unit.id)
  const top = tests.length ? Math.max(...tests.map((t) => Math.round((t.score / t.total) * 100))) : null
  const base = `#/unit/${unit.id}`
  const modes = [
    { id: 'cards', name: '플래시카드', about: '뒤집으며 훑어보기', icon: 'M4 8h12v11H4zM8 8V5h12v11h-4' },
    { id: 'spell', name: '받아쓰기', about: '듣고 스펠링 쓰기', icon: 'm5 19 1-4L16.500 4.500l3 3L9 18l-4 1ZM14 7l3 3' },
    { id: 'hear', name: '문장 듣기', about: '듣고 문장 맞추기', icon: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3.500v6H4zM16.500 14H20v6h-3.500z' },
    { id: 'say', name: '말로 답하기', about: '뜻을 보고 단어 말하기', icon: 'M4 5h16v11h-8l-4.500 4v-4H4zM8.500 9h7M8.500 12h4.500' },
    { id: 'speak', name: '예문 읽기', about: '예문 소리 내어 읽기', icon: 'M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3' },
    { id: 'sentence', name: '문장 만들기', about: '단어를 순서대로 놓기', icon: 'M4 6h7v5H4zM14 6h6v5h-6zM4 14h5v5H4zM12 14h8v5h-8z' },
    { id: 'match', name: '짝 맞추기', about: best ? `최고 기록 ${(best / 1000).toFixed(1)}초` : '영어와 뜻 연결하기', icon: 'M9.500 14.500l5-5M8 11l-2.500 2.500a3.500 3.500 0 0 0 5 5L13 16M11 8l2.500-2.500a3.500 3.500 0 0 1 5 5L16 13' },
    { id: 'test', name: '테스트', about: top !== null ? `최고 점수 ${top}점` : '10문제로 실력 확인', icon: 'M6 3.500h12v17H6zM9 8.500h6M9 12h6M9 15.500h3' },
  ]

  return (
    <>
      <a className="back" href="#/">
        단어 묶음 전체
      </a>
      <h1>{unit.title}</h1>
      <LevelTag level={levelByNumber(unit.level)} />
      <UseNote use={unitUse(unit)} />
      <div className="unit-progress">
        <Bar value={s.pct} label="이 묶음 진도" />
        <span>
          {s.total}개 중 {s.learned}개 익힘
        </span>
      </div>

      <a className="btn primary wide lead-btn" href={`${base}/learn`}>
        {s.learned === s.total ? '다른 방식으로 다시 학습하기' : '학습하기'}
      </a>
      <ModePicker />
      <p className="sub">고른 방식을 섞어서 내요. 새 단어와 틀린 단어는 쉬운 방식부터, 이미 익힌 단어는 지난번과 다른 방식으로 나와요.</p>
      <h2>하나만 골라서 하기</h2>
      <div className="modes">
        {modes.map((m) => (
          <a key={m.id} className="mode" href={`${base}/${m.id}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={m.icon} />
            </svg>
            <span>
              <b>{m.name}</b>
              <span className="sub">{m.about}</span>
            </span>
          </a>
        ))}
      </div>

      <h2>단어 목록</h2>
      <ul className="words">
        {unit.words.map((w) => {
          const level = Math.min(LEARNED, wordState(p, w.en).level)
          return (
            <li key={w.en}>
              <Speaker text={w.en} />
              <div className="word">
                <b lang="en">{w.en}</b>
                {p.settings.pron && <span className="pron">{w.pron}</span>}
                <span className="ko">{w.ko}</span>
              </div>
              <div className="ex">
                <span lang="en">{w.ex}</span>
                <span className="sub">{w.exKo}</span>
              </div>
              <span className={`level l${level}`}>{LEVELS[level]}</span>
              <Bookmark word={w.en} />
            </li>
          )
        })}
      </ul>
    </>
  )
}
