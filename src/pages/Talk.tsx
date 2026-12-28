import { useEffect, useRef, useState } from 'react'
import { Bookmark } from '../components/Bookmark'
import { Star } from '../components/Feedback'
import { Mascot } from '../components/Mascot'
import { MicButton, MicPrivacy, useMic } from '../components/Mic'
import { NextButton, Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { talkSentence } from '../data/sentences'
import type { Talk } from '../data/talks'
import { talkUse } from '../data/uses'
import { react } from '../lib/fx'
import { worn } from '../lib/goals'
import { adviceFor, checkNeeds, hasHangul } from '../lib/grade'
import { checkGrammar, type Problem } from '../lib/grammarCheck'
import { OFFLINE } from '../lib/offline'
import { canListen } from '../lib/listen'
import { answerSentence } from '../lib/progress'
import { speak } from '../lib/speech'
import { getProgress, update, useProgress } from '../lib/store'

interface Said {
  text: string
  /** Right without looking at the model answer. */
  alone: boolean
  advice: string[]
}

export function TalkSession({ talk }: { talk: Talk }) {
  const [said, setSaid] = useState<Said[]>([])
  /** The current answer is right and its feedback is on screen. */
  const [passed, setPassed] = useState(false)
  const turn = passed ? said.length - 1 : said.length
  const finished = turn === talk.turns.length
  const line = finished ? talk.end : talk.turns[turn].them
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (getProgress().settings.sound) speak(line[0])
  }, [line])
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [said.length, passed])

  const answer = (s: Said) => {
    setSaid([...said, s])
    setPassed(true)
  }

  return (
    <StudyShell back="#/talk" title={talk.title} done={said.length} total={talk.turns.length}>
      <section className="question talk">
        <h2 className="ask">
          {talk.title}
          <span>상대: {talk.who}</span>
        </h2>
        <UseNote use={talkUse(talk)} />
        <ol className="chat" aria-live="polite">
          {talk.turns.slice(0, turn + 1).map((t, i) => (
            <Lines key={i} them={t.them} mine={said[i]?.text} />
          ))}
          {finished && <Lines them={talk.end} />}
        </ol>
        {finished ? (
          <Result talk={talk} said={said} onAgain={() => setSaid([])} />
        ) : passed ? (
          <Good talk={talk} turn={turn} said={said[turn]} onNext={() => setPassed(false)} />
        ) : (
          <Answer key={turn} talk={talk} turn={turn} onAnswer={answer} />
        )}
        <div ref={end} />
      </section>
    </StudyShell>
  )
}

function Lines({ them: [en, ko], mine }: { them: [string, string]; mine?: string }) {
  const [show, setShow] = useState(false)
  return (
    <>
      <li className="them">
        <Speaker text={en} />
        <div>
          <p lang="en">{en}</p>
          {show ? (
            <p className="sub">{ko}</p>
          ) : (
            <button type="button" className="link small" onClick={() => setShow(true)}>
              뜻 보기
            </button>
          )}
        </div>
      </li>
      {mine && (
        <li className="me" lang="en">
          {mine}
        </li>
      )}
    </>
  )
}

/** The learner answers in their own words, by voice or by typing. */
function Answer({ talk, turn, onAnswer }: { talk: Talk; turn: number; onAnswer: (s: Said) => void }) {
  const { goal, need, model } = talk.turns[turn]
  const id = talkSentence(talk, turn).en
  const [text, setText] = useState('')
  const [checks, setChecks] = useState<ReturnType<typeof checkNeeds> | null>(null)
  const [tries, setTries] = useState(0)
  const [shown, setShown] = useState(false)
  const [note, setNote] = useState('')

  const send = (answer: string, spoken: boolean) => {
    if (!answer.trim()) return
    if (hasHangul(answer)) return setNote('한글이 섞여 있어요. 영어로 써 보세요.')
    const result = checkNeeds(answer, need)
    if (result.every((x) => x.ok)) {
      react(true)
      update((p) => answerSentence(p, id, true, Date.now(), shown))
      return onAnswer({ text: answer.trim(), alone: !shown, advice: adviceFor(answer, spoken) })
    }
    react(false)
    setText(answer)
    setChecks(result)
    setTries(tries + 1)
    setNote('')
  }
  const mic = useMic((guesses) => {
    // Any guess that fits is what the learner most likely said.
    send(guesses.find((g) => checkNeeds(g, need).every((x) => x.ok)) ?? guesses[0], true)
  })
  const showModel = () => {
    setShown(true)
    update((p) => answerSentence(p, id, false))
  }

  return (
    <div className="answer">
      <p className="goal">{goal}</p>
      {checks && (
        <div className="checks" role="status">
          <p>
            <b>{tries > 1 ? '아직 빠진 내용이 있어요' : '이 내용을 넣어 다시 말해 보세요'}</b>
          </p>
          <ul>
            {checks.map((c) => (
              <li key={c.label} className={c.ok ? 'good' : 'bad'}>
                {c.ok ? '들어 있어요' : '빠졌어요'}: {c.label}
              </li>
            ))}
          </ul>
        </div>
      )}
      {shown && (
        <div className="level-sample">
          <Speaker text={model[0]} />
          <p>
            <span lang="en">{model[0]}</span>
            <span className="sub">{model[1]} 이 문장을 보고 따라 해 보세요.</span>
          </p>
        </div>
      )}
      {canListen && (
        <div className="speak">
          <MicButton mic={mic} help="마이크를 누르고 대답해 보세요." />
        </div>
      )}
      <form
        className="reply"
        onSubmit={(e) => {
          e.preventDefault()
          send(text, false)
        }}
      >
        <input
          lang="en" value={text} onChange={(e) => setText(e.target.value)} aria-label="영어로 대답하기" placeholder="영어로 써도 돼요"
          autoComplete="off" autoCapitalize="sentences" spellCheck={false} maxLength={200}
        />
        <button type="submit" className="btn primary" disabled={!text.trim()}>
          보내기
        </button>
      </form>
      {note && (
        <p className="warn" role="alert">
          {note}
        </p>
      )}
      {!shown && (
        <button type="button" className="link" onClick={showModel}>
          모르겠어요, 예시 답 보기
        </button>
      )}
      <MicPrivacy />
    </div>
  )
}

function Good({ talk, turn, said, onNext }: { talk: Talk; turn: number; said: Said; onNext: () => void }) {
  const s = talkSentence(talk, turn)
  return (
    <div className="feedback is-good">
      <div role="status">
        <p className="verdict">{said.alone ? '잘 통했어요!' : '잘 따라 했어요!'}</p>
        {!said.alone && (
          <p className="again">
            <Star /> 다음에 다시 연습하도록 표시했어요
          </p>
        )}
        {said.advice.map((x) => (
          <p key={x}>{x}</p>
        ))}
        <p className="example">
          <span className="sub">이렇게도 말할 수 있어요</span>
          <span lang="en">{s.ex}</span>
          <span className="sub">{s.exKo}</span>
        </p>
        <Bookmark word={s.en} name={s.ex} label />
      </div>
      <NextButton onClick={onNext}>대화 이어 가기</NextButton>
    </div>
  )
}

function Result({ talk, said, onAgain }: { talk: Talk; said: Said[]; onAgain: () => void }) {
  const alone = said.filter((s) => s.alone).length
  return (
    <div className="done">
      <Mascot items={worn(useProgress())} size={120} />
      <p className="big">대화를 끝까지 이어 갔어요!</p>
      <p>
        {talk.turns.length}번 중 {alone}번은 예시를 보지 않고 대답했어요.
      </p>
      <GrammarCheck answers={said.map((s) => s.text)} />
      <button type="button" className="btn" onClick={onAgain}>
        처음부터 다시 하기
      </button>
      <a className="btn primary" href="#/talk">
        다른 대화 고르기
      </a>
    </div>
  )
}

/** Optional second look at the learner's own sentences. */
function GrammarCheck({ answers }: { answers: string[] }) {
  const [state, setState] = useState<'idle' | 'busy' | 'failed' | Problem[][]>('idle')
  const run = () => {
    setState('busy')
    checkGrammar(answers).then(setState, () => setState('failed'))
  }
  if (!Array.isArray(state))
    return (
      <div className="grammar-check">
        <button type="button" className="btn wide" disabled={state === 'busy'} onClick={run}>
          {state === 'busy' ? (OFFLINE ? '문법을 검사하고 있어요…' : '문법 검사기를 받고 있어요…') : '내가 쓴 문장 문법 검사하기'}
        </button>
        <p className="sub" role="status">
          {state === 'failed'
            ? OFFLINE
              ? '이 브라우저에서는 문법 검사기를 열지 못했어요. 크롬이나 엣지에서 열어 주세요.'
              : '문법 검사기를 받지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'
            : `${OFFLINE ? '' : '처음 한 번 약 8MB를 내려받아요. '}문장은 밖으로 보내지 않고 이 기기에서 검사해요.`}
        </p>
      </div>
    )
  const found = state.flat().length
  return (
    <div className="missed panel" role="status">
      <p>
        <b>{found ? `다시 볼 곳 ${found}개` : '눈에 띄는 실수가 없어요'}</b>
      </p>
      <ul>
        {answers.map((a, i) => (
          <li key={i}>
            <span lang="en">{a}</span>
            {state[i].map((x, k) => (
              <span key={k} className="bad">
                {x.kind}: {x.fix === null ? x.text : x.fix ? `${x.text} → ${x.fix}` : `${x.text} 빼기`}
              </span>
            ))}
          </li>
        ))}
      </ul>
      <p className="sub">자동 검사라서 놓치거나 잘못 짚을 때도 있어요.</p>
    </div>
  )
}
