import { Bar, Speaker } from '../components/ui'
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

  return (
    <>
      <a className="back" href="#/">
        단어 묶음 전체
      </a>
      <h1>{unit.title}</h1>
      <div className="unit-progress">
        <Bar value={s.pct} label="이 묶음 진도" />
        <span>
          {s.total}개 중 {s.learned}개 익힘
        </span>
      </div>

      <div className="modes">
        <a className="mode main" href={`${base}/learn`}>
          <b>학습하기</b>
          <span>처음이면 여기부터. 뜻 고르기에서 직접 쓰기까지 차근차근 가요.</span>
        </a>
        <a className="mode" href={`${base}/cards`}>
          <b>플래시카드</b>
          <span>뒤집으며 훑어보기</span>
        </a>
        <a className="mode" href={`${base}/spell`}>
          <b>받아쓰기</b>
          <span>듣고 스펠링 쓰기</span>
        </a>
        <a className="mode" href={`${base}/sentence`}>
          <b>문장 만들기</b>
          <span>단어를 순서대로 놓기</span>
        </a>
        <a className="mode" href={`${base}/match`}>
          <b>짝 맞추기</b>
          <span>{best ? `최고 기록 ${(best / 1000).toFixed(1)}초` : '영어와 뜻 연결하기'}</span>
        </a>
        <a className="mode" href={`${base}/test`}>
          <b>테스트</b>
          <span>{top !== null ? `최고 점수 ${top}점` : '10문제로 실력 확인'}</span>
        </a>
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
            </li>
          )
        })}
      </ul>
    </>
  )
}
