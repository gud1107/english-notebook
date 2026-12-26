import { useEffect, useMemo, useState } from 'react'
import { Choice } from '../components/Choice'
import { Feedback } from '../components/Feedback'
import { SayInput } from '../components/SayInput'
import { Bar, NextButton, Ruled, Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { SOUNDS, type Sound } from '../data/sounds'
import { SOUND_USE } from '../data/uses'
import { react } from '../lib/fx'
import { canListen } from '../lib/listen'
import { answerSound } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { canSpeak, speak } from '../lib/speech'
import { update, useProgress } from '../lib/store'

const share = (s?: { ok: number; no: number }) => (s ? Math.round((s.ok / (s.ok + s.no)) * 100) : null)
/** Below this a sound is worth practising. */
const WEAK = 80

export function Sounds() {
  const p = useProgress()
  const rows = SOUNDS.map((s) => ({ s, pct: share(p.sounds[s.id]) })).sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101))
  return (
    <>
      <a className="back" href="#/talk">
        회화 전체
      </a>
      <h1>발음 진단</h1>
      <p className="lead">
        한국인이 헷갈리기 쉬운 소리 8가지를 듣고 말해 봐요. 말하기는 브라우저가 어떤 단어로 알아듣는지로 판단하니 참고로만 봐 주세요.
      </p>
      <a className="btn primary" href="#/sounds/all">
        진단 시작하기 (16문제)
      </a>
      <ul className="levels">
        {rows.map(({ s, pct }) => (
          <li key={s.id}>
            <h2>
              {s.title}
              {pct !== null && <span className={`sub ${pct < WEAK ? 'bad' : 'good'}`}>{pct < WEAK ? '연습이 필요해요' : '잘하고 있어요'}</span>}
            </h2>
            <p>{s.tip}</p>
            <ul className="pairs">
              {s.pairs.map(([a, aKo, b, bKo]) => (
                <li key={a}>
                  {[[a, aKo], [b, bKo]].map(([en, ko]) => (
                    <span key={en}>
                      <Speaker text={en} />
                      <span>
                        <b lang="en">{en}</b>
                        <span className="sub">{ko}</span>
                      </span>
                    </span>
                  ))}
                </li>
              ))}
            </ul>
            <div className="level-foot">
              <div>
                <p>{pct === null ? '아직 진단하지 않았어요' : `정답률 ${pct}%`}</p>
                <Bar value={pct ?? 0} label={`${s.title} 정답률`} />
              </div>
              <a className="btn" href={`#/sounds/${s.id}`}>
                이 소리 연습하기
              </a>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}

interface Q {
  sound: Sound
  say: boolean
  word: [en: string, ko: string]
  rival: [en: string, ko: string]
}

function question(sound: Sound, say: boolean, pair: Sound['pairs'][number], flip = Math.random() < 0.5): Q {
  const [a, aKo, b, bKo] = pair
  return flip ? { sound, say, word: [b, bKo], rival: [a, aKo] } : { sound, say, word: [a, aKo], rival: [b, bKo] }
}

/** Without a microphone there are only listening questions. The first pair is the one browsers recognise best. */
function questions(only?: Sound): Q[] {
  if (only)
    return shuffle([
      ...only.pairs.flatMap((x) => [question(only, false, x, false), question(only, false, x, true)]),
      ...(canListen ? [question(only, true, only.pairs[0], false), question(only, true, only.pairs[0], true)] : []),
    ])
  return shuffle(SOUNDS).flatMap((s) => {
    const [first, ...rest] = s.pairs
    const [other] = shuffle(rest)
    return [question(s, false, other), question(s, canListen, first)]
  })
}

export function SoundSession({ sound }: { sound?: Sound }) {
  const [list, setList] = useState(() => questions(sound))
  const [results, setResults] = useState<(boolean | null)[]>([])
  const q = list[results.length]
  const title = sound ? `${sound.title} 연습` : '발음 진단'

  if (!canSpeak)
    return (
      <StudyShell back="#/sounds" title={title} done={0} total={0}>
        <p>이 브라우저는 영어 소리를 들려주지 못해요. 크롬이나 사파리에서 열어 주세요.</p>
      </StudyShell>
    )
  if (q)
    return (
      <StudyShell back="#/sounds" title={title} done={results.length} total={list.length}>
        <SoundQuestion key={results.length} q={q} onNext={(ok) => setResults([...results, ok])} />
      </StudyShell>
    )

  const weak = [...new Set(list.filter((_, i) => results[i] === false).map((x) => x.sound))]
  return (
    <StudyShell back="#/sounds" title={title} done={list.length} total={list.length}>
      <section className="done">
        <p className="big">
          {results.filter((x) => x !== null).length}문제 중 {results.filter(Boolean).length}개를 맞혔어요
        </p>
        {weak.length > 0 ? (
          <>
            <p>이 소리를 더 연습하면 좋아요.</p>
            <ul className="missed panel">
              {weak.map((s) => (
                <li key={s.id}>
                  <b>{s.title}</b>
                  <span>{s.tip}</span>
                  {!sound && (
                    <a className="go" href={`#/sounds/${s.id}`}>
                      연습하기
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p>헷갈린 소리가 없었어요.</p>
        )}
        <button
          type="button"
          className="btn"
          onClick={() => {
            setList(questions(sound))
            setResults([])
          }}
        >
          다시 하기
        </button>
        <a className="btn primary" href="#/sounds">
          내 발음 보기
        </a>
      </section>
    </StudyShell>
  )
}

function SoundQuestion({ q, onNext }: {
  q: Q
  /** null = skipped */
  onNext: (ok: boolean | null) => void
}) {
  const [ok, setOk] = useState<boolean | null>(null)
  const [combo, setCombo] = useState(0)
  const [en, ko] = q.word
  const options = useMemo(() => shuffle([q.word, q.rival]).map(([key, meaning]) => ({ key, label: `${key} (${meaning})` })), [q])
  useEffect(() => {
    if (!q.say) speak(en)
  }, [q, en])
  const answer = (right: boolean) => {
    setOk(right)
    setCombo(react(right))
    update((p) => answerSound(p, q.sound.id, right))
  }
  return (
    <section className="question">
      <h2 className="ask">
        {q.say ? '소리 내어 말해 보세요' : '어떤 단어로 들리나요?'}
        <span>{q.sound.title}</span>
      </h2>
      <UseNote use={SOUND_USE} />
      {q.say ? (
        <>
          <div className="prompt">
            <Ruled className="center">{en}</Ruled>
            <Speaker text={en} />
          </div>
          <p className="meaning small center">{ko}</p>
          <SayInput word={en} rival={q.rival[0]} onAnswer={answer} other={{ label: '건너뛰기', onClick: () => onNext(null) }} />
        </>
      ) : (
        <>
          <div className="prompt">
            <Speaker text={en} big />
          </div>
          <Choice options={options} answer={en} lang="en" onAnswer={answer} />
        </>
      )}
      {ok !== null && (
        <Feedback ok={ok} combo={combo} mark={false} action={<NextButton onClick={() => onNext(ok)} />}>
          <p>{q.sound.tip}</p>
        </Feedback>
      )}
    </section>
  )
}
