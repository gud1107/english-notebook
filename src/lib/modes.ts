import type { Kind } from '../components/WordQuestion'
import { canListen } from './listen'
import { LEARNED, type WordState } from './progress'
import { shuffle } from './quiz'
import { canSpeak } from './speech'

/** The ways to study a word that the "learn" screen mixes. */
export const STUDY_MODES = [
  { id: 'cards', name: '플래시카드', step: 0 },
  { id: 'choice', name: '뜻 고르기', step: 0 },
  { id: 'cloze', name: '빈칸 채우기', step: 1 },
  { id: 'match', name: '짝 맞추기', step: 1 },
  { id: 'spell', name: '스펠링 쓰기', step: 2 },
  { id: 'listen', name: '받아쓰기', step: 2 },
  { id: 'order', name: '문장 만들기', step: 2 },
  { id: 'hear', name: '문장 듣기', step: 2 },
  { id: 'say', name: '말하기', step: 2 },
] as const
export type StudyMode = (typeof STUDY_MODES)[number]['id']

/** What this browser can do. */
export const usableModes = STUDY_MODES.filter(({ id }) => ((id === 'listen' || id === 'hear') && !canSpeak ? false : id !== 'say' || canListen))

/** The chosen ways. Nothing chosen, or nothing that works here = everything mixed. */
export function chosenModes(saved: readonly string[]): StudyMode[] {
  const all = usableModes.map((m) => m.id)
  const some = all.filter((id) => saved.includes(id))
  return some.length ? some : all
}

const TYPED: StudyMode[] = ['spell', 'listen']
const BASIC: StudyMode[] = ['cards', 'choice']
const MIDDLE: StudyMode[] = ['choice', 'cloze']
const HARD: StudyMode[] = ['spell', 'listen', 'order', 'hear', 'say']

/**
 * Which ways a word goes through in this session.
 *   new, missed or due for review   from the basics up
 *   recognised                      skips the basics
 *   learned                         once, in another way than last time
 * A word only counts as learned after it was typed, so typing is added whenever it is chosen.
 */
export function planFor(w: WordState | undefined, modes: readonly StudyMode[], now = Date.now()): StudyMode[] {
  const own = modes.filter((m) => m !== 'match')
  if (!own.length) return []
  const plan: StudyMode[] = []
  const add = (from: readonly StudyMode[]) => {
    const fits = shuffle(own.filter((m) => from.includes(m) && !plan.includes(m)))
    const next = fits.find((m) => m !== w?.via) ?? fits[0]
    if (next) plan.push(next)
  }
  const level = w?.level ?? 0
  const review = !!w?.miss || (level >= LEARNED && (w?.due ?? 0) <= now)
  if (level >= LEARNED && !review) add(own)
  else {
    if (level < 2 || review) add(BASIC)
    if (level < LEARNED) add(MIDDLE)
    add(HARD)
    if (!plan.some((m) => TYPED.includes(m))) add(TYPED)
  }
  if (!plan.length) add(own)
  return plan
}

/** After a mistake: the basics once more before the same way comes again. */
export function afterMistake(plan: readonly StudyMode[], modes: readonly StudyMode[]): StudyMode[] {
  const basic = shuffle(modes.filter((m) => BASIC.includes(m) && m !== plan[0]))[0]
  return basic && !BASIC.includes(plan[0]) ? [basic, ...plan] : [...plan]
}

export const kindOfMode = (mode: StudyMode, level: number): Kind =>
  mode === 'choice' ? (level === 0 ? 'en-ko' : 'ko-en') : (mode as Exclude<StudyMode, 'cards' | 'choice' | 'match'>)

/** The next harder way to ask the same thing, or undefined at the top. */
export function harderKind(kind: Kind, sentence = false): Kind | undefined {
  const ladder: Kind[] = sentence ? ['order'] : ['en-ko', 'ko-en', 'cloze', 'spell']
  if (canSpeak && !sentence) ladder.push('listen')
  if (!sentence) ladder.push('order')
  if (canSpeak) ladder.push('hear')
  const at = ladder.indexOf(kind === 'say' ? 'ko-en' : kind)
  return at < 0 ? undefined : ladder[at + 1]
}
