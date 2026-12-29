import type { Kind } from '../components/WordQuestion'
import { WordRun } from '../components/WordRun'
import type { Unit } from '../data/words'
import { addTest } from '../lib/progress'
import { shuffle } from '../lib/quiz'
import { canSpeak } from '../lib/speech'
import { update } from '../lib/store'

const stepsOf = (unit: Unit, kind: Kind) => () => shuffle(unit.words).map((word) => ({ word, kind }))

export const SpellSession = ({ unit }: { unit: Unit }) => (
  <WordRun
    title={`${unit.title} 받아쓰기`}
    back={`#/unit/${unit.id}`}
    makeSteps={stepsOf(unit, canSpeak ? 'listen' : 'spell')}
    pool={() => unit.words}
    copy
  />
)

export const SentenceSession = ({ unit }: { unit: Unit }) => (
  <WordRun title={`${unit.title} 문장 만들기`} back={`#/unit/${unit.id}`} makeSteps={stepsOf(unit, 'order')} pool={() => unit.words} />
)

export const HearSession = ({ unit }: { unit: Unit }) => (
  <WordRun title={`${unit.title} 문장 듣기`} back={`#/unit/${unit.id}`} makeSteps={stepsOf(unit, 'hear')} pool={() => unit.words} />
)

export const SaySession = ({ unit }: { unit: Unit }) => (
  <WordRun title={`${unit.title} 말로 답하기`} back={`#/unit/${unit.id}`} makeSteps={stepsOf(unit, 'say')} pool={() => unit.words} />
)

export const SpeakSession = ({ unit }: { unit: Unit }) => (
  <WordRun title={`${unit.title} 말하기`} back={`#/unit/${unit.id}`} makeSteps={stepsOf(unit, 'speak')} pool={() => unit.words} />
)

const TEST_KINDS: Kind[] = ['en-ko', 'en-ko', 'ko-en', 'ko-en', 'cloze', 'cloze', 'spell', 'spell', 'spell', 'spell']

export const TestSession = ({ unit }: { unit: Unit }) => (
  <WordRun
    title={`${unit.title} 테스트`}
    back={`#/unit/${unit.id}`}
    makeSteps={() => shuffle(unit.words).map((word, i) => ({ word, kind: TEST_KINDS[i % TEST_KINDS.length] }))}
    pool={() => unit.words}
    fixed
    onFinish={(score, total) => update((p) => addTest(p, { unit: unit.id, at: Date.now(), score, total }))}
  />
)
