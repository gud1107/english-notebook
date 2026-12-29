import { useState } from 'react'
import { FlashCard } from '../components/FlashCard'
import { LevelTag, Tools } from '../components/Level'
import { MatchBoard } from '../components/MatchBoard'
import { ModePicker, modeSummary } from '../components/ModePicker'
import { NextButton, Ruled, Speaker, StudyShell } from '../components/ui'
import { UseNote } from '../components/UseNote'
import { WordQuestion, type Kind } from '../components/WordQuestion'
import { levelByNumber } from '../data/levels'
import { unitUse, wordUse } from '../data/uses'
import type { Unit, Word } from '../data/words'
import { afterMistake, chosenModes, harderKind, kindOfMode, planFor, type StudyMode } from '../lib/modes'
import { answerWord, LEARNED, seeWord, setVia, wordState } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { getProgress, update, useProgress } from '../lib/store'

/** How many words are in play at once, so beginners are not flooded. */
const WINDOW = 4
/** Pairs in a matching round, and how many answers come between two rounds. */
const PAIRS = 5
const MATCH_EVERY = 7

interface Task {
  word: Word
  plan: StudyMode[]
}
interface Session {
  modes: StudyMode[]
  words: Word[]
  tasks: Task[]
  steps: number
  /** Matching rounds, when matching is the only way chosen. */
  rounds: Word[][]
}

/** Words that are not learned yet, or all of them again in other ways. Built from saved data, so studying always resumes. */
function begin(unit: Unit): Session {
  const p = getProgress()
  const modes = chosenModes(p.settings.modes)
  const open = unit.words.filter((w) => wordState(p, w.en).level < LEARNED)
  const words = open.length ? open : shuffle(unit.words)
  const tasks = words.map((word) => ({ word, plan: planFor(p.words[word.en], modes) })).filter((t) => t.plan.length)
  const rounds = tasks.length ? [] : Array.from({ length: Math.ceil(words.length / PAIRS) }, (_, i) => words.slice(i * PAIRS, (i + 1) * PAIRS))
  return { modes, words, tasks, rounds, steps: tasks.reduce((n, t) => n + t.plan.length, 0) || rounds.length }
}

const kindOf = (t: Task | undefined): Kind | null =>
  !t || t.plan[0] === 'cards' ? null : kindOfMode(t.plan[0], wordState(getProgress(), t.word.en).level)

export function Learn({ unit }: { unit: Unit }) {
  const p = useProgress()
  const [round, setRound] = useState(0)
  const [s, setS] = useState(() => begin(unit))
  const [turn, setTurn] = useState(0)
  /** Words missed in this session stay marked for review even when they are right a minute later. */
  const [missed, setMissed] = useState<string[]>([])
  const [seen, setSeen] = useState<Word[]>([])
  const [sinceMatch, setSinceMatch] = useState(0)
  const [note, setNote] = useState('')
  // Fixed per turn: saving the answer changes the level while the feedback is still on screen.
  const [kind, setKind] = useState<Kind | null>(() => kindOf(s.tasks[0]))
  const [picking, setPicking] = useState(false)
  const back = `#/unit/${unit.id}`
  const task = s.tasks[0]
  const left = s.tasks.reduce((n, t) => n + t.plan.length, 0) || s.rounds.length
  const matching = !task ? s.rounds[0] : s.modes.includes('match') && sinceMatch >= MATCH_EVERY && seen.length >= PAIRS ? seen.slice(-PAIRS) : undefined

  const show = (tasks: Task[]) => {
    setS({ ...s, tasks })
    setTurn(turn + 1)
    setKind(kindOf(tasks[0]))
    setNote('')
  }
  const next = (ok: boolean, again = !ok) => {
    const [{ word, plan }, ...rest] = s.tasks
    update((x) => setVia(x, word.en, plan[0]))
    if (again) setMissed([...missed, word.en])
    const todo = again ? afterMistake(plan, s.modes) : plan.slice(1)
    if (todo.length) rest.splice(Math.min(WINDOW - 1, rest.length), 0, { word, plan: todo })
    if (!seen.includes(word)) setSeen([...seen, word])
    setSinceMatch(sinceMatch + 1)
    show(rest)
  }
  const endMatch = () => {
    setSinceMatch(0)
    // The words of this round make room for others in the next one.
    setSeen(seen.slice(0, -PAIRS))
    if (!task) setS({ ...s, rounds: s.rounds.slice(1) })
    setTurn(turn + 1)
  }
  const restart = () => {
    const fresh = begin(unit)
    setS(fresh)
    setMissed([])
    setSeen([])
    setSinceMatch(0)
    setKind(kindOf(fresh.tasks[0]))
    setTurn(turn + 1)
    setRound(round + 1)
    setPicking(false)
  }
  const swap = s.tasks.length > 1 ? () => show([...s.tasks.slice(1), task]) : undefined
  const more = kind ? harderKind(kind) : 'ko-en'
  const harder = more && (() => {
    setKind(more)
    setTurn(turn + 1)
    setNote('더 어려운 방식으로 바꿨어요')
  })

  const title = `${unit.title} 학습`
  const total = s.words.length
  const finished = total - new Set(s.tasks.map((t) => t.word.en)).size - s.rounds.flat().length
  if (!task && !matching) {
    const open = unit.words.filter((w) => wordState(p, w.en).level < LEARNED).length
    const typed = s.modes.includes('spell') || s.modes.includes('listen')
    return (
      <StudyShell back={back} title={title} done={total} total={total}>
        <section className="done">
          <Ruled className="center">Well done!</Ruled>
          <p className="big">
            단어 {total}개를 {s.modes.length > 1 ? '여러 방식으로 섞어서' : ''} 공부했어요.
          </p>
          <p>
            {open === 0
              ? `이 묶음의 단어 ${unit.words.length}개를 모두 쓸 수 있게 됐어요. 내일 복습에서 다시 만나요.`
              : typed
                ? `아직 익히는 중인 단어가 ${open}개 있어요. 한 번 더 하면 그 단어부터 나와요.`
                : `스펠링 쓰기나 받아쓰기를 함께 고르면 남은 ${open}개도 '익힘'으로 올라가요.`}
          </p>
          <button type="button" className="btn primary" onClick={restart}>
            {open === 0 ? '다른 방식으로 한 번 더' : '한 번 더 하기'}
          </button>
          <ModePicker />
          <a className="btn" href={`${back}/test`}>
            테스트로 확인하기
          </a>
          <a className="btn" href={back}>
            묶음으로 돌아가기
          </a>
        </section>
      </StudyShell>
    )
  }

  return (
    <StudyShell back={back} title={title} done={finished} total={total} pct={Math.max(0, 1 - left / s.steps) * 100}>
      <LevelTag level={levelByNumber(unit.level)} />
      {matching ? (
        <section className="question" key={`match-${turn}`}>
          <h2 className="ask">영어와 뜻을 짝지어 보세요</h2>
          <UseNote use={unitUse(unit)} />
          <MatchBoard words={matching} onDone={() => setTimeout(endMatch, 350)} />
        </section>
      ) : !p.words[task.word.en] ? (
        <Intro key={task.word.en} word={task.word} pron={p.settings.pron} />
      ) : kind ? (
        <WordQuestion
          key={`${round}-${turn}`}
          word={task.word}
          kind={kind}
          pool={unit.words}
          copy
          retry={missed.includes(task.word.en)}
          tools={<Tools swap={swap} harder={harder} note={note} />}
          onNext={next}
        />
      ) : (
        <section className="question" key={`${round}-${turn}`}>
          <h2 className="ask">이 단어의 뜻을 알고 있나요?</h2>
          <UseNote use={wordUse(task.word)} />
          <FlashCard
            word={task.word}
            onAnswer={(known) => {
              update((x) => answerWord(x, task.word.en, known, 'card'))
              next(known)
            }}
          />
          <Tools swap={swap} harder={harder} note={note} />
        </section>
      )}
      <details className="how" open={picking} onToggle={(e) => setPicking(e.currentTarget.open)}>
        <summary>학습 방식: {modeSummary(s.modes)}</summary>
        {picking && (
          <>
            <ModePicker />
            <button type="button" className="btn" onClick={restart}>
              고른 방식으로 바꾸기
            </button>
          </>
        )}
      </details>
    </StudyShell>
  )
}

function Intro({ word, pron }: { word: Word; pron: boolean }) {
  return (
    <section className="question">
      <h2 className="ask">새 단어</h2>
      <UseNote use={wordUse(word)} />
      <div className="prompt">
        <Ruled className="center">{word.en}</Ruled>
        <Speaker text={word.en} />
      </div>
      <p className="meaning">
        {word.ko}
        {pron && <span className="pron">{word.pron}</span>}
      </p>
      <p className="example">
        <span lang="en">{word.ex}</span>
        <span className="sub">{word.exKo}</span>
      </p>
      <NextButton onClick={() => update((p) => seeWord(p, word.en))}>확인했어요, 문제 풀기</NextButton>
    </section>
  )
}
